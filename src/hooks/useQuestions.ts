import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Question {
  id: string;
  task_id: string | null;
  task_group_id: string | null;
  title: string | null;
  text: string;
  type: 'question' | 'video';
  video_url: string | null;
  order: number;
  is_active: boolean;
}

// Get questions by task_id
export function useQuestions(taskId: string | undefined) {
  return useQuery({
    queryKey: ['questions', taskId],
    queryFn: async () => {
      if (!taskId) return [];

      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('task_id', taskId)
        .eq('is_active', true)
        .order('order', { ascending: true });

      if (error) throw error;
      return data as Question[];
    },
    enabled: !!taskId,
  });
}

// Get questions by task_group_id
export function useQuestionsByTaskGroup(taskGroupId: string | undefined) {
  return useQuery({
    queryKey: ['questions-by-task-group', taskGroupId],
    queryFn: async () => {
      if (!taskGroupId) return [];

      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('task_group_id', taskGroupId)
        .eq('is_active', true)
        .order('order', { ascending: true });

      if (error) throw error;
      return data as Question[];
    },
    enabled: !!taskGroupId,
  });
}
