import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Topic {
  id: string;
  name: string;
  icon: string;
  is_enabled: boolean;
  coming_soon_text: string | null;
  order: number;
}

export function useTopics() {
  return useQuery({
    queryKey: ['topics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .order('order', { ascending: true });

      if (error) throw error;
      return data as Topic[];
    },
  });
}

export function useTopic(topicId: string | undefined) {
  return useQuery({
    queryKey: ['topic', topicId],
    queryFn: async () => {
      if (!topicId) return null;
      
      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .eq('id', topicId)
        .maybeSingle();

      if (error) throw error;
      return data as Topic | null;
    },
    enabled: !!topicId,
  });
}
