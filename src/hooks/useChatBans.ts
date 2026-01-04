import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

export interface ChatBan {
  id: string;
  user_id: string;
  class_id: string;
  group_number: number;
  banned_at: string;
  banned_until: string | null;
  ban_reason: string | null;
  banned_by: string | null;
  is_auto_ban: boolean;
  unbanned_at: string | null;
  unbanned_by: string | null;
  created_at: string;
  user_name?: string;
  class_name?: string;
}

export function useChatBans() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check if current user is banned
  const { data: isBanned = false, isLoading: isCheckingBan } = useQuery({
    queryKey: ['chat-ban-check', user?.id, profile?.class_id, profile?.group_number],
    queryFn: async () => {
      if (!user?.id || !profile?.class_id || profile?.group_number === undefined) return false;

      const { data, error } = await supabase
        .from('chat_bans' as any)
        .select('id')
        .eq('user_id', user.id)
        .eq('class_id', profile.class_id)
        .eq('group_number', profile.group_number)
        .is('unbanned_at', null)
        .limit(1);

      if (error) {
        console.error('Error checking ban:', error);
        return false;
      }

      return (data?.length ?? 0) > 0;
    },
    enabled: !!user?.id && !!profile?.class_id && profile?.group_number !== undefined,
  });

  // Get all bans for admin/teacher
  const { data: allBans = [], isLoading: isLoadingBans } = useQuery({
    queryKey: ['all-chat-bans', profile?.role],
    queryFn: async (): Promise<ChatBan[]> => {
      if (!user?.id || !profile?.role || !['admin', 'teacher'].includes(profile.role)) {
        return [];
      }

      const { data: bans, error } = await supabase
        .from('chat_bans' as any)
        .select('*')
        .is('unbanned_at', null)
        .order('banned_at', { ascending: false });

      if (error) {
        console.error('Error fetching bans:', error);
        return [];
      }

      if (!bans || bans.length === 0) return [];

      const bansData = bans as unknown as ChatBan[];

      // Get user and class names
      const userIds = [...new Set(bansData.map(b => b.user_id))];
      const classIds = [...new Set(bansData.map(b => b.class_id))];

      const [profilesRes, classesRes] = await Promise.all([
        supabase.from('profiles').select('user_id, full_name').in('user_id', userIds),
        supabase.from('classes').select('id, name').in('id', classIds),
      ]);

      const profileMap = new Map(profilesRes.data?.map(p => [p.user_id, p.full_name]) || []);
      const classMap = new Map(classesRes.data?.map(c => [c.id, c.name]) || []);

      return bansData.map(ban => ({
        ...ban,
        user_name: profileMap.get(ban.user_id) || 'משתמש לא ידוע',
        class_name: classMap.get(ban.class_id) || 'כיתה לא ידועה',
      }));
    },
    enabled: !!profile?.role && ['admin', 'teacher'].includes(profile.role),
  });

  // Ban user mutation
  const banUser = useMutation({
    mutationFn: async ({ 
      userId, 
      classId, 
      groupNumber, 
      reason 
    }: { 
      userId: string; 
      classId: string; 
      groupNumber: number; 
      reason?: string;
    }) => {
      const { error } = await supabase
        .from('chat_bans' as any)
        .insert({
          user_id: userId,
          class_id: classId,
          group_number: groupNumber,
          ban_reason: reason || 'הודעות לא הולמות',
          banned_by: user?.id,
          is_auto_ban: false,
        } as any);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-chat-bans'] });
      toast({
        title: 'המשתמש נחסם',
        description: 'המשתמש לא יוכל לשלוח הודעות בצ׳אט',
      });
    },
    onError: (error) => {
      console.error('Error banning user:', error);
      toast({
        title: 'שגיאה',
        description: 'לא ניתן לחסום את המשתמש',
        variant: 'destructive',
      });
    },
  });

  // Unban user mutation
  const unbanUser = useMutation({
    mutationFn: async (banId: string) => {
      const { error } = await supabase
        .from('chat_bans' as any)
        .update({
          unbanned_at: new Date().toISOString(),
          unbanned_by: user?.id,
        } as any)
        .eq('id', banId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-chat-bans'] });
      queryClient.invalidateQueries({ queryKey: ['chat-ban-check'] });
      toast({
        title: 'המשתמש שוחרר',
        description: 'המשתמש יכול לשלוח הודעות שוב',
      });
    },
    onError: (error) => {
      console.error('Error unbanning user:', error);
      toast({
        title: 'שגיאה',
        description: 'לא ניתן לשחרר את המשתמש',
        variant: 'destructive',
      });
    },
  });

  return {
    isBanned,
    isCheckingBan,
    allBans,
    isLoadingBans,
    banUser,
    unbanUser,
  };
}
