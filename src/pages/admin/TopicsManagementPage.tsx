import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  ArrowRight,
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Atom,
  FileText,
  Video,
  HelpCircle,
  Settings,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  useTopics, 
  useCreateTopic, 
  useUpdateTopic, 
  useDeleteTopic,
  useTaskGroups,
  useCreateTaskGroup,
  useUpdateTaskGroup,
  useDeleteTaskGroup,
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useQuestions,
  useCreateQuestion,
  useUpdateQuestion,
  useDeleteQuestion,
  useReorderQuestion,
  Question,
} from '@/hooks/useTopicsManagement';

const topicIcons = [
  { icon: '🚀', label: 'חלל' },
  { icon: '🏥', label: 'רפואה' },
  { icon: '🏛️', label: 'אדריכלות' },
  { icon: '🔒', label: 'סייבר' },
  { icon: '🔬', label: 'מדע' },
  { icon: '🌍', label: 'סביבה' },
  { icon: '🎨', label: 'אומנות' },
  { icon: '📚', label: 'כללי' },
];

const subjectIcons = [
  { icon: '🔬', label: 'Science' },
  { icon: '💻', label: 'Technology' },
  { icon: '⚙️', label: 'Engineering' },
  { icon: '📐', label: 'Math' },
];

type ViewMode = 'topics' | 'taskGroups' | 'tasks' | 'questions';

export default function TopicsManagementPage() {
  const navigate = useNavigate();
  
  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('topics');
  const [selectedTopic, setSelectedTopic] = useState<{ id: string; name: string; icon: string } | null>(null);
  const [selectedTaskGroup, setSelectedTaskGroup] = useState<{ id: string; name: string; icon: string | null } | null>(null);
  const [selectedTask, setSelectedTask] = useState<{ id: string; title: string } | null>(null);

  // Data hooks
  const { data: topics, isLoading: topicsLoading } = useTopics();
  const { data: taskGroups, isLoading: taskGroupsLoading } = useTaskGroups(selectedTopic?.id);
  const { data: tasks, isLoading: tasksLoading } = useTasks(selectedTaskGroup?.id);
  const { data: questions, isLoading: questionsLoading } = useQuestions(selectedTask?.id);

  // Mutation hooks
  const createTopic = useCreateTopic();
  const updateTopic = useUpdateTopic();
  const deleteTopic = useDeleteTopic();
  const createTaskGroup = useCreateTaskGroup();
  const updateTaskGroup = useUpdateTaskGroup();
  const deleteTaskGroup = useDeleteTaskGroup();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const createQuestion = useCreateQuestion();
  const updateQuestion = useUpdateQuestion();
  const deleteQuestion = useDeleteQuestion();
  const reorderQuestion = useReorderQuestion();

  // Dialog states
  const [createTopicOpen, setCreateTopicOpen] = useState(false);
  const [editTopicOpen, setEditTopicOpen] = useState(false);
  const [deleteTopicOpen, setDeleteTopicOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<NonNullable<typeof topics>[0] | null>(null);

  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [deleteGroupOpen, setDeleteGroupOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<NonNullable<typeof taskGroups>[0] | null>(null);

  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [editTaskOpen, setEditTaskOpen] = useState(false);
  const [deleteTaskOpen, setDeleteTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<NonNullable<typeof tasks>[0] | null>(null);

  const [createQuestionOpen, setCreateQuestionOpen] = useState(false);
  const [editQuestionOpen, setEditQuestionOpen] = useState(false);
  const [deleteQuestionOpen, setDeleteQuestionOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('📚');
  const [formDescription, setFormDescription] = useState('');
  
  // Question form states
  const [formQuestionType, setFormQuestionType] = useState<'question' | 'video'>('question');
  const [formQuestionTitle, setFormQuestionTitle] = useState('');
  const [formQuestionText, setFormQuestionText] = useState('');
  const [formVideoUrl, setFormVideoUrl] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);

  // Navigation functions
  const openTopic = (topic: NonNullable<typeof topics>[0]) => {
    setSelectedTopic({ id: topic.id, name: topic.name, icon: topic.icon });
    setViewMode('taskGroups');
  };

  const openTaskGroup = (group: NonNullable<typeof taskGroups>[0]) => {
    setSelectedTaskGroup({ id: group.id, name: group.name, icon: group.icon });
    setViewMode('tasks');
  };

  const openTask = (task: NonNullable<typeof tasks>[0]) => {
    setSelectedTask({ id: task.id, title: task.title });
    setViewMode('questions');
  };

  const goBack = () => {
    if (viewMode === 'questions') {
      setSelectedTask(null);
      setViewMode('tasks');
    } else if (viewMode === 'tasks') {
      setSelectedTaskGroup(null);
      setViewMode('taskGroups');
    } else if (viewMode === 'taskGroups') {
      setSelectedTopic(null);
      setViewMode('topics');
    }
  };

  // Topic handlers
  const handleCreateTopic = async () => {
    if (!formName.trim()) return;
    await createTopic.mutateAsync({ name: formName, icon: formIcon });
    setCreateTopicOpen(false);
    resetForm();
  };

  const handleEditTopic = async () => {
    if (!editingTopic || !formName.trim()) return;
    await updateTopic.mutateAsync({ id: editingTopic.id, name: formName, icon: formIcon });
    setEditTopicOpen(false);
    resetForm();
  };

  const handleDeleteTopic = async () => {
    if (!editingTopic) return;
    await deleteTopic.mutateAsync(editingTopic.id);
    setDeleteTopicOpen(false);
    setEditingTopic(null);
  };

  const handleToggleTopic = async (topic: NonNullable<typeof topics>[0]) => {
    await updateTopic.mutateAsync({ id: topic.id, is_enabled: !topic.is_enabled });
  };

  // Task Group handlers
  const handleCreateGroup = async () => {
    if (!formName.trim() || !selectedTopic) return;
    await createTaskGroup.mutateAsync({ 
      name: formName, 
      icon: formIcon,
      topic_id: selectedTopic.id 
    });
    setCreateGroupOpen(false);
    resetForm();
  };

  const handleEditGroup = async () => {
    if (!editingGroup || !formName.trim()) return;
    await updateTaskGroup.mutateAsync({ id: editingGroup.id, name: formName, icon: formIcon });
    setEditGroupOpen(false);
    resetForm();
  };

  const handleDeleteGroup = async () => {
    if (!editingGroup) return;
    await deleteTaskGroup.mutateAsync(editingGroup.id);
    setDeleteGroupOpen(false);
    setEditingGroup(null);
  };

  // Task handlers
  const handleCreateTask = async () => {
    if (!formName.trim() || !selectedTaskGroup) return;
    await createTask.mutateAsync({ 
      title: formName, 
      description: formDescription,
      task_group_id: selectedTaskGroup.id 
    });
    setCreateTaskOpen(false);
    resetForm();
  };

  const handleEditTask = async () => {
    if (!editingTask || !formName.trim()) return;
    await updateTask.mutateAsync({ 
      id: editingTask.id, 
      title: formName, 
      description: formDescription 
    });
    setEditTaskOpen(false);
    resetForm();
  };

  const handleDeleteTask = async () => {
    if (!editingTask) return;
    await deleteTask.mutateAsync(editingTask.id);
    setDeleteTaskOpen(false);
    setEditingTask(null);
  };

  // Question handlers
  const handleCreateQuestion = async () => {
    if (!selectedTask) return;
    
    if (formQuestionType === 'question' && !formQuestionText.trim()) return;
    if (formQuestionType === 'video' && !formVideoUrl.trim()) return;

    await createQuestion.mutateAsync({
      task_id: selectedTask.id,
      type: formQuestionType,
      title: formQuestionTitle || undefined,
      text: formQuestionType === 'question' ? formQuestionText : undefined,
      video_url: formQuestionType === 'video' ? formVideoUrl : undefined,
    });
    setCreateQuestionOpen(false);
    resetQuestionForm();
  };

  const handleEditQuestion = async () => {
    if (!editingQuestion) return;

    await updateQuestion.mutateAsync({
      id: editingQuestion.id,
      type: formQuestionType,
      title: formQuestionTitle || undefined,
      text: formQuestionType === 'question' ? formQuestionText : '',
      video_url: formQuestionType === 'video' ? formVideoUrl : null,
      is_active: formIsActive,
    });
    setEditQuestionOpen(false);
    resetQuestionForm();
  };

  const handleDeleteQuestion = async () => {
    if (!editingQuestion) return;
    await deleteQuestion.mutateAsync(editingQuestion.id);
    setDeleteQuestionOpen(false);
    setEditingQuestion(null);
  };

  const handleMoveQuestion = async (question: Question, direction: 'up' | 'down') => {
    if (!questions) return;
    
    const currentIndex = questions.findIndex(q => q.id === question.id);
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    
    const targetQuestion = questions[targetIndex];
    
    await reorderQuestion.mutateAsync({
      id: question.id,
      newOrder: targetQuestion.order,
      swapWithId: targetQuestion.id,
      swapWithOrder: question.order,
    });
  };

  const resetForm = () => {
    setFormName('');
    setFormIcon('📚');
    setFormDescription('');
  };

  const resetQuestionForm = () => {
    setFormQuestionType('question');
    setFormQuestionTitle('');
    setFormQuestionText('');
    setFormVideoUrl('');
    setFormIsActive(true);
  };

  const openEditTopicDialog = (topic: NonNullable<typeof topics>[0]) => {
    setEditingTopic(topic);
    setFormName(topic.name);
    setFormIcon(topic.icon);
    setEditTopicOpen(true);
  };

  const openEditGroupDialog = (group: NonNullable<typeof taskGroups>[0]) => {
    setEditingGroup(group);
    setFormName(group.name);
    setFormIcon(group.icon || '📋');
    setEditGroupOpen(true);
  };

  const openEditTaskDialog = (task: NonNullable<typeof tasks>[0]) => {
    setEditingTask(task);
    setFormName(task.title);
    setFormDescription(task.description || '');
    setEditTaskOpen(true);
  };

  const openEditQuestionDialog = (question: Question) => {
    setEditingQuestion(question);
    setFormQuestionType(question.type);
    setFormQuestionTitle(question.title || '');
    setFormQuestionText(question.text || '');
    setFormVideoUrl(question.video_url || '');
    setFormIsActive(question.is_active);
    setEditQuestionOpen(true);
  };

  const isLoading = viewMode === 'topics' ? topicsLoading : 
                   viewMode === 'taskGroups' ? taskGroupsLoading : 
                   viewMode === 'tasks' ? tasksLoading : questionsLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container px-4 py-8">
          <Skeleton className="h-10 w-40 mb-8" />
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-16" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            {viewMode === 'topics' ? (
              <Button variant="ghost" onClick={() => navigate('/dashboard')}>
                <ArrowRight className="h-4 w-4 ml-2" />
                חזרה
              </Button>
            ) : (
              <Button variant="ghost" onClick={goBack}>
                <ArrowRight className="h-4 w-4 ml-2" />
                חזרה
              </Button>
            )}
            <div>
              {viewMode === 'topics' && (
                <>
                  <h1 className="text-2xl font-bold">משימות</h1>
                  <p className="text-muted-foreground">בחר תחום להמשך</p>
                </>
              )}
              {viewMode === 'taskGroups' && selectedTopic && (
                <>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    <span>{selectedTopic.icon}</span>
                    {selectedTopic.name}
                  </h1>
                  <p className="text-muted-foreground">נושאי STEM</p>
                </>
              )}
              {viewMode === 'tasks' && selectedTaskGroup && (
                <>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    <span>{selectedTaskGroup.icon}</span>
                    {selectedTaskGroup.name}
                  </h1>
                  <p className="text-muted-foreground">משימות לתלמידים</p>
                </>
              )}
              {viewMode === 'questions' && selectedTask && (
                <>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    <FileText className="h-6 w-6" />
                    {selectedTask.title}
                  </h1>
                  <p className="text-muted-foreground">ניהול תכנים</p>
                </>
              )}
            </div>
          </div>
          
          {viewMode === 'topics' && (
            <Button onClick={() => { resetForm(); setCreateTopicOpen(true); }} className="gap-2">
              <Plus className="h-4 w-4" />
              תחום חדש
            </Button>
          )}
          {viewMode === 'taskGroups' && (
            <Button onClick={() => { resetForm(); setCreateGroupOpen(true); }} className="gap-2">
              <Plus className="h-4 w-4" />
              נושא STEM חדש
            </Button>
          )}
          {viewMode === 'tasks' && (
            <Button onClick={() => { resetForm(); setCreateTaskOpen(true); }} className="gap-2">
              <Plus className="h-4 w-4" />
              משימה חדשה
            </Button>
          )}
          {viewMode === 'questions' && (
            <Button onClick={() => { resetQuestionForm(); setCreateQuestionOpen(true); }} className="gap-2">
              <Plus className="h-4 w-4" />
              הוסף פריט
            </Button>
          )}
        </div>

        {/* Breadcrumb */}
        {viewMode !== 'topics' && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <button onClick={() => { setViewMode('topics'); setSelectedTopic(null); setSelectedTaskGroup(null); setSelectedTask(null); }} className="hover:text-foreground">
              משימות
            </button>
            {selectedTopic && (
              <>
                <ChevronLeft className="h-4 w-4" />
                <button 
                  onClick={() => { setViewMode('taskGroups'); setSelectedTaskGroup(null); setSelectedTask(null); }} 
                  className={viewMode === 'taskGroups' ? 'text-foreground font-medium' : 'hover:text-foreground'}
                >
                  {selectedTopic.icon} {selectedTopic.name}
                </button>
              </>
            )}
            {selectedTaskGroup && (
              <>
                <ChevronLeft className="h-4 w-4" />
                <button
                  onClick={() => { setViewMode('tasks'); setSelectedTask(null); }}
                  className={viewMode === 'tasks' ? 'text-foreground font-medium' : 'hover:text-foreground'}
                >
                  {selectedTaskGroup.icon} {selectedTaskGroup.name}
                </button>
              </>
            )}
            {selectedTask && (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span className="text-foreground font-medium">
                  {selectedTask.title}
                </span>
              </>
            )}
          </div>
        )}

        {/* Topics Grid */}
        {viewMode === 'topics' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {topics?.map((topic) => (
              <div
                key={topic.id}
                className={`
                  relative rounded-2xl border bg-card p-6 
                  transition-all duration-300 hover:shadow-lg cursor-pointer
                  ${!topic.is_enabled ? 'opacity-60' : ''}
                `}
                onClick={() => openTopic(topic)}
              >
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <Badge variant={topic.is_enabled ? 'default' : 'secondary'}>
                    {topic.is_enabled ? 'פעיל' : 'מושבת'}
                  </Badge>
                </div>

                <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center text-3xl mb-4">
                  {topic.icon}
                </div>

                <h3 className="text-xl font-bold mb-2">{topic.name}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  לחץ לצפייה בנושאי STEM
                </p>

                <div className="flex items-center justify-between pt-4 border-t" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2 flex-row-reverse">
                  <span className="text-sm text-muted-foreground">פעיל</span>
                  <Switch
                    checked={topic.is_enabled}
                    onCheckedChange={() => handleToggleTopic(topic)}
                  />
                  </div>
                  
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEditTopicDialog(topic)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => { setEditingTopic(topic); setDeleteTopicOpen(true); }}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {(!topics || topics.length === 0) && (
              <div className="col-span-full text-center py-12">
                <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">אין תחומים עדיין</h3>
                <p className="text-muted-foreground mb-4">צור תחום חדש כדי להתחיל</p>
                <Button onClick={() => { resetForm(); setCreateTopicOpen(true); }}>
                  <Plus className="h-4 w-4 ml-2" />
                  צור תחום ראשון
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Task Groups List */}
        {viewMode === 'taskGroups' && (
          <div className="space-y-3">
            {taskGroups?.map((group, index) => (
              <div
                key={group.id}
                className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-all duration-200 hover:shadow-md cursor-pointer hover:border-primary/30"
                onClick={() => openTaskGroup(group)}
              >
                <span className="text-lg font-bold text-muted-foreground w-8">{index + 1}.</span>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-xl flex-shrink-0">
                  {group.icon || '📋'}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold truncate">{group.name}</h3>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" onClick={() => openEditGroupDialog(group)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => { setEditingGroup(group); setDeleteGroupOpen(true); }}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            {(!taskGroups || taskGroups.length === 0) && (
              <div className="text-center py-12">
                <Atom className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">אין נושאי STEM</h3>
                <p className="text-muted-foreground mb-4">הוסף Science, Technology, Engineering או Math</p>
                <Button onClick={() => { resetForm(); setCreateGroupOpen(true); }}>
                  <Plus className="h-4 w-4 ml-2" />
                  הוסף נושא STEM
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Tasks List */}
        {viewMode === 'tasks' && (
          <div className="space-y-3">
            {tasks?.map((task, index) => (
              <div
                key={task.id}
                className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-all duration-200 hover:shadow-md"
              >
                <span className="text-lg font-bold text-muted-foreground w-8">{index + 1}.</span>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-6 w-6 text-primary" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold truncate">{task.title}</h3>
                  {task.description && (
                    <p className="text-sm text-muted-foreground truncate">{task.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => openTask(task)}
                    className="gap-2"
                  >
                    <Settings className="h-4 w-4" />
                    ערוך תכנים
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => openEditTaskDialog(task)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => { setEditingTask(task); setDeleteTaskOpen(true); }}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            {(!tasks || tasks.length === 0) && (
              <div className="text-center py-12">
                <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">אין משימות</h3>
                <p className="text-muted-foreground mb-4">צור משימות לתלמידים</p>
                <Button onClick={() => { resetForm(); setCreateTaskOpen(true); }}>
                  <Plus className="h-4 w-4 ml-2" />
                  צור משימה ראשונה
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Questions/Content List */}
        {viewMode === 'questions' && (
          <div className="space-y-3">
            {questions?.map((question, index) => (
              <div
                key={question.id}
                className={`flex items-center gap-4 rounded-xl border bg-card p-4 transition-all duration-200 ${!question.is_active ? 'opacity-50' : ''}`}
              >
                <span className="text-lg font-bold text-muted-foreground w-8">{index + 1}.</span>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${question.type === 'video' ? 'bg-red-500/10' : 'bg-primary/10'}`}>
                  {question.type === 'video' ? (
                    <Video className="h-6 w-6 text-red-500" />
                  ) : (
                    <HelpCircle className="h-6 w-6 text-primary" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={question.type === 'video' ? 'destructive' : 'default'} className="text-xs">
                      {question.type === 'video' ? 'סרטון' : 'שאלה'}
                    </Badge>
                    {!question.is_active && (
                      <Badge variant="secondary" className="text-xs">לא פעיל</Badge>
                    )}
                  </div>
                  <h3 className="text-base font-medium truncate mt-1">
                    {question.title || (question.type === 'video' ? 'סרטון YouTube' : question.text?.substring(0, 50) + (question.text && question.text.length > 50 ? '...' : ''))}
                  </h3>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleMoveQuestion(question, 'up')}
                    disabled={index === 0 || reorderQuestion.isPending}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleMoveQuestion(question, 'down')}
                    disabled={index === (questions?.length ?? 0) - 1 || reorderQuestion.isPending}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => openEditQuestionDialog(question)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => { setEditingQuestion(question); setDeleteQuestionOpen(true); }}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            {(!questions || questions.length === 0) && (
              <div className="text-center py-12">
                <HelpCircle className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">אין תכנים</h3>
                <p className="text-muted-foreground mb-4">הוסף שאלות או סרטונים למשימה זו</p>
                <Button onClick={() => { resetQuestionForm(); setCreateQuestionOpen(true); }}>
                  <Plus className="h-4 w-4 ml-2" />
                  הוסף פריט ראשון
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Create Topic Dialog */}
        <Dialog open={createTopicOpen} onOpenChange={setCreateTopicOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>יצירת תחום חדש</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם התחום</label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="לדוגמה: חלל, רפואה, אדריכלות"
                  dir="rtl"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">אייקון</label>
                <div className="flex flex-wrap gap-2">
                  {topicIcons.map((item) => (
                    <button
                      key={item.icon}
                      onClick={() => setFormIcon(item.icon)}
                      className={`w-12 h-12 rounded-lg text-2xl flex items-center justify-center transition-all
                        ${formIcon === item.icon ? 'bg-primary text-primary-foreground ring-2 ring-primary' : 'bg-muted hover:bg-muted/80'}`}
                    >
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateTopicOpen(false)}>ביטול</Button>
              <Button onClick={handleCreateTopic} disabled={!formName.trim() || createTopic.isPending}>
                {createTopic.isPending ? 'יוצר...' : 'צור תחום'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Topic Dialog */}
        <Dialog open={editTopicOpen} onOpenChange={setEditTopicOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>עריכת תחום</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם התחום</label>
                <Input value={formName} onChange={(e) => setFormName(e.target.value)} dir="rtl" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">אייקון</label>
                <div className="flex flex-wrap gap-2">
                  {topicIcons.map((item) => (
                    <button
                      key={item.icon}
                      onClick={() => setFormIcon(item.icon)}
                      className={`w-12 h-12 rounded-lg text-2xl flex items-center justify-center transition-all
                        ${formIcon === item.icon ? 'bg-primary text-primary-foreground ring-2 ring-primary' : 'bg-muted hover:bg-muted/80'}`}
                    >
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditTopicOpen(false)}>ביטול</Button>
              <Button onClick={handleEditTopic} disabled={!formName.trim() || updateTopic.isPending}>
                {updateTopic.isPending ? 'שומר...' : 'שמור'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Topic Dialog */}
        <Dialog open={deleteTopicOpen} onOpenChange={setDeleteTopicOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>מחיקת תחום</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground">האם אתה בטוח שברצונך למחוק את "{editingTopic?.name}"?</p>
            <p className="text-destructive text-sm">פעולה זו תמחק את כל הנושאים והמשימות הקשורים.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteTopicOpen(false)}>ביטול</Button>
              <Button variant="destructive" onClick={handleDeleteTopic} disabled={deleteTopic.isPending}>
                {deleteTopic.isPending ? 'מוחק...' : 'מחק'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Group Dialog */}
        <Dialog open={createGroupOpen} onOpenChange={setCreateGroupOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>יצירת נושא STEM</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם הנושא</label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="לדוגמה: Science, Technology"
                  dir="rtl"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">אייקון</label>
                <div className="flex flex-wrap gap-2">
                  {subjectIcons.map((item) => (
                    <button
                      key={item.icon}
                      onClick={() => setFormIcon(item.icon)}
                      className={`w-12 h-12 rounded-lg text-2xl flex items-center justify-center transition-all
                        ${formIcon === item.icon ? 'bg-primary text-primary-foreground ring-2 ring-primary' : 'bg-muted hover:bg-muted/80'}`}
                    >
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateGroupOpen(false)}>ביטול</Button>
              <Button onClick={handleCreateGroup} disabled={!formName.trim() || createTaskGroup.isPending}>
                {createTaskGroup.isPending ? 'יוצר...' : 'צור נושא'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Group Dialog */}
        <Dialog open={editGroupOpen} onOpenChange={setEditGroupOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>עריכת נושא STEM</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם הנושא</label>
                <Input value={formName} onChange={(e) => setFormName(e.target.value)} dir="rtl" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">אייקון</label>
                <div className="flex flex-wrap gap-2">
                  {subjectIcons.map((item) => (
                    <button
                      key={item.icon}
                      onClick={() => setFormIcon(item.icon)}
                      className={`w-12 h-12 rounded-lg text-2xl flex items-center justify-center transition-all
                        ${formIcon === item.icon ? 'bg-primary text-primary-foreground ring-2 ring-primary' : 'bg-muted hover:bg-muted/80'}`}
                    >
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditGroupOpen(false)}>ביטול</Button>
              <Button onClick={handleEditGroup} disabled={!formName.trim() || updateTaskGroup.isPending}>
                {updateTaskGroup.isPending ? 'שומר...' : 'שמור'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Group Dialog */}
        <Dialog open={deleteGroupOpen} onOpenChange={setDeleteGroupOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>מחיקת נושא STEM</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground">האם אתה בטוח שברצונך למחוק את "{editingGroup?.name}"?</p>
            <p className="text-destructive text-sm">פעולה זו תמחק את כל המשימות הקשורות.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteGroupOpen(false)}>ביטול</Button>
              <Button variant="destructive" onClick={handleDeleteGroup} disabled={deleteTaskGroup.isPending}>
                {deleteTaskGroup.isPending ? 'מוחק...' : 'מחק'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Task Dialog */}
        <Dialog open={createTaskOpen} onOpenChange={setCreateTaskOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>יצירת משימה חדשה</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">כותרת המשימה</label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="שם המשימה"
                  dir="rtl"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">תיאור (אופציונלי)</label>
                <Input
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="תיאור קצר של המשימה"
                  dir="rtl"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateTaskOpen(false)}>ביטול</Button>
              <Button onClick={handleCreateTask} disabled={!formName.trim() || createTask.isPending}>
                {createTask.isPending ? 'יוצר...' : 'צור משימה'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Task Dialog */}
        <Dialog open={editTaskOpen} onOpenChange={setEditTaskOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>עריכת משימה</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">כותרת המשימה</label>
                <Input value={formName} onChange={(e) => setFormName(e.target.value)} dir="rtl" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">תיאור</label>
                <Input value={formDescription} onChange={(e) => setFormDescription(e.target.value)} dir="rtl" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditTaskOpen(false)}>ביטול</Button>
              <Button onClick={handleEditTask} disabled={!formName.trim() || updateTask.isPending}>
                {updateTask.isPending ? 'שומר...' : 'שמור'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Task Dialog */}
        <Dialog open={deleteTaskOpen} onOpenChange={setDeleteTaskOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>מחיקת משימה</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground">האם אתה בטוח שברצונך למחוק את "{editingTask?.title}"?</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteTaskOpen(false)}>ביטול</Button>
              <Button variant="destructive" onClick={handleDeleteTask} disabled={deleteTask.isPending}>
                {deleteTask.isPending ? 'מוחק...' : 'מחק'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Question Dialog */}
        <Dialog open={createQuestionOpen} onOpenChange={setCreateQuestionOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>הוספת פריט חדש</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-3">
                <label className="text-sm font-medium">סוג הפריט</label>
                <RadioGroup value={formQuestionType} onValueChange={(val) => setFormQuestionType(val as 'question' | 'video')} className="flex gap-4">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <RadioGroupItem value="question" id="type-question" />
                    <Label htmlFor="type-question" className="flex items-center gap-2 cursor-pointer">
                      <HelpCircle className="h-4 w-4" />
                      שאלה
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <RadioGroupItem value="video" id="type-video" />
                    <Label htmlFor="type-video" className="flex items-center gap-2 cursor-pointer">
                      <Video className="h-4 w-4" />
                      סרטון
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">כותרת (אופציונלי)</label>
                <Input
                  value={formQuestionTitle}
                  onChange={(e) => setFormQuestionTitle(e.target.value)}
                  placeholder="כותרת הפריט"
                  dir="rtl"
                />
              </div>

              {formQuestionType === 'question' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">טקסט השאלה</label>
                  <Input
                    value={formQuestionText}
                    onChange={(e) => setFormQuestionText(e.target.value)}
                    placeholder="הזן את טקסט השאלה"
                    dir="rtl"
                  />
                </div>
              )}

              {formQuestionType === 'video' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">קישור YouTube</label>
                  <Input
                    value={formVideoUrl}
                    onChange={(e) => setFormVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    dir="ltr"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateQuestionOpen(false)}>ביטול</Button>
              <Button 
                onClick={handleCreateQuestion} 
                disabled={
                  createQuestion.isPending || 
                  (formQuestionType === 'question' && !formQuestionText.trim()) ||
                  (formQuestionType === 'video' && !formVideoUrl.trim())
                }
              >
                {createQuestion.isPending ? 'מוסיף...' : 'הוסף פריט'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Question Dialog */}
        <Dialog open={editQuestionOpen} onOpenChange={setEditQuestionOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>עריכת פריט</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-3">
                <label className="text-sm font-medium">סוג הפריט</label>
                <RadioGroup value={formQuestionType} onValueChange={(val) => setFormQuestionType(val as 'question' | 'video')} className="flex gap-4">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <RadioGroupItem value="question" id="edit-type-question" />
                    <Label htmlFor="edit-type-question" className="flex items-center gap-2 cursor-pointer">
                      <HelpCircle className="h-4 w-4" />
                      שאלה
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <RadioGroupItem value="video" id="edit-type-video" />
                    <Label htmlFor="edit-type-video" className="flex items-center gap-2 cursor-pointer">
                      <Video className="h-4 w-4" />
                      סרטון
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">כותרת (אופציונלי)</label>
                <Input
                  value={formQuestionTitle}
                  onChange={(e) => setFormQuestionTitle(e.target.value)}
                  placeholder="כותרת הפריט"
                  dir="rtl"
                />
              </div>

              {formQuestionType === 'question' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">טקסט השאלה</label>
                  <Input
                    value={formQuestionText}
                    onChange={(e) => setFormQuestionText(e.target.value)}
                    placeholder="הזן את טקסט השאלה"
                    dir="rtl"
                  />
                </div>
              )}

              {formQuestionType === 'video' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">קישור YouTube</label>
                  <Input
                    value={formVideoUrl}
                    onChange={(e) => setFormVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    dir="ltr"
                  />
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <Switch
                  checked={formIsActive}
                  onCheckedChange={setFormIsActive}
                />
                <span className="text-sm">פריט פעיל</span>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditQuestionOpen(false)}>ביטול</Button>
              <Button onClick={handleEditQuestion} disabled={updateQuestion.isPending}>
                {updateQuestion.isPending ? 'שומר...' : 'שמור'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Question Dialog */}
        <Dialog open={deleteQuestionOpen} onOpenChange={setDeleteQuestionOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>מחיקת פריט</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground">
              האם אתה בטוח שברצונך למחוק את הפריט "{editingQuestion?.title || (editingQuestion?.type === 'video' ? 'סרטון' : 'שאלה')}"?
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteQuestionOpen(false)}>ביטול</Button>
              <Button variant="destructive" onClick={handleDeleteQuestion} disabled={deleteQuestion.isPending}>
                {deleteQuestion.isPending ? 'מוחק...' : 'מחק'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
