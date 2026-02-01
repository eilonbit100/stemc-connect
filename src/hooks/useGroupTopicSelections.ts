import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export interface GroupTopicSelection {
  id: string;
  class_id: string;
  group_number: number;
  topic_id: string;
  task_group_id: string;
  selected_by: string;
  is_locked: boolean;
  created_at: string;
}

interface TaskGroupForSelection {
  id: string;
  name: string;
  icon: string | null;
  order: number;
}

// Fetch group's selections for a specific topic
export function useGroupTopicSelections(topicId: string | undefined) {
  const { user, profile } = useAuth();

  return useQuery({
    queryKey: ['group-topic-selections', topicId, profile?.class_id, profile?.group_number],
    queryFn: async () => {
      if (!topicId || !user?.id || !profile?.class_id || profile?.group_number === null) {
        return [];
      }

      const { data, error } = await supabase
        .from('group_topic_selections')
        .select('*')
        .eq('topic_id', topicId)
        .eq('class_id', profile.class_id)
        .eq('group_number', profile.group_number);

      if (error) throw error;
      return data as GroupTopicSelection[];
    },
    enabled: !!topicId && !!user?.id && !!profile?.class_id && profile?.group_number !== null,
  });
}

// Get available task groups for selection (order > 1, not mandatory)
export function useSelectableTaskGroups(topicId: string | undefined) {
  return useQuery({
    queryKey: ['selectable-task-groups', topicId],
    queryFn: async () => {
      if (!topicId) return [];

       const { data, error } = await supabase
         .from('task_groups')
         .select('id, name, icon, order')
         .eq('topic_id', topicId)
         .order('order', { ascending: true });

       if (error) throw error;

       // Filter client-side because the column name "order" conflicts with PostgREST's `order` query param
       const selectable = (data ?? []).filter((g) => g.order > 1);
       return selectable as TaskGroupForSelection[];
    },
    enabled: !!topicId,
  });
}

// Check if the first (mandatory) task group is complete
export function useMandatoryTaskGroupComplete(topicId: string | undefined) {
  const { user, profile } = useAuth();

  return useQuery({
    queryKey: ['mandatory-task-group-complete', topicId, user?.id],
    queryFn: async () => {
      if (!topicId || !user?.id) return false;

      // Get the first task group (order = 1)
      const { data: firstGroup, error: groupError } = await supabase
        .from('task_groups')
        .select('id')
        .eq('topic_id', topicId)
        .order('order', { ascending: true })
        .limit(1)
        .single();

      if (groupError || !firstGroup) return false;

      // Get questions for the first task group
      const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id, type')
        .eq('task_group_id', firstGroup.id)
        .eq('is_active', true);

      if (questionsError) return false;

      // Filter out videos
      const questionItems = questions?.filter(q => q.type !== 'video') || [];
      
      if (questionItems.length === 0) return true;

      // Check if all questions are answered (by group)
      const questionIds = questionItems.map(q => q.id);
      const { data: answers, error: answersError } = await supabase
        .from('answers')
        .select('question_id, status')
        .in('question_id', questionIds);

      if (answersError) return false;

      const submittedStatuses = ['submitted', 'waiting_review', 'approved'];
      const submittedQuestions = new Set(
        answers?.filter(a => submittedStatuses.includes(a.status)).map(a => a.question_id) || []
      );

      return questionItems.every(q => submittedQuestions.has(q.id));
    },
    enabled: !!topicId && !!user?.id,
  });
}

// Mutation to select task groups
export function useSelectTaskGroups() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ topicId, taskGroupIds }: { topicId: string; taskGroupIds: string[] }) => {
      if (!user?.id || !profile?.class_id || profile?.group_number === null) {
        throw new Error('User not authenticated or not in a group');
      }

      if (taskGroupIds.length !== 2) {
        throw new Error('Must select exactly 2 task groups');
      }

      // Insert selections one by one to properly work with RLS policy
      for (const taskGroupId of taskGroupIds) {
        const { error } = await supabase
          .from('group_topic_selections')
          .insert({
            class_id: profile.class_id!,
            group_number: profile.group_number!,
            topic_id: topicId,
            task_group_id: taskGroupId,
            selected_by: user.id,
            is_locked: true,
          });

        if (error) throw error;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-topic-selections', variables.topicId] });
      toast.success('הנושאים נבחרו בהצלחה!');
    },
    onError: (error: Error) => {
      console.error('Error selecting task groups:', error);
      toast.error('שגיאה בבחירת הנושאים');
    },
  });
}

// Helper to check if a task group is available to the group
export function useIsTaskGroupAvailable(taskGroupId: string | undefined, topicId: string | undefined) {
  const { data: selections } = useGroupTopicSelections(topicId);
  
  // Get the task group order
  const { data: taskGroup } = useQuery({
    queryKey: ['task-group-order', taskGroupId],
    queryFn: async () => {
      if (!taskGroupId) return null;
      
      const { data, error } = await supabase
        .from('task_groups')
        .select('order')
        .eq('id', taskGroupId)
        .single();
        
      if (error) return null;
      return data;
    },
    enabled: !!taskGroupId,
  });

  // First task group (order <= 1) is always available
  if (taskGroup?.order === 1 || taskGroup?.order === 0) {
    return { isAvailable: true, isSelected: false, isMandatory: true };
  }

  // Check if this task group was selected
  const isSelected = selections?.some(s => s.task_group_id === taskGroupId) ?? false;
  
  return { isAvailable: isSelected, isSelected, isMandatory: false };
}
