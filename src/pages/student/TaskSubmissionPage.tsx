import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StudentLayout } from '@/components/student/StudentLayout';
import { SubmissionForm } from '@/components/student/SubmissionForm';
import { useTopic } from '@/hooks/useTopics';
import { useTaskGroup } from '@/hooks/useTaskGroups';
import { useTasks } from '@/hooks/useTasks';
import { useQuestions } from '@/hooks/useQuestions';
import { useTaskAnswers } from '@/hooks/useAnswers';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { ChevronLeft } from 'lucide-react';

export default function TaskSubmissionPage() {
  const { topicId, groupId, taskId } = useParams<{ 
    topicId: string; 
    groupId: string; 
    taskId: string;
  }>();
  const navigate = useNavigate();
  
  const { data: topic, isLoading: topicLoading } = useTopic(topicId);
  const { data: taskGroup, isLoading: groupLoading } = useTaskGroup(groupId);
  const { data: tasks, isLoading: tasksLoading } = useTasks(groupId);
  const { data: questions, isLoading: questionsLoading } = useQuestions(taskId);
  const { data: existingAnswers, isLoading: answersLoading } = useTaskAnswers(taskId);

  const task = tasks?.find(t => t.id === taskId);

  // Redirect if topic is not enabled
  useEffect(() => {
    if (!topicLoading && topic === null) {
      navigate('/student', { replace: true });
    }
    if (!topicLoading && topic && !topic.is_enabled) {
      navigate('/student', { replace: true });
    }
  }, [topic, topicLoading, navigate]);

  const isLoading = topicLoading || groupLoading || tasksLoading || questionsLoading || answersLoading;

  if (isLoading) {
    return (
      <StudentLayout showBackButton backPath={`/student/topic/${topicId}/group/${groupId}`}>
        <div className="space-y-4">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </StudentLayout>
    );
  }

  if (!topic || !taskGroup || !task) {
    return null;
  }

  return (
    <StudentLayout 
      showBackButton 
      backPath={`/student/topic/${topicId}/group/${groupId}`}
    >
      {/* Breadcrumb */}
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/student" className="text-muted-foreground hover:text-foreground">
              נושאים
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronLeft className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbLink 
              href={`/student/topic/${topicId}`}
              className="text-muted-foreground hover:text-foreground"
            >
              {topic.icon} {topic.name}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronLeft className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbLink 
              href={`/student/topic/${topicId}/group/${groupId}`}
              className="text-muted-foreground hover:text-foreground"
            >
              {taskGroup.name}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronLeft className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage className="text-foreground font-medium">
              {task.title}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Task Header */}
      <div className="mb-6 animate-fade-in">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold">{task.title}</h1>
        </div>
        {task.description && (
          <p className="text-muted-foreground">{task.description}</p>
        )}
      </div>

      {/* Submission Form */}
      {questions && questions.length > 0 ? (
        <SubmissionForm
          taskId={taskId!}
          questions={questions}
          existingAnswers={existingAnswers || []}
        />
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          אין שאלות זמינות למשימה זו
        </div>
      )}
    </StudentLayout>
  );
}
