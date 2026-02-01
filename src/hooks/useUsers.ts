import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

export interface UserView {
  id: string;
  user_id: string;
  full_name: string | null;
  username: string | null;
  email?: string;
  role: AppRole;
  class_id: string | null;
  class_name: string | null;
  group_number: number | null;
  initial_password: string | null;
  is_active: boolean;
  is_open_mode: boolean;
  created_at: string;
}

export function useUsers() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  // Set up realtime subscription for profiles changes
  useEffect(() => {
    if (!profile || profile.role !== 'admin') return;

    const channel = supabase
      .channel('profiles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        (payload) => {
          console.log('Profiles table changed:', payload);
          // Invalidate and refetch users when profiles change
          queryClient.invalidateQueries({ queryKey: ['admin-users'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile, queryClient]);

  return useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      // Get current session for authorization
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      if (!accessToken) {
        throw new Error('No access token available');
      }

      // Call edge function to get users with emails
      const { data, error } = await supabase.functions.invoke('get-users', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (error) {
        console.error('Error fetching users:', error);
        throw error;
      }

      return data.users as UserView[];
    },
    enabled: !!profile && profile.role === 'admin',
  });
}

export function useUpdateUserRole() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      newRole,
    }: {
      userId: string;
      newRole: AppRole;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      // Update profile role
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('user_id', userId);

      if (profileError) throw profileError;

      // Update user_roles
      const { error: rolesError } = await supabase
        .from('user_roles')
        .update({ role: newRole })
        .eq('user_id', userId);

      if (rolesError) throw rolesError;

      return { userId, newRole };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('התפקיד עודכן בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון התפקיד');
      console.error('Update role error:', error);
    },
  });
}

export function useUpdateUserClass() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      classId,
    }: {
      userId: string;
      classId: string | null;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      const { error } = await supabase
        .from('profiles')
        .update({ class_id: classId })
        .eq('user_id', userId);

      if (error) throw error;

      return { userId, classId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('הכיתה עודכנה בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון הכיתה');
      console.error('Update class error:', error);
    },
  });
}

export function useUpdateUserGroup() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      groupNumber,
    }: {
      userId: string;
      groupNumber: number | null;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      const { error } = await supabase
        .from('profiles')
        .update({ group_number: groupNumber })
        .eq('user_id', userId);

      if (error) throw error;

      return { userId, groupNumber };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('מספר הקבוצה עודכן בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון מספר הקבוצה');
      console.error('Update group error:', error);
    },
  });
}

export function useUpdateUserOpenMode() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      isOpenMode,
    }: {
      userId: string;
      isOpenMode: boolean;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      const { error } = await supabase
        .from('profiles')
        .update({ is_open_mode: isOpenMode })
        .eq('user_id', userId);

      if (error) throw error;

      return { userId, isOpenMode };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success(variables.isOpenMode ? 'מצב פתוח הופעל' : 'מצב רגיל הופעל');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון המצב');
      console.error('Update open mode error:', error);
    },
  });
}

export function useToggleUserActive() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      isActive,
    }: {
      userId: string;
      isActive: boolean;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      const { error } = await supabase
        .from('profiles')
        .update({ is_active: isActive })
        .eq('user_id', userId);

      if (error) throw error;

      return { userId, isActive };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success(variables.isActive ? 'המשתמש הופעל' : 'המשתמש הושבת');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון סטטוס המשתמש');
      console.error('Toggle active error:', error);
    },
  });
}

export function useAssignTeacherToClass() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      teacherId,
      classId,
      action,
    }: {
      teacherId: string;
      classId: string;
      action: 'add' | 'remove';
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      if (action === 'add') {
        const { error } = await supabase
          .from('teacher_classes')
          .insert({ teacher_id: teacherId, class_id: classId });

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('teacher_classes')
          .delete()
          .eq('teacher_id', teacherId)
          .eq('class_id', classId);

        if (error) throw error;
      }

      return { teacherId, classId, action };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-classes'] });
      toast.success(variables.action === 'add' ? 'המורה שויך לכיתה' : 'השיוך הוסר');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון שיוך הכיתה');
      console.error('Assign teacher error:', error);
    },
  });
}

export function useTeacherClasses(teacherId?: string) {
  return useQuery({
    queryKey: ['teacher-classes', teacherId],
    queryFn: async () => {
      if (!teacherId) return [];

      const { data, error } = await supabase
        .from('teacher_classes')
        .select('class_id')
        .eq('teacher_id', teacherId);

      if (error) throw error;
      return data.map(tc => tc.class_id);
    },
    enabled: !!teacherId,
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { userId },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      return userId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-classes-details'] });
      toast.success('המשתמש נמחק בהצלחה');
    },
    onError: (error: Error) => {
      if (error.message.includes('Cannot delete your own')) {
        toast.error('לא ניתן למחוק את החשבון שלך');
      } else {
        toast.error('שגיאה במחיקת המשתמש');
      }
      console.error('Delete user error:', error);
    },
  });
}

export function useDeleteClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (classId: string) => {
      // First check if there are students in this class
      const { data: students, error: studentsError } = await supabase
        .from('profiles')
        .select('id')
        .eq('class_id', classId)
        .limit(1);

      if (studentsError) throw studentsError;

      if (students && students.length > 0) {
        throw new Error('לא ניתן למחוק כיתה שיש בה תלמידים');
      }

      // Remove teacher assignments first
      await supabase
        .from('teacher_classes')
        .delete()
        .eq('class_id', classId);

      // Delete the class
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', classId);

      if (error) throw error;

      return classId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['admin-classes-details'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('הכיתה נמחקה בהצלחה');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'שגיאה במחיקת הכיתה');
      console.error('Delete class error:', error);
    },
  });
}

export function useResetUserPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      newPassword,
    }: {
      userId: string;
      newPassword: string;
    }) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      if (!accessToken) {
        throw new Error('No access token available');
      }

      const { data, error } = await supabase.functions.invoke('reset-user-password', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: { userId, newPassword },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      return { userId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('הסיסמה עודכנה בהצלחה');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'שגיאה בעדכון הסיסמה');
      console.error('Reset password error:', error);
    },
  });
}

export function useResetGroupAnswers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      classId,
      groupNumber,
    }: {
      classId: string;
      groupNumber: number;
    }) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      if (!accessToken) {
        throw new Error('No access token available');
      }

      const { data, error } = await supabase.functions.invoke('reset-group-answers', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: { classId, groupNumber },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      return data as { deletedCount: number; studentsCount: number; filesDeleted: number };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success(`נמחקו ${data.deletedCount} תשובות בהצלחה`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'שגיאה באיפוס השאלות');
      console.error('Reset group answers error:', error);
    },
  });
}
