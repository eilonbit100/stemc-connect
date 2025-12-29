import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Question {
  id: string;
  task_id: string;
  text: string;
  order: number;
  is_active: boolean;
}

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
