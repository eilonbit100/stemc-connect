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

export type TaskStatus = 'not_submitted' | 'draft' | 'pending_review' | 'returned' | 'approved';

export interface TaskWithStatus extends Task {
  status: TaskStatus;
}

// Map answer status to task status
function computeTaskStatusFromAnswers(
  answerStatuses: string[]
): TaskStatus {
  if (!answerStatuses || answerStatuses.length === 0) return 'not_submitted';

  // If any is returned, task is returned
  if (answerStatuses.some(s => s === 'returned')) return 'returned';

  // If all are approved, task is approved
  if (answerStatuses.every(s => s === 'approved')) return 'approved';

  // If any is submitted/waiting_review, task is pending
  if (answerStatuses.some(s => s === 'submitted' || s === 'waiting_review')) return 'pending_review';

  // If any is draft, task is draft
  if (answerStatuses.some(s => s === 'draft')) return 'draft';

  return 'not_submitted';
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

      // Fetch answers for this user for all tasks in this group
      const taskIds = tasks.map(t => t.id);
      const { data: answers, error: answersError } = await supabase
        .from('answers')
        .select('task_id, status')
        .eq('student_id', user.id)
        .in('task_id', taskIds);

      if (answersError) throw answersError;

      // Group answers by task_id
      const answersByTask = new Map<string, string[]>();
      answers?.forEach(answer => {
        const existing = answersByTask.get(answer.task_id) || [];
        existing.push(answer.status);
        answersByTask.set(answer.task_id, existing);
      });

      // Merge tasks with their computed status
      const tasksWithStatus: TaskWithStatus[] = tasks.map(task => ({
        ...task,
        status: computeTaskStatusFromAnswers(answersByTask.get(task.id) || []),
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
