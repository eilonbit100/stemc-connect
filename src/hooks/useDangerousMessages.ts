import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface DangerousMessage {
  id: string;
  class_id: string;
  group_number: number;
  sender_id: string;
  message: string;
  block_reason: string | null;
  created_at: string;
  sender_name?: string;
  class_name?: string;
}

export function useDangerousMessages() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['dangerous-messages', profile?.role],
    queryFn: async (): Promise<DangerousMessage[]> => {
      if (!user?.id || !profile?.role || !['admin', 'teacher'].includes(profile.role)) {
        return [];
      }

      let query = supabase
        .from('group_chat_messages')
        .select('*')
        .eq('is_blocked', true)
        .order('created_at', { ascending: false });

      // Teachers only see their classes
      if (profile.role === 'teacher') {
        const { data: teacherClasses } = await supabase
          .from('teacher_classes')
          .select('class_id')
          .eq('teacher_id', user.id);

        const classIds = teacherClasses?.map(tc => tc.class_id) || [];
        if (classIds.length === 0) return [];
        
        query = query.in('class_id', classIds);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching dangerous messages:', error);
        return [];
      }

      // Get sender names and class names
      const senderIds = [...new Set(data.map(m => m.sender_id))];
      const classIds = [...new Set(data.map(m => m.class_id))];

      const [profilesRes, classesRes] = await Promise.all([
        supabase.from('profiles').select('user_id, full_name').in('user_id', senderIds),
        supabase.from('classes').select('id, name').in('id', classIds),
      ]);

      const profileMap = new Map(profilesRes.data?.map(p => [p.user_id, p.full_name]) || []);
      const classMap = new Map(classesRes.data?.map(c => [c.id, c.name]) || []);

      return data.map(msg => ({
        ...msg,
        sender_name: profileMap.get(msg.sender_id) || 'משתמש לא ידוע',
        class_name: classMap.get(msg.class_id) || 'כיתה לא ידועה',
      }));
    },
    enabled: !!profile?.role && ['admin', 'teacher'].includes(profile.role),
  });

  const deleteMessage = useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from('group_chat_messages')
        .delete()
        .eq('id', messageId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dangerous-messages'] });
    },
  });

  // Count unread/new dangerous messages (last 24h)
  const newMessagesCount = messages.filter(m => {
    const messageDate = new Date(m.created_at);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return messageDate > dayAgo;
  }).length;

  return {
    messages,
    isLoading,
    deleteMessage,
    newMessagesCount,
  };
}
