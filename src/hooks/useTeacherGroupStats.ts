import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface StudentWithGroup {
  user_id: string;
  full_name: string | null;
  class_id: string | null;
  group_number: number | null;
}

export interface GroupWithStats {
  classId: string;
  className: string;
  groupNumber: number;
  students: string[];
  avgGrade: number;
  totalSubmissions: number;
  approvedCount: number;
}

export function useTeacherStudentsWithGroups() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['teacher-students-groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, full_name, class_id, group_number')
        .eq('role', 'student')
        .eq('is_active', true)
        .not('group_number', 'is', null);

      if (error) throw error;
      return data as StudentWithGroup[];
    },
    enabled: !!profile && (profile.role === 'teacher' || profile.role === 'admin'),
  });
}
