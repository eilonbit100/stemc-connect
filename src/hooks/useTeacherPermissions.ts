import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface TeacherPermission {
  id: string;
  teacher_id: string;
  can_manage_questions: boolean;
  created_at: string;
  updated_at: string;
}

export function useTeacherPermissions() {
  return useQuery({
    queryKey: ['teacher-permissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teacher_permissions')
        .select('*');
      
      if (error) throw error;
      return data as TeacherPermission[];
    },
  });
}

export function useTeacherPermission(teacherId: string | undefined) {
  return useQuery({
    queryKey: ['teacher-permission', teacherId],
    queryFn: async () => {
      if (!teacherId) return null;
      
      const { data, error } = await supabase
        .from('teacher_permissions')
        .select('*')
        .eq('teacher_id', teacherId)
        .maybeSingle();
      
      if (error) throw error;
      return data as TeacherPermission | null;
    },
    enabled: !!teacherId,
  });
}

export function useUpdateTeacherPermission() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ 
      teacherId, 
      canManageQuestions 
    }: { 
      teacherId: string; 
      canManageQuestions: boolean;
    }) => {
      // Try to update first
      const { data: existing } = await supabase
        .from('teacher_permissions')
        .select('id')
        .eq('teacher_id', teacherId)
        .maybeSingle();

      if (existing) {
        // Update existing
        const { error } = await supabase
          .from('teacher_permissions')
          .update({ can_manage_questions: canManageQuestions })
          .eq('teacher_id', teacherId);
        
        if (error) throw error;
      } else {
        // Insert new
        const { error } = await supabase
          .from('teacher_permissions')
          .insert({ 
            teacher_id: teacherId, 
            can_manage_questions: canManageQuestions 
          });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-permissions'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-permission'] });
      toast({
        title: 'ההרשאות עודכנו',
        description: 'הרשאות המורה עודכנו בהצלחה',
      });
    },
    onError: (error) => {
      console.error('Error updating permissions:', error);
      toast({
        title: 'שגיאה',
        description: 'לא ניתן לעדכן את ההרשאות',
        variant: 'destructive',
      });
    },
  });
}

export function useMyPermissions() {
  return useQuery({
    queryKey: ['my-permissions'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('teacher_permissions')
        .select('*')
        .eq('teacher_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data as TeacherPermission | null;
    },
  });
}
