import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StudentLayout } from '@/components/student/StudentLayout';
import { TaskGroupCard } from '@/components/student/TaskGroupCard';
import { TopicSelectionModal } from '@/components/student/TopicSelectionModal';
import { SelectionStatusBanner } from '@/components/student/SelectionStatusBanner';
import { useTopic } from '@/hooks/useTopics';
import { useTaskGroups } from '@/hooks/useTaskGroups';
import { useTaskGroupsProgress } from '@/hooks/useTasks';
import { useGroupTopicSelections, useMandatoryTaskGroupComplete } from '@/hooks/useGroupTopicSelections';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/ui/skeleton';

export default function TopicPage() {
  const { topicId } = useParams<{ topicId: string }>();
  const navigate = useNavigate();
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const { profile } = useAuth();
  
  // Check if user is in open mode - all restrictions are bypassed
  const isOpenMode = profile?.is_open_mode ?? false;
  
  const { data: topic, isLoading: topicLoading } = useTopic(topicId);
  const { data: taskGroups, isLoading: groupsLoading } = useTaskGroups(topicId);
  const { data: unlockedGroups, isLoading: progressLoading } = useTaskGroupsProgress(topicId);
  const { data: selections, isLoading: selectionsLoading } = useGroupTopicSelections(topicId);
  const { data: isMandatoryComplete } = useMandatoryTaskGroupComplete(topicId);

  // Check if group has made selections
  const hasSelections = selections && selections.length >= 2;
  const selectedTaskGroupIds = new Set(selections?.map(s => s.task_group_id) || []);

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

  const isLoading = topicLoading || groupsLoading || progressLoading || selectionsLoading;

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

      {/* Selection Status Banner - show only if there are selectable groups (more than 1 task group) and not in open mode */}
      {taskGroups && taskGroups.length > 1 && !isOpenMode && (
        <div className="mb-6 animate-fade-in">
          <SelectionStatusBanner 
            topicId={topicId!} 
            onOpenSelection={() => setIsSelectionModalOpen(true)} 
          />
        </div>
      )}

      {/* Task Groups List */}
      <div className="space-y-3">
        {(groupsLoading || progressLoading || selectionsLoading) && (
          <>
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </>
        )}

        {taskGroups && !progressLoading && !selectionsLoading && taskGroups.map((group, index) => {
          const isMandatory = group.order === 1 || index === 0;
          const isUnlocked = unlockedGroups?.get(group.id) ?? (index === 0);
          
          // In open mode - everything is unlocked and available
          if (isOpenMode) {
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
                  isLocked={false}
                  isNotSelected={false}
                  isMandatory={isMandatory}
                  onClick={() => handleGroupClick(group.id)}
                />
              </div>
            );
          }
          
          // Regular mode - normal lock/selection logic
          // Determine if this task group is available based on selections
          let isNotSelected = false;
          if (!isMandatory && hasSelections) {
            // If group made selections and this isn't one of them, mark as not selected
            isNotSelected = !selectedTaskGroupIds.has(group.id);
          }

          // For non-mandatory groups that haven't been selected yet (no selections made),
          // they should still show as locked until selections are made
          let showAsLocked = !isUnlocked;
          if (!isMandatory && !hasSelections && isMandatoryComplete) {
            // Mandatory complete but no selections yet - show as locked waiting for selection
            showAsLocked = true;
          }
          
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
                isLocked={showAsLocked && !isNotSelected}
                isNotSelected={isNotSelected}
                isMandatory={isMandatory}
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

      {/* Selection Modal */}
      <TopicSelectionModal
        topicId={topicId!}
        isOpen={isSelectionModalOpen}
        onClose={() => setIsSelectionModalOpen(false)}
      />
    </StudentLayout>
  );
}
