import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface Task {
  id: string;
  task_group_id: string;
  title: string;
  description: string | null;
  order: number;
}

export type SubmissionStatus = 'not_submitted' | 'pending_review' | 'returned' | 'approved';

export interface TaskWithStatus extends Task {
  status: SubmissionStatus;
}

export function useTasks(groupId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['tasks', groupId, user?.id],
    queryFn: async () => {
      if (!groupId || !user?.id) return [];

      // Fetch tasks
      const { data: tasks, error: tasksError } = await supabase
        .from('tasks')
        .select('*')
        .eq('task_group_id', groupId)
        .order('order', { ascending: true });

      if (tasksError) throw tasksError;

      // Fetch submissions for this user
      const taskIds = tasks.map(t => t.id);
      const { data: submissions, error: submissionsError } = await supabase
        .from('submissions')
        .select('task_id, status')
        .eq('student_id', user.id)
        .in('task_id', taskIds);

      if (submissionsError) throw submissionsError;

      // Create a map of task_id -> status
      const statusMap = new Map<string, SubmissionStatus>();
      submissions?.forEach(sub => {
        statusMap.set(sub.task_id, sub.status as SubmissionStatus);
      });

      // Merge tasks with their status
      const tasksWithStatus: TaskWithStatus[] = tasks.map(task => ({
        ...task,
        status: statusMap.get(task.id) || 'not_submitted',
      }));

      return tasksWithStatus;
    },
    enabled: !!groupId && !!user?.id,
  });
}

export function useGroupProgress(groupId: string | undefined) {
  const { data: tasks } = useTasks(groupId);

  if (!tasks || tasks.length === 0) {
    return { total: 0, completed: 0, percentage: 0 };
  }

  const completed = tasks.filter(t => t.status === 'approved').length;
  const total = tasks.length;
  const percentage = Math.round((completed / total) * 100);

  return { total, completed, percentage };
}
