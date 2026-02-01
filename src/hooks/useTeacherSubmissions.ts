import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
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
  question_summary: string;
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
  status?: AnswerStatus | 'all' | 'pending';
  topicId?: string;
  taskId?: string;
}

export function useTeacherSubmissions(filters: SubmissionFilters = {}) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['teacher-submissions', filters],
    queryFn: async () => {
      // Fetch answers (without nested joins to avoid issues)
      let query = supabase
        .from('answers')
        .select('*')
        .neq('status', 'draft')
        .order('submitted_at', { ascending: false, nullsFirst: false });

      if (filters.status === 'pending') {
        query = query.in('status', ['submitted', 'waiting_review']);
      } else if (filters.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      if (filters.taskId) {
        query = query.eq('task_id', filters.taskId);
      }

      const { data: answers, error } = await query;

      if (error) throw error;
      if (!answers || answers.length === 0) return [];

      // Fetch related data separately
      const taskIds = [...new Set(answers.map(a => a.task_id).filter(Boolean))];
      const taskGroupIds = [...new Set(answers.map(a => a.task_group_id).filter(Boolean))];
      const questionIds = [...new Set(answers.map(a => a.question_id))];
      const studentIds = [...new Set(answers.map(a => a.student_id))];

      // Fetch tasks with task_groups (for old model)
      const { data: tasks } = taskIds.length > 0 
        ? await supabase
            .from('tasks')
            .select('id, title, task_group_id')
            .in('id', taskIds)
        : { data: [] };

      // Collect all task_group_ids from both old model (tasks) and new model (answers)
      const allTaskGroupIds = [
        ...new Set([
          ...(tasks?.map(t => t.task_group_id) || []),
          ...taskGroupIds,
        ].filter(Boolean))
      ];
      
      // Fetch task groups
      const { data: taskGroups } = allTaskGroupIds.length > 0
        ? await supabase
            .from('task_groups')
            .select('id, name, topic_id')
            .in('id', allTaskGroupIds)
        : { data: [] };

      const topicIds = [...new Set(taskGroups?.map(tg => tg.topic_id) || [])];

      // Fetch topics
      const { data: topics } = topicIds.length > 0
        ? await supabase
            .from('topics')
            .select('id, name')
            .in('id', topicIds)
        : { data: [] };

      // Fetch questions with title
      const { data: questions } = await supabase
        .from('questions')
        .select('id, text, title, task_group_id')
        .in('id', questionIds);

      // Fetch student profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, class_id')
        .in('user_id', studentIds);

      // Fetch classes
      const { data: classes } = await supabase
        .from('classes')
        .select('id, name');

      // Fetch files
      const answerIds = answers.map(a => a.id);
      const { data: files } = await supabase
        .from('answer_files')
        .select('*')
        .in('answer_id', answerIds);

      // Helper function to extract plain text from HTML and truncate
      const getQuestionSummary = (text: string, title: string | null, maxLength = 50): string => {
        // If there's a title, use it
        if (title && title.trim()) {
          return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
        }
        
        // Strip HTML tags
        const plainText = text.replace(/<[^>]*>/g, '').trim();
        
        if (!plainText) return 'שאלה';
        
        // Return truncated text
        return plainText.length > maxLength 
          ? plainText.substring(0, maxLength) + '...' 
          : plainText;
      };

      // Build the view
      const submissions: SubmissionView[] = answers.map(answer => {
        const studentProfile = profiles?.find(p => p.user_id === answer.student_id);
        const studentClass = classes?.find(c => c.id === studentProfile?.class_id);
        const question = questions?.find(q => q.id === answer.question_id);
        
        // Support both old model (task_id) and new model (task_group_id directly on answer/question)
        const task = answer.task_id ? tasks?.find(t => t.id === answer.task_id) : null;
        
        // Get task_group from either: task's task_group_id, answer's task_group_id, or question's task_group_id
        const taskGroupId = task?.task_group_id || answer.task_group_id || question?.task_group_id;
        const taskGroup = taskGroups?.find(tg => tg.id === taskGroupId);
        const topic = topics?.find(t => t.id === taskGroup?.topic_id);
        
        const answerFiles = files?.filter(f => f.answer_id === answer.id) || [];

        return {
          id: answer.id,
          student_id: answer.student_id,
          student_name: studentProfile?.full_name || 'לא ידוע',
          class_id: studentProfile?.class_id || null,
          class_name: studentClass?.name || null,
          task_id: answer.task_id || '',
          task_title: task?.title || taskGroup?.name || 'ללא משימה',
          task_group_name: taskGroup?.name || 'לא ידוע',
          topic_id: topic?.id || '',
          topic_name: topic?.name || 'לא ידוע',
          question_id: answer.question_id,
          question_text: question?.text || '',
          question_summary: getQuestionSummary(question?.text || '', question?.title || null),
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

      // Apply client-side filters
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
