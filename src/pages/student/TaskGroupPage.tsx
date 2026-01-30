import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StudentLayout } from '@/components/student/StudentLayout';
import { TaskItem } from '@/components/student/TaskItem';
import { TaskGroupQuestionView } from '@/components/student/TaskGroupQuestionView';
import { useTopic } from '@/hooks/useTopics';
import { useTaskGroup } from '@/hooks/useTaskGroups';
import { useTasks, useTaskGroupsProgress } from '@/hooks/useTasks';
import { useQuestionsByTaskGroup } from '@/hooks/useQuestions';
import { useTaskGroupAnswers } from '@/hooks/useAnswers';
import { useAuth } from '@/hooks/useAuth';
import { useMaxTaskGroupGreeting, useMaxGroupEncouragement } from '@/hooks/useMaxGreetings';
import { Skeleton } from '@/components/ui/skeleton';
import { Lock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function TaskGroupPage() {
  const { topicId, groupId } = useParams<{ topicId: string; groupId: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { data: topic, isLoading: topicLoading } = useTopic(topicId);
  const { data: taskGroup, isLoading: groupLoading } = useTaskGroup(groupId);
  const { data: tasks, isLoading: tasksLoading } = useTasks(groupId);
  const { data: directQuestions, isLoading: questionsLoading } = useQuestionsByTaskGroup(groupId);
  const { data: existingAnswers, isLoading: answersLoading } = useTaskGroupAnswers(groupId);
  const { data: unlockedGroups, isLoading: progressLoading } = useTaskGroupsProgress(topicId);

  // Show Max greeting when entering a new task group
  useMaxTaskGroupGreeting(groupId, topic?.name);
  
  // Show spontaneous group encouragement after 2 minutes
  useMaxGroupEncouragement();

  // Check if user is in open mode - bypasses all restrictions
  const isOpenMode = profile?.is_open_mode ?? false;

  // Check if this group is unlocked (open mode always unlocked)
  const isUnlocked = isOpenMode || (unlockedGroups?.get(groupId!) ?? true);

  // Redirect if topic is not enabled or not found
  useEffect(() => {
    if (!topicLoading && topic === null) {
      navigate('/student', { replace: true });
    }
    if (!topicLoading && topic && !topic.is_enabled) {
      navigate('/student', { replace: true });
    }
  }, [topic, topicLoading, navigate]);

  const isLoading = topicLoading || groupLoading || tasksLoading || questionsLoading || answersLoading || progressLoading;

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

  // Show locked message if group is not unlocked
  if (!isUnlocked) {
    return (
      <StudentLayout 
        title={`${taskGroup.icon || '📋'} ${taskGroup.name}`}
        showBackButton 
        backPath={`/student/topic/${topicId}`}
      >
        <Card className="mt-8">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold mb-2">קטגוריה נעולה</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
              כדי לפתוח קטגוריה זו, יש להשלים קודם את כל המשימות בקטגוריות הקודמות.
            </p>
            <Button onClick={() => navigate(`/student/topic/${topicId}`)}>
              חזרה לרשימת הקטגוריות
            </Button>
          </CardContent>
        </Card>
      </StudentLayout>
    );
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
          topicName={topic.name}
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
