import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { inferSubmissionContentType, toSafeStorageFileName } from '@/lib/submissionFiles';
import { useAuth } from '@/hooks/useAuth';

export type AnswerStatus = 'draft' | 'submitted' | 'waiting_review' | 'returned' | 'approved';

export interface Answer {
  id: string;
  student_id: string;
  task_id: string | null;
  task_group_id: string | null;
  question_id: string;
  student_note: string | null;
  status: AnswerStatus;
  feedback: string | null;
  grade: number | null;
  grader_id: string | null;
  submitted_at: string | null;
  graded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnswerFile {
  id: string;
  answer_id: string;
  file_url: string;
  file_name: string;
  file_type: string | null;
  file_size: number | null;
  created_at: string;
}

export interface AnswerWithFiles extends Answer {
  files: AnswerFile[];
}

// Get all answers for a task
export function useTaskAnswers(taskId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['answers', taskId, user?.id],
    queryFn: async () => {
      if (!taskId || !user?.id) return [];

      const { data: answers, error } = await supabase
        .from('answers')
        .select('*')
        .eq('task_id', taskId)
        .eq('student_id', user.id);

      if (error) throw error;

      // Fetch files for each answer
      if (answers && answers.length > 0) {
        const answerIds = answers.map(a => a.id);
        const { data: files, error: filesError } = await supabase
          .from('answer_files')
          .select('*')
          .in('answer_id', answerIds);

        if (filesError) throw filesError;

        const answersWithFiles: AnswerWithFiles[] = answers.map(answer => ({
          ...answer,
          status: answer.status as AnswerStatus,
          files: files?.filter(f => f.answer_id === answer.id) || [],
        }));

        return answersWithFiles;
      }

      return [] as AnswerWithFiles[];
    },
    enabled: !!taskId && !!user?.id,
  });
}

// Get all answers for a task group (including group members' answers)
export function useTaskGroupAnswers(taskGroupId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['answers-by-task-group', taskGroupId, user?.id],
    queryFn: async () => {
      if (!taskGroupId || !user?.id) return [];

      // Answers RLS policy now includes group members, so we fetch all visible answers
      const { data: answers, error } = await supabase
        .from('answers')
        .select('*')
        .eq('task_group_id', taskGroupId);

      if (error) throw error;

      // Fetch files for each answer
      if (answers && answers.length > 0) {
        const answerIds = answers.map(a => a.id);
        const { data: files, error: filesError } = await supabase
          .from('answer_files')
          .select('*')
          .in('answer_id', answerIds);

        if (filesError) throw filesError;

        const answersWithFiles: AnswerWithFiles[] = answers.map(answer => ({
          ...answer,
          status: answer.status as AnswerStatus,
          files: files?.filter(f => f.answer_id === answer.id) || [],
        }));

        return answersWithFiles;
      }

      return [] as AnswerWithFiles[];
    },
    enabled: !!taskGroupId && !!user?.id,
  });
}

// Get a specific answer for a question
export function useAnswer(questionId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['answer', questionId, user?.id],
    queryFn: async () => {
      if (!questionId || !user?.id) return null;

      const { data, error } = await supabase
        .from('answers')
        .select('*')
        .eq('question_id', questionId)
        .eq('student_id', user.id)
        .maybeSingle();

      if (error) throw error;
      
      if (!data) return null;

      // Fetch files
      const { data: files, error: filesError } = await supabase
        .from('answer_files')
        .select('*')
        .eq('answer_id', data.id);

      if (filesError) throw filesError;

      return {
        ...data,
        status: data.status as AnswerStatus,
        files: files || [],
      } as AnswerWithFiles;
    },
    enabled: !!questionId && !!user?.id,
  });
}

// Save draft or submit answer
export function useSaveAnswer() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      questionId,
      taskId,
      taskGroupId,
      studentNote,
      submit = false,
    }: {
      questionId: string;
      taskId?: string;
      taskGroupId?: string;
      studentNote: string;
      submit?: boolean;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');
      if (!taskId && !taskGroupId) throw new Error('חובה לספק task_id או task_group_id');

      // Check if answer exists
      const { data: existing } = await supabase
        .from('answers')
        .select('id, status')
        .eq('question_id', questionId)
        .eq('student_id', user.id)
        .maybeSingle();

      const newStatus = submit ? 'submitted' : 'draft';
      const submittedAt = submit ? new Date().toISOString() : null;

      if (existing) {
        // Update existing
        const { data, error } = await supabase
          .from('answers')
          .update({
            student_note: studentNote,
            status: newStatus,
            submitted_at: submit ? submittedAt : existing.status === 'draft' ? null : undefined,
          })
          .eq('id', existing.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert new
        const { data, error } = await supabase
          .from('answers')
          .insert({
            question_id: questionId,
            task_id: taskId || null,
            task_group_id: taskGroupId || null,
            student_id: user.id,
            student_note: studentNote,
            status: newStatus,
            submitted_at: submittedAt,
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['answer', variables.questionId] });
      if (variables.taskId) {
        queryClient.invalidateQueries({ queryKey: ['answers', variables.taskId] });
      }
      if (variables.taskGroupId) {
        queryClient.invalidateQueries({ queryKey: ['answers-by-task-group', variables.taskGroupId] });
      }
      queryClient.invalidateQueries({ queryKey: ['task-status'] });
    },
  });
}

// Upload file
export function useUploadFile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      answerId,
      taskId,
      taskGroupId,
      file,
    }: {
      answerId: string;
      taskId?: string;
      taskGroupId?: string;
      file: File;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      // Small delay to ensure RLS can see newly created answer
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify the answer exists and belongs to the user
      const { data: answer, error: verifyError } = await supabase
        .from('answers')
        .select('id, student_id')
        .eq('id', answerId)
        .single();

      if (verifyError || !answer) {
        console.error('Answer verification failed:', verifyError);
        throw new Error('התשובה לא נמצאה - נסה שוב');
      }

      if (answer.student_id !== user.id) {
        throw new Error('אין הרשאה להעלות קבצים לתשובה זו');
      }

      const folder = taskId || taskGroupId || 'general';
      const timestamp = Date.now();
      const safeName = toSafeStorageFileName(file.name);
      const filePath = `${user.id}/${folder}/${timestamp}_${safeName}`;

      const contentType = inferSubmissionContentType(file);

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('submissions')
        .upload(filePath, file, contentType ? { contentType } : undefined);

      if (uploadError) throw new Error(uploadError.message);

      // Save file record
      const { data, error } = await supabase
        .from('answer_files')
        .insert({
          answer_id: answerId,
          file_url: filePath,
          file_name: file.name,
          file_type: contentType || file.type || null,
          file_size: file.size,
        })
        .select()
        .single();

      if (error) {
        // If RLS error, provide clear message
        if (error.message.includes('row-level security')) {
          throw new Error('שגיאה זמנית - נסה שוב בעוד רגע');
        }
        throw new Error(error.message);
      }
      return data;
    },
    retry: 2,
    retryDelay: 500,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['answer'] });
      queryClient.invalidateQueries({ queryKey: ['answers'] });
      queryClient.invalidateQueries({ queryKey: ['answers-by-task-group'] });
    },
    onError: (error) => {
      console.error('Upload error:', error);
    },
  });
}

// Delete file
export function useDeleteFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ fileId, fileUrl }: { fileId: string; fileUrl: string }) => {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('submissions')
        .remove([fileUrl]);

      if (storageError) throw storageError;

      // Delete record
      const { error } = await supabase
        .from('answer_files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['answer'] });
      queryClient.invalidateQueries({ queryKey: ['answers'] });
      queryClient.invalidateQueries({ queryKey: ['answers-by-task-group'] });
    },
  });
}

// Compute task status from answers
export function computeTaskStatus(answers: AnswerWithFiles[]): 'not_submitted' | 'draft' | 'pending_review' | 'returned' | 'approved' {
  if (!answers || answers.length === 0) return 'not_submitted';

  const statuses = answers.map(a => a.status);

  // If any is returned, task is returned
  if (statuses.some(s => s === 'returned')) return 'returned';

  // If all are approved, task is approved
  if (statuses.every(s => s === 'approved')) return 'approved';

  // If any is submitted/waiting_review, task is pending
  if (statuses.some(s => s === 'submitted' || s === 'waiting_review')) return 'pending_review';

  // If any is draft, task is draft
  if (statuses.some(s => s === 'draft')) return 'draft';

  return 'not_submitted';
}
