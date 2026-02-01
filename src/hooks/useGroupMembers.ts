import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface GroupMember {
  user_id: string;
  full_name: string | null;
  last_seen_at: string | null;
}

export function useGroupMembers() {
  const { user, profile } = useAuth();

  return useQuery({
    queryKey: ['group-members', user?.id, profile?.class_id, profile?.group_number],
    queryFn: async (): Promise<GroupMember[]> => {
      if (!user?.id || !profile?.class_id || !profile?.group_number) {
        return [];
      }

      // Get all students in the same class and group
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, full_name, last_seen_at')
        .eq('class_id', profile.class_id)
        .eq('group_number', profile.group_number)
        .eq('is_active', true)
        .eq('role', 'student')
        .neq('user_id', user.id);

      if (error) {
        console.error('Error fetching group members:', error);
        return [];
      }

      return data || [];
    },
    enabled: !!user?.id && !!profile?.class_id && !!profile?.group_number,
  });
}
