import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StudentLayout } from '@/components/student/StudentLayout';
import { TaskGroupCard } from '@/components/student/TaskGroupCard';
import { useTopic } from '@/hooks/useTopics';
import { useTaskGroups } from '@/hooks/useTaskGroups';
import { useTaskGroupsProgress } from '@/hooks/useTasks';
import { Skeleton } from '@/components/ui/skeleton';

export default function TopicPage() {
  const { topicId } = useParams<{ topicId: string }>();
  const navigate = useNavigate();
  const { data: topic, isLoading: topicLoading } = useTopic(topicId);
  const { data: taskGroups, isLoading: groupsLoading } = useTaskGroups(topicId);
  const { data: unlockedGroups, isLoading: progressLoading } = useTaskGroupsProgress(topicId);

  // Redirect if topic is not enabled or not found
  useEffect(() => {
    if (!topicLoading && topic === null) {
      navigate('/student', { replace: true });
    }
    if (!topicLoading && topic && !topic.is_enabled) {
      navigate('/student', { replace: true });
    }
  }, [topic, topicLoading, navigate]);

  const handleGroupClick = (groupId: string) => {
    navigate(`/student/topic/${topicId}/group/${groupId}`);
  };

  const isLoading = topicLoading || groupsLoading || progressLoading;

  if (topicLoading) {
    return (
      <StudentLayout showBackButton backPath="/student">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        </div>
      </StudentLayout>
    );
  }

  if (!topic) {
    return null;
  }

  return (
    <StudentLayout 
      title={`${topic.icon} ${topic.name}`}
      showBackButton 
      backPath="/student"
    >
      {/* Topic Header */}
      <div className="mb-6 animate-fade-in">
        <p className="text-muted-foreground">
          השלם כל קטגוריה לפי הסדר כדי לפתוח את הבאה
        </p>
      </div>

      {/* Task Groups List */}
      <div className="space-y-3">
        {(groupsLoading || progressLoading) && (
          <>
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </>
        )}

        {taskGroups && !progressLoading && taskGroups.map((group, index) => {
          const isUnlocked = unlockedGroups?.get(group.id) ?? (index === 0);
          
          return (
            <div 
              key={group.id}
              className="animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <TaskGroupCard
                id={group.id}
                name={group.name}
                icon={group.icon}
                isLocked={!isUnlocked}
                onClick={() => handleGroupClick(group.id)}
              />
            </div>
          );
        })}

        {taskGroups && taskGroups.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            אין משימות בנושא זה עדיין
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
