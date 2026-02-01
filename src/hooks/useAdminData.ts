import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

export interface TeacherView {
  user_id: string;
  full_name: string | null;
  is_active: boolean;
  created_at: string;
  assigned_classes: { id: string; name: string }[];
}

export interface ClassView {
  id: string;
  name: string;
  school_year: string;
  is_active: boolean;
  teachers: { user_id: string; full_name: string | null }[];
  students_count: number;
}

export interface StudentView {
  user_id: string;
  full_name: string | null;
  email: string | null;
  is_active: boolean;
  class_id: string | null;
  class_name: string | null;
  group_number: number | null;
  created_at: string;
}

// Fetch all teachers with their assigned classes
export function useTeachers() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-teachers'],
    queryFn: async () => {
      // Get all teacher profiles
      const { data: teachers, error: teachersError } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'teacher')
        .order('full_name');

      if (teachersError) throw teachersError;

      // Get all teacher_classes assignments
      const { data: teacherClasses, error: tcError } = await supabase
        .from('teacher_classes')
        .select('teacher_id, class_id');

      if (tcError) throw tcError;

      // Get all classes
      const { data: classes, error: classesError } = await supabase
        .from('classes')
        .select('id, name');

      if (classesError) throw classesError;

      // Build the view
      const teacherViews: TeacherView[] = (teachers || []).map((teacher) => {
        const assignedClassIds = (teacherClasses || [])
          .filter((tc) => tc.teacher_id === teacher.user_id)
          .map((tc) => tc.class_id);

        const assignedClasses = (classes || [])
          .filter((c) => assignedClassIds.includes(c.id))
          .map((c) => ({ id: c.id, name: c.name }));

        return {
          user_id: teacher.user_id,
          full_name: teacher.full_name,
          is_active: teacher.is_active,
          created_at: teacher.created_at,
          assigned_classes: assignedClasses,
        };
      });

      return teacherViews;
    },
    enabled: !!profile && profile.role === 'admin',
  });
}

// Fetch all classes with teachers and student count
export function useClassesWithDetails() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-classes-details'],
    queryFn: async () => {
      // Get all classes
      const { data: classes, error: classesError } = await supabase
        .from('classes')
        .select('*')
        .order('name');

      if (classesError) throw classesError;

      // Get teacher assignments
      const { data: teacherClasses, error: tcError } = await supabase
        .from('teacher_classes')
        .select('teacher_id, class_id');

      if (tcError) throw tcError;

      // Get teacher profiles
      const { data: teacherProfiles, error: tpError } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .eq('role', 'teacher');

      if (tpError) throw tpError;

      // Get student counts per class
      const { data: students, error: studentsError } = await supabase
        .from('profiles')
        .select('class_id')
        .eq('role', 'student');

      if (studentsError) throw studentsError;

      // Build the view
      const classViews: ClassView[] = (classes || []).map((cls) => {
        const classTeacherIds = (teacherClasses || [])
          .filter((tc) => tc.class_id === cls.id)
          .map((tc) => tc.teacher_id);

        const teachers = (teacherProfiles || [])
          .filter((tp) => classTeacherIds.includes(tp.user_id))
          .map((tp) => ({ user_id: tp.user_id, full_name: tp.full_name }));

        const studentsCount = (students || []).filter(
          (s) => s.class_id === cls.id
        ).length;

        return {
          id: cls.id,
          name: cls.name,
          school_year: cls.school_year,
          is_active: cls.is_active,
          teachers,
          students_count: studentsCount,
        };
      });

      return classViews;
    },
    enabled: !!profile && profile.role === 'admin',
  });
}

// Fetch students by class
export function useStudentsByClass(classId?: string) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-students', classId],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('full_name');

      if (classId) {
        query = query.eq('class_id', classId);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Get class names
      const { data: classes } = await supabase.from('classes').select('id, name');

      const students: StudentView[] = (data || []).map((student) => ({
        user_id: student.user_id,
        full_name: student.full_name,
        email: null, // Admin view doesn't need email from auth
        is_active: student.is_active,
        class_id: student.class_id,
        class_name: classes?.find((c) => c.id === student.class_id)?.name || null,
        group_number: student.group_number,
        created_at: student.created_at,
      }));

      return students;
    },
    enabled: !!profile && (profile.role === 'admin' || profile.role === 'teacher'),
  });
}

// Create a new class
export function useCreateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, schoolYear }: { name: string; schoolYear?: string }) => {
      const { data, error } = await supabase
        .from('classes')
        .insert({
          name,
          school_year: schoolYear || '2024-2025',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-classes-details'] });
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('הכיתה נוצרה בהצלחה', { description: 'הכיתה נוספה למערכת' });
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת הכיתה', { description: 'בדוק שהשם לא קיים ונסה שוב' });
      console.error('Create class error:', error);
    },
  });
}

// Update class
export function useUpdateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      classId,
      name,
      isActive,
    }: {
      classId: string;
      name?: string;
      isActive?: boolean;
    }) => {
      const updates: Record<string, unknown> = {};
      if (name !== undefined) updates.name = name;
      if (isActive !== undefined) updates.is_active = isActive;

      const { error } = await supabase
        .from('classes')
        .update(updates)
        .eq('id', classId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-classes-details'] });
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('הכיתה עודכנה בהצלחה', { description: 'השינויים נשמרו' });
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון הכיתה', { description: 'נסה שוב' });
      console.error('Update class error:', error);
    },
  });
}

// Assign teacher to class
export function useAssignTeacherToClass() {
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
      if (action === 'add') {
        // Check if assignment already exists
        const { data: existing } = await supabase
          .from('teacher_classes')
          .select('id')
          .eq('teacher_id', teacherId)
          .eq('class_id', classId)
          .maybeSingle();

        if (existing) {
          throw new Error('המורה כבר משויך לכיתה זו');
        }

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
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-classes-details'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-classes'] });
      toast.success(
        variables.action === 'add' ? 'המורה שויך לכיתה' : 'השיוך הוסר',
        { description: variables.action === 'add' ? 'המורה יכול לצפות בכיתה' : '' }
      );
    },
    onError: (error: Error) => {
      toast.error('שגיאה בעדכון שיוך', { description: error.message || 'נסה שוב' });
    },
  });
}

// Assign student to class
export function useAssignStudentToClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      studentId,
      classId,
    }: {
      studentId: string;
      classId: string | null;
    }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ class_id: classId })
        .eq('user_id', studentId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      queryClient.invalidateQueries({ queryKey: ['admin-classes-details'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('התלמיד שויך לכיתה', { description: 'השינויים נשמרו' });
    },
    onError: (error) => {
      toast.error('שגיאה בשיוך התלמיד', { description: 'נסה שוב' });
      console.error('Assign student error:', error);
    },
  });
}

// For teachers - get only their assigned classes
export function useTeacherClasses() {
  const { user, profile } = useAuth();

  return useQuery({
    queryKey: ['teacher-my-classes', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get teacher's class assignments
      const { data: assignments, error: assignError } = await supabase
        .from('teacher_classes')
        .select('class_id')
        .eq('teacher_id', user.id);

      if (assignError) throw assignError;

      if (!assignments || assignments.length === 0) return [];

      const classIds = assignments.map((a) => a.class_id);

      // Get class details
      const { data: classes, error: classesError } = await supabase
        .from('classes')
        .select('*')
        .in('id', classIds)
        .eq('is_active', true)
        .order('name');

      if (classesError) throw classesError;

      // Get student counts
      const { data: students, error: studentsError } = await supabase
        .from('profiles')
        .select('class_id')
        .eq('role', 'student')
        .in('class_id', classIds);

      if (studentsError) throw studentsError;

      return (classes || []).map((cls) => ({
        ...cls,
        students_count: (students || []).filter((s) => s.class_id === cls.id).length,
      }));
    },
    enabled: !!user && !!profile && profile.role === 'teacher',
  });
}

// For teachers - get students from their classes
export function useTeacherStudents(classId?: string) {
  const { user, profile } = useAuth();

  return useQuery({
    queryKey: ['teacher-my-students', user?.id, classId],
    queryFn: async () => {
      if (!user?.id) return [];

      // First verify teacher has access to this class
      if (classId) {
        const { data: assignment } = await supabase
          .from('teacher_classes')
          .select('id')
          .eq('teacher_id', user.id)
          .eq('class_id', classId)
          .maybeSingle();

        if (!assignment) {
          throw new Error('אין לך הרשאה לצפות בכיתה זו');
        }
      }

      // Get teacher's assigned class IDs
      const { data: assignments } = await supabase
        .from('teacher_classes')
        .select('class_id')
        .eq('teacher_id', user.id);

      const classIds = assignments?.map((a) => a.class_id) || [];

      if (classIds.length === 0) return [];

      // Get students
      let query = supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .in('class_id', classIds)
        .order('group_number', { ascending: true, nullsFirst: false })
        .order('full_name');

      if (classId) {
        query = query.eq('class_id', classId);
      }

      const { data: students, error } = await query;
      if (error) throw error;

      // Get class names
      const { data: classes } = await supabase
        .from('classes')
        .select('id, name')
        .in('id', classIds);

      // Fetch emails from edge function
      const userIds = (students || []).map(s => s.user_id);
      let emailsMap: Record<string, string> = {};
      
      if (userIds.length > 0) {
        try {
          const { data: emailData, error: emailError } = await supabase.functions.invoke('get-student-emails', {
            body: { userIds },
          });
          
          if (!emailError && emailData?.emails) {
            emailsMap = emailData.emails;
          }
        } catch (e) {
          console.error('Error fetching emails:', e);
        }
      }

      return (students || []).map((student) => ({
        user_id: student.user_id,
        full_name: student.full_name,
        email: emailsMap[student.user_id] || null,
        is_active: student.is_active,
        class_id: student.class_id,
        class_name: classes?.find((c) => c.id === student.class_id)?.name || null,
        group_number: student.group_number,
        created_at: student.created_at,
      }));
    },
    enabled: !!user && !!profile && profile.role === 'teacher',
  });
}
