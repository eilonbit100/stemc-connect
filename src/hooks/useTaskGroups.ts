import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface TaskGroup {
  id: string;
  topic_id: string;
  name: string;
  icon: string | null;
  order: number;
}

export function useTaskGroups(topicId: string | undefined) {
  return useQuery({
    queryKey: ['taskGroups', topicId],
    queryFn: async () => {
      if (!topicId) return [];
      
      const { data, error } = await supabase
        .from('task_groups')
        .select('*')
        .eq('topic_id', topicId)
        .order('order', { ascending: true });

      if (error) throw error;
      return data as TaskGroup[];
    },
    enabled: !!topicId,
  });
}

export function useTaskGroup(groupId: string | undefined) {
  return useQuery({
    queryKey: ['taskGroup', groupId],
    queryFn: async () => {
      if (!groupId) return null;
      
      const { data, error } = await supabase
        .from('task_groups')
        .select('*')
        .eq('id', groupId)
        .maybeSingle();

      if (error) throw error;
      return data as TaskGroup | null;
    },
    enabled: !!groupId,
  });
}
