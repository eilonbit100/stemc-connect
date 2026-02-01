import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface TopicProgress {
  topicId: string;
  totalQuestions: number;
  submittedQuestions: number;
  percentage: number;
  isComplete: boolean;
}

// Hook to get progress for a single topic
export function useTopicProgress(topicId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['topic-progress', topicId, user?.id],
    queryFn: async (): Promise<TopicProgress | null> => {
      if (!topicId || !user?.id) return null;

      // Get all task groups for this topic
      const { data: taskGroups, error: groupsError } = await supabase
        .from('task_groups')
        .select('id')
        .eq('topic_id', topicId);

      if (groupsError) throw groupsError;
      if (!taskGroups || taskGroups.length === 0) {
        return { topicId, totalQuestions: 0, submittedQuestions: 0, percentage: 0, isComplete: true };
      }

      const groupIds = taskGroups.map(g => g.id);

      // Get all questions for these task groups (excluding videos)
      const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id, type')
        .in('task_group_id', groupIds)
        .eq('is_active', true);

      if (questionsError) throw questionsError;

      // Filter out videos
      const questionItems = questions?.filter(q => q.type !== 'video') || [];
      const totalQuestions = questionItems.length;

      if (totalQuestions === 0) {
        return { topicId, totalQuestions: 0, submittedQuestions: 0, percentage: 100, isComplete: true };
      }

      // Get answers for these questions (RLS includes group members' answers)
      const questionIds = questionItems.map(q => q.id);
      const { data: answers, error: answersError } = await supabase
        .from('answers')
        .select('question_id, status')
        .in('question_id', questionIds);

      if (answersError) throw answersError;

      // Count submitted questions
      const submittedStatuses = ['submitted', 'waiting_review', 'approved'];
      const submittedQuestionIds = new Set(
        answers?.filter(a => submittedStatuses.includes(a.status)).map(a => a.question_id) || []
      );

      const submittedQuestions = submittedQuestionIds.size;
      const percentage = Math.round((submittedQuestions / totalQuestions) * 100);
      const isComplete = submittedQuestions >= totalQuestions;

      return { topicId, totalQuestions, submittedQuestions, percentage, isComplete };
    },
    enabled: !!topicId && !!user?.id,
  });
}

// Hook to get progress for all topics at once (more efficient)
export function useAllTopicsProgress(topicIds: string[]) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['all-topics-progress', topicIds, user?.id],
    queryFn: async (): Promise<Map<string, TopicProgress>> => {
      const progressMap = new Map<string, TopicProgress>();
      
      if (!user?.id || topicIds.length === 0) return progressMap;

      // Get all task groups for all topics
      const { data: taskGroups, error: groupsError } = await supabase
        .from('task_groups')
        .select('id, topic_id')
        .in('topic_id', topicIds);

      if (groupsError) throw groupsError;

      // Initialize progress for all topics
      topicIds.forEach(id => {
        progressMap.set(id, {
          topicId: id,
          totalQuestions: 0,
          submittedQuestions: 0,
          percentage: 0,
          isComplete: true,
        });
      });

      if (!taskGroups || taskGroups.length === 0) return progressMap;

      const groupIds = taskGroups.map(g => g.id);

      // Get all questions for all task groups
      const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id, task_group_id, type')
        .in('task_group_id', groupIds)
        .eq('is_active', true);

      if (questionsError) throw questionsError;

      // Filter out videos
      const questionItems = questions?.filter(q => q.type !== 'video') || [];

      if (questionItems.length === 0) return progressMap;

      // Get all answers
      const questionIds = questionItems.map(q => q.id);
      const { data: answers, error: answersError } = await supabase
        .from('answers')
        .select('question_id, status')
        .in('question_id', questionIds);

      if (answersError) throw answersError;

      // Build lookup maps
      const groupToTopic = new Map<string, string>();
      taskGroups.forEach(g => groupToTopic.set(g.id, g.topic_id));

      const questionToGroup = new Map<string, string>();
      questionItems.forEach(q => {
        if (q.task_group_id) questionToGroup.set(q.id, q.task_group_id);
      });

      // Count questions per topic
      const questionsPerTopic = new Map<string, Set<string>>();
      questionItems.forEach(q => {
        if (q.task_group_id) {
          const topicId = groupToTopic.get(q.task_group_id);
          if (topicId) {
            if (!questionsPerTopic.has(topicId)) {
              questionsPerTopic.set(topicId, new Set());
            }
            questionsPerTopic.get(topicId)!.add(q.id);
          }
        }
      });

      // Count submitted questions per topic
      const submittedStatuses = ['submitted', 'waiting_review', 'approved'];
      const submittedPerTopic = new Map<string, Set<string>>();
      
      answers?.forEach(a => {
        if (submittedStatuses.includes(a.status)) {
          const groupId = questionToGroup.get(a.question_id);
          if (groupId) {
            const topicId = groupToTopic.get(groupId);
            if (topicId) {
              if (!submittedPerTopic.has(topicId)) {
                submittedPerTopic.set(topicId, new Set());
              }
              submittedPerTopic.get(topicId)!.add(a.question_id);
            }
          }
        }
      });

      // Calculate progress for each topic
      topicIds.forEach(topicId => {
        const questionSet = questionsPerTopic.get(topicId);
        const submittedSet = submittedPerTopic.get(topicId);
        
        const totalQuestions = questionSet?.size || 0;
        const submittedQuestions = submittedSet?.size || 0;
        const percentage = totalQuestions > 0 ? Math.round((submittedQuestions / totalQuestions) * 100) : 100;
        const isComplete = submittedQuestions >= totalQuestions;

        progressMap.set(topicId, {
          topicId,
          totalQuestions,
          submittedQuestions,
          percentage,
          isComplete,
        });
      });

      return progressMap;
    },
    enabled: !!user?.id && topicIds.length > 0,
  });
}
