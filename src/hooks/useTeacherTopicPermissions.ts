import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface TeacherTopicPermission {
  id: string;
  teacher_id: string;
  topic_id: string;
  created_at: string;
}

export interface TopicWithPermission {
  id: string;
  name: string;
  icon: string;
  hasPermission: boolean;
}

export function useTeacherTopicPermissions() {
  return useQuery({
    queryKey: ['teacher-topic-permissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teacher_topic_permissions')
        .select('*');
      
      if (error) throw error;
      return data as TeacherTopicPermission[];
    },
  });
}

export function useTeacherTopicsWithPermissions(teacherId: string | undefined) {
  return useQuery({
    queryKey: ['teacher-topics-with-permissions', teacherId],
    queryFn: async () => {
      if (!teacherId) return [];

      // Get all topics
      const { data: topics, error: topicsError } = await supabase
        .from('topics')
        .select('id, name, icon')
        .order('order');
      
      if (topicsError) throw topicsError;

      // Get teacher's permissions
      const { data: permissions, error: permError } = await supabase
        .from('teacher_topic_permissions')
        .select('topic_id')
        .eq('teacher_id', teacherId);
      
      if (permError) throw permError;

      const permittedTopicIds = new Set(permissions?.map(p => p.topic_id) || []);

      return topics?.map(topic => ({
        ...topic,
        hasPermission: permittedTopicIds.has(topic.id),
      })) as TopicWithPermission[];
    },
    enabled: !!teacherId,
  });
}

export function useToggleTeacherTopicPermission() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ 
      teacherId, 
      topicId,
      action 
    }: { 
      teacherId: string; 
      topicId: string;
      action: 'add' | 'remove';
    }) => {
      if (action === 'add') {
        const { error } = await supabase
          .from('teacher_topic_permissions')
          .insert({ teacher_id: teacherId, topic_id: topicId });
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('teacher_topic_permissions')
          .delete()
          .eq('teacher_id', teacherId)
          .eq('topic_id', topicId);
        
        if (error) throw error;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['teacher-topic-permissions'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-topics-with-permissions', variables.teacherId] });
      toast({
        title: variables.action === 'add' ? 'הרשאה נוספה' : 'הרשאה הוסרה',
        description: 'הרשאות המורה עודכנו בהצלחה',
      });
    },
    onError: (error) => {
      console.error('Error toggling topic permission:', error);
      toast({
        title: 'שגיאה',
        description: 'לא ניתן לעדכן את ההרשאות',
        variant: 'destructive',
      });
    },
  });
}

export function useMyTopicPermissions() {
  return useQuery({
    queryKey: ['my-topic-permissions'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('teacher_topic_permissions')
        .select('*, topics(id, name, icon)')
        .eq('teacher_id', user.id);
      
      if (error) throw error;
      return data;
    },
  });
}
