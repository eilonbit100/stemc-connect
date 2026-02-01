import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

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
        if (answer.task_id) {
          const existing = answersByTask.get(answer.task_id) || [];
          existing.push(answer.status);
          answersByTask.set(answer.task_id, existing);
        }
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

// Hook to get progress for a task group based on questions (not tasks)
// Now uses group-based progress - RLS returns answers from all group members
export function useTaskGroupQuestionProgress(groupId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['task-group-question-progress', groupId, user?.id],
    queryFn: async () => {
      if (!groupId || !user?.id) {
        return { total: 0, completed: 0, submitted: 0, percentage: 0, isComplete: false };
      }

      // Fetch questions for this task_group (only non-video questions count)
      const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id, type')
        .eq('task_group_id', groupId)
        .eq('is_active', true);

      if (questionsError) throw questionsError;

      // Filter out videos - only count actual questions
      const questionItems = questions?.filter(q => q.type !== 'video') || [];
      const total = questionItems.length;

      if (total === 0) {
        return { total: 0, completed: 0, submitted: 0, percentage: 100, isComplete: true };
      }

      // Fetch answers for these questions (RLS now returns group members' answers too)
      const questionIds = questionItems.map(q => q.id);
      const { data: answers, error: answersError } = await supabase
        .from('answers')
        .select('question_id, status')
        .in('question_id', questionIds);

      if (answersError) throw answersError;

      // Count submitted answers (submitted, waiting_review, or approved)
      // Only count unique questions that have been answered
      const submittedStatuses = ['submitted', 'waiting_review', 'approved'];
      const answeredQuestions = new Set<string>();
      const approvedQuestions = new Set<string>();
      
      answers?.forEach(a => {
        if (submittedStatuses.includes(a.status)) {
          answeredQuestions.add(a.question_id);
        }
        if (a.status === 'approved') {
          approvedQuestions.add(a.question_id);
        }
      });

      const submitted = answeredQuestions.size;
      const completed = approvedQuestions.size;
      const percentage = Math.round((submitted / total) * 100);
      const isComplete = submitted >= total;

      return { total, completed, submitted, percentage, isComplete };
    },
    enabled: !!groupId && !!user?.id,
  });
}

// Hook to check if all previous task groups in a topic are complete
// Now uses group-based progress - RLS returns answers from all group members
export function useTaskGroupsProgress(topicId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['task-groups-progress', topicId, user?.id],
    queryFn: async () => {
      if (!topicId || !user?.id) return new Map<string, boolean>();

      // Fetch all task groups for this topic, ordered
      const { data: taskGroups, error: groupsError } = await supabase
        .from('task_groups')
        .select('id')
        .eq('topic_id', topicId)
        .order('order', { ascending: true });

      if (groupsError) throw groupsError;

      if (!taskGroups || taskGroups.length === 0) {
        return new Map<string, boolean>();
      }

      // Fetch all questions for all task groups
      const groupIds = taskGroups.map(g => g.id);
      const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id, task_group_id, type')
        .in('task_group_id', groupIds)
        .eq('is_active', true);

      if (questionsError) throw questionsError;

      // Fetch all answers visible to this user (RLS now includes group members)
      const questionIds = questions?.map(q => q.id) || [];
      const { data: answers, error: answersError } = await supabase
        .from('answers')
        .select('question_id, status')
        .in('question_id', questionIds);

      if (answersError) throw answersError;

      // Create a map of question_id -> is submitted
      const submittedStatuses = ['submitted', 'waiting_review', 'approved'];
      const submittedQuestions = new Set(
        answers?.filter(a => submittedStatuses.includes(a.status)).map(a => a.question_id) || []
      );

      // Calculate completion for each task group
      const groupCompletion = new Map<string, boolean>();
      
      for (const group of taskGroups) {
        const groupQuestions = questions?.filter(
          q => q.task_group_id === group.id && q.type !== 'video'
        ) || [];
        
        if (groupQuestions.length === 0) {
          // No questions = complete
          groupCompletion.set(group.id, true);
        } else {
          // Check if all questions are submitted
          const allSubmitted = groupQuestions.every(q => submittedQuestions.has(q.id));
          groupCompletion.set(group.id, allSubmitted);
        }
      }

      // Now calculate which groups are unlocked
      const unlockedGroups = new Map<string, boolean>();
      
      for (let i = 0; i < taskGroups.length; i++) {
        const groupId = taskGroups[i].id;
        
        if (i === 0) {
          // First group is always unlocked
          unlockedGroups.set(groupId, true);
        } else {
          // Check if all previous groups are complete
          let allPreviousComplete = true;
          for (let j = 0; j < i; j++) {
            if (!groupCompletion.get(taskGroups[j].id)) {
              allPreviousComplete = false;
              break;
            }
          }
          unlockedGroups.set(groupId, allPreviousComplete);
        }
      }

      return unlockedGroups;
    },
    enabled: !!topicId && !!user?.id,
  });
}
