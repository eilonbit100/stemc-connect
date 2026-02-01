import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function usePendingSubmissionsCount() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['pending-submissions-count'],
    queryFn: async () => {
      // Fetch answers that need review
      const { data: answers, error } = await supabase
        .from('answers')
        .select('id, status')
        .in('status', ['submitted', 'waiting_review']);

      if (error) throw error;
      return answers?.length || 0;
    },
    enabled: !!profile && (profile.role === 'teacher' || profile.role === 'admin'),
  });
}
