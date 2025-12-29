import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import type { AnswerStatus } from './useAnswers';

export interface SubmissionView {
  id: string;
  student_id: string;
  student_name: string | null;
  class_id: string | null;
  class_name: string | null;
  task_id: string;
  task_title: string;
  task_group_name: string;
  topic_id: string;
  topic_name: string;
  question_id: string;
  question_text: string;
  student_note: string | null;
  status: AnswerStatus;
  feedback: string | null;
  grade: number | null;
  grader_id: string | null;
  submitted_at: string | null;
  graded_at: string | null;
  created_at: string;
  files: {
    id: string;
    file_url: string;
    file_name: string;
    file_type: string | null;
    file_size: number | null;
  }[];
}

export interface SubmissionFilters {
  classId?: string;
  studentId?: string;
  status?: AnswerStatus | 'all';
  topicId?: string;
  taskId?: string;
}

export function useTeacherSubmissions(filters: SubmissionFilters = {}) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['teacher-submissions', filters],
    queryFn: async () => {
      // Build the query
      let query = supabase
        .from('answers')
        .select(`
          id,
          student_id,
          task_id,
          question_id,
          student_note,
          status,
          feedback,
          grade,
          grader_id,
          submitted_at,
          graded_at,
          created_at,
          questions!inner(text, task_id),
          tasks!inner(title, task_group_id, task_groups!inner(name, topic_id, topics!inner(id, name)))
        `)
        .neq('status', 'draft')
        .order('submitted_at', { ascending: false, nullsFirst: false });

      // Apply filters
      if (filters.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      if (filters.taskId) {
        query = query.eq('task_id', filters.taskId);
      }

      const { data: answers, error } = await query;

      if (error) throw error;

      if (!answers || answers.length === 0) return [];

      // Get student profiles
      const studentIds = [...new Set(answers.map(a => a.student_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, class_id')
        .in('user_id', studentIds);

      // Get classes
      const { data: classes } = await supabase
        .from('classes')
        .select('id, name');

      // Get files
      const answerIds = answers.map(a => a.id);
      const { data: files } = await supabase
        .from('answer_files')
        .select('*')
        .in('answer_id', answerIds);

      // Build the view
      const submissions: SubmissionView[] = answers.map(answer => {
        const profile = profiles?.find(p => p.user_id === answer.student_id);
        const studentClass = classes?.find(c => c.id === profile?.class_id);
        const answerFiles = files?.filter(f => f.answer_id === answer.id) || [];

        const questions = answer.questions as { text: string; task_id: string };
        const tasks = answer.tasks as { 
          title: string; 
          task_group_id: string;
          task_groups: { 
            name: string; 
            topic_id: string;
            topics: { id: string; name: string };
          };
        };

        return {
          id: answer.id,
          student_id: answer.student_id,
          student_name: profile?.full_name || 'לא ידוע',
          class_id: profile?.class_id || null,
          class_name: studentClass?.name || null,
          task_id: answer.task_id,
          task_title: tasks.title,
          task_group_name: tasks.task_groups.name,
          topic_id: tasks.task_groups.topics.id,
          topic_name: tasks.task_groups.topics.name,
          question_id: answer.question_id,
          question_text: questions.text,
          student_note: answer.student_note,
          status: answer.status as AnswerStatus,
          feedback: answer.feedback,
          grade: answer.grade,
          grader_id: answer.grader_id,
          submitted_at: answer.submitted_at,
          graded_at: answer.graded_at,
          created_at: answer.created_at,
          files: answerFiles.map(f => ({
            id: f.id,
            file_url: f.file_url,
            file_name: f.file_name,
            file_type: f.file_type,
            file_size: f.file_size,
          })),
        };
      });

      // Apply client-side filters for class and student
      let filtered = submissions;
      
      if (filters.classId) {
        filtered = filtered.filter(s => s.class_id === filters.classId);
      }
      
      if (filters.studentId) {
        filtered = filtered.filter(s => s.student_id === filters.studentId);
      }

      if (filters.topicId) {
        filtered = filtered.filter(s => s.topic_id === filters.topicId);
      }

      return filtered;
    },
    enabled: !!profile && (profile.role === 'teacher' || profile.role === 'admin'),
  });
}

export function useGradeSubmission() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      answerId,
      feedback,
      grade,
      status,
    }: {
      answerId: string;
      feedback?: string;
      grade?: number;
      status: 'approved' | 'returned';
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      const { data, error } = await supabase
        .from('answers')
        .update({
          feedback: feedback || null,
          grade: grade ?? null,
          status,
          grader_id: user.id,
          graded_at: new Date().toISOString(),
        })
        .eq('id', answerId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-submissions'] });
      toast.success('ההגשה עודכנה בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון ההגשה');
      console.error('Grade error:', error);
    },
  });
}

export function useClasses() {
  return useQuery({
    queryKey: ['classes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    },
  });
}

export function useStudents(classId?: string) {
  return useQuery({
    queryKey: ['students', classId],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select('user_id, full_name, class_id')
        .eq('role', 'student')
        .eq('is_active', true)
        .order('full_name');

      if (classId) {
        query = query.eq('class_id', classId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}
