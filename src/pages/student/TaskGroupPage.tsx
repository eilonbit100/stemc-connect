import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StudentLayout } from '@/components/student/StudentLayout';
import { TaskItem } from '@/components/student/TaskItem';
import { TaskGroupQuestionView } from '@/components/student/TaskGroupQuestionView';
import { useTopic } from '@/hooks/useTopics';
import { useTaskGroup } from '@/hooks/useTaskGroups';
import { useTasks } from '@/hooks/useTasks';
import { useQuestionsByTaskGroup } from '@/hooks/useQuestions';
import { useTaskGroupAnswers } from '@/hooks/useAnswers';
import { Skeleton } from '@/components/ui/skeleton';

export default function TaskGroupPage() {
  const { topicId, groupId } = useParams<{ topicId: string; groupId: string }>();
  const navigate = useNavigate();
  const { data: topic, isLoading: topicLoading } = useTopic(topicId);
  const { data: taskGroup, isLoading: groupLoading } = useTaskGroup(groupId);
  const { data: tasks, isLoading: tasksLoading } = useTasks(groupId);
  const { data: directQuestions, isLoading: questionsLoading } = useQuestionsByTaskGroup(groupId);
  const { data: existingAnswers, isLoading: answersLoading } = useTaskGroupAnswers(groupId);

  // Redirect if topic is not enabled or not found
  useEffect(() => {
    if (!topicLoading && topic === null) {
      navigate('/student', { replace: true });
    }
    if (!topicLoading && topic && !topic.is_enabled) {
      navigate('/student', { replace: true });
    }
  }, [topic, topicLoading, navigate]);

  const isLoading = topicLoading || groupLoading || tasksLoading || questionsLoading || answersLoading;

  // Check if we have direct questions attached to task_group
  const hasDirectQuestions = directQuestions && directQuestions.length > 0;

  if (isLoading) {
    return (
      <StudentLayout showBackButton backPath={`/student/topic/${topicId}`}>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        </div>
      </StudentLayout>
    );
  }

  if (!topic || !taskGroup) {
    return null;
  }

  return (
    <StudentLayout 
      title={`${taskGroup.icon || '📋'} ${taskGroup.name}`}
      showBackButton 
      backPath={`/student/topic/${topicId}`}
    >
      {/* Group Header */}
      <div className="mb-6 animate-fade-in">
        <p className="text-muted-foreground">
          {topic.icon} {topic.name} / {taskGroup.name}
        </p>
      </div>

      {/* Direct Questions View (videos and questions attached to task_group) */}
      {hasDirectQuestions && (
        <TaskGroupQuestionView
          taskGroupId={groupId!}
          questions={directQuestions}
          existingAnswers={existingAnswers || []}
        />
      )}

      {/* Tasks List (when there are tasks under the task_group) */}
      {!hasDirectQuestions && (
        <div className="space-y-3">
          {tasks && tasks.map((task, index) => (
            <div 
              key={task.id}
              className="animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <TaskItem
                title={task.title}
                description={task.description}
                status={task.status}
                onClick={() => navigate(`/student/topic/${topicId}/group/${groupId}/task/${task.id}`)}
              />
            </div>
          ))}

          {tasks && tasks.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              אין משימות בקבוצה זו עדיין
            </div>
          )}
        </div>
      )}
    </StudentLayout>
  );
}
