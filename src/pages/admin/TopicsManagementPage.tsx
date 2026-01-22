import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  Video,
  HelpCircle,
  Eye,
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import DOMPurify from 'dompurify';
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
  useQuestionsByTaskGroup,
  useCreateQuestion,
  useUpdateQuestion,
  useDeleteQuestion,
  useReorderQuestion,
  Question,
} from '@/hooks/useTopicsManagement';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { useAuth } from '@/hooks/useAuth';
import { useMyTopicPermissions } from '@/hooks/useTeacherTopicPermissions';

const topicIcons = [
  { icon: '🚀', label: 'חלל' },
  { icon: '🏥', label: 'רפואה' },
  { icon: '🏛️', label: 'אדריכלות' },
  { icon: '🔒', label: 'סייבר' },
  { icon: '🔬', label: 'מדע' },
  { icon: '🌍', label: 'סביבה' },
  { icon: '🎨', label: 'אומנות' },
  { icon: '📚', label: 'כללי' },
  { icon: '💻', label: 'טכנולוגיה' },
  { icon: '🧬', label: 'ביולוגיה' },
  { icon: '⚗️', label: 'כימיה' },
  { icon: '📐', label: 'מתמטיקה' },
  { icon: '🎭', label: 'תיאטרון' },
  { icon: '🎵', label: 'מוזיקה' },
  { icon: '📷', label: 'צילום' },
  { icon: '🏆', label: 'ספורט' },
  { icon: '🌱', label: 'חקלאות' },
  { icon: '⚡', label: 'אנרגיה' },
  { icon: '🤖', label: 'רובוטיקה' },
  { icon: '🧠', label: 'פסיכולוגיה' },
  { icon: '📊', label: 'כלכלה' },
  { icon: '⚖️', label: 'משפטים' },
  { icon: '✈️', label: 'תעופה' },
  { icon: '🚗', label: 'רכב' },
  { icon: '🎮', label: 'גיימינג' },
  { icon: '🔧', label: 'הנדסה' },
  { icon: '🌊', label: 'ים' },
  { icon: '🏔️', label: 'טבע' },
  { icon: '🐾', label: 'בעלי חיים' },
  { icon: '🍽️', label: 'קולינריה' },
];

const subjectIcons = [
  { icon: '🔬', label: 'Science' },
  { icon: '💻', label: 'Technology' },
  { icon: '⚙️', label: 'Engineering' },
  { icon: '📐', label: 'Math' },
];

type ViewMode = 'topics' | 'taskGroups' | 'questions';

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export default function TopicsManagementPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  
  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('topics');
  const [selectedTopic, setSelectedTopic] = useState<{ id: string; name: string; icon: string } | null>(null);
  const [selectedTaskGroup, setSelectedTaskGroup] = useState<{ id: string; name: string; icon: string | null } | null>(null);

  // Data hooks
  const { data: topics, isLoading: topicsLoading } = useTopics();
  const { data: myPermissions, isLoading: permissionsLoading } = useMyTopicPermissions();
  const { data: taskGroups, isLoading: taskGroupsLoading } = useTaskGroups(selectedTopic?.id);
  const { data: questions, isLoading: questionsLoading } = useQuestionsByTaskGroup(selectedTaskGroup?.id);

  // Filter topics for teachers - show only topics they have permission for
  const filteredTopics = useMemo(() => {
    if (isAdmin) return topics;
    if (!topics || !myPermissions) return [];
    const allowedTopicIds = new Set(myPermissions.map(p => p.topic_id));
    return topics.filter(t => allowedTopicIds.has(t.id));
  }, [topics, myPermissions, isAdmin]);

  // Mutation hooks
  const createTopic = useCreateTopic();
  const updateTopic = useUpdateTopic();
  const deleteTopic = useDeleteTopic();
  const createTaskGroup = useCreateTaskGroup();
  const updateTaskGroup = useUpdateTaskGroup();
  const deleteTaskGroup = useDeleteTaskGroup();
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

  const [createQuestionOpen, setCreateQuestionOpen] = useState(false);
  const [editQuestionOpen, setEditQuestionOpen] = useState(false);
  const [deleteQuestionOpen, setDeleteQuestionOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Form states
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('📚');
  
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
    setViewMode('questions');
  };

  const goBack = () => {
    if (viewMode === 'questions') {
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

  // Question handlers
  const handleCreateQuestion = async () => {
    if (!selectedTaskGroup) return;
    if (!formQuestionTitle.trim()) return;
    
    if (formQuestionType === 'question' && !formQuestionText.trim()) return;
    if (formQuestionType === 'video' && !formVideoUrl.trim()) return;

    await createQuestion.mutateAsync({
      task_group_id: selectedTaskGroup.id,
      type: formQuestionType,
      title: formQuestionTitle,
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

  const openEditQuestionDialog = (question: Question) => {
    setEditingQuestion(question);
    setFormQuestionType(question.type);
    setFormQuestionTitle(question.title || '');
    setFormQuestionText(question.text || '');
    setFormVideoUrl(question.video_url || '');
    setFormIsActive(question.is_active);
    setEditQuestionOpen(true);
  };

  const isLoading = viewMode === 'topics' ? (topicsLoading || (!isAdmin && permissionsLoading)) : 
                   viewMode === 'taskGroups' ? taskGroupsLoading : questionsLoading;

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
      {/* Sticky Header */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b">
        <div className="container px-3 sm:px-4 py-2 sm:py-3">
          {/* Main header row - always visible */}
          <div className="flex items-center justify-between gap-2">
            {/* Left side: Back + Title */}
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {viewMode === 'topics' ? (
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => navigate('/dashboard')}>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={goBack}>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              )}
              <div className="min-w-0">
                {viewMode === 'topics' && (
                  <h1 className="text-lg sm:text-xl font-bold truncate">משימות</h1>
                )}
                {viewMode === 'taskGroups' && selectedTopic && (
                  <h1 className="text-lg sm:text-xl font-bold flex items-center gap-1.5 truncate">
                    <span className="shrink-0">{selectedTopic.icon}</span>
                    <span className="truncate">{selectedTopic.name}</span>
                  </h1>
                )}
                {viewMode === 'questions' && selectedTaskGroup && (
                  <h1 className="text-lg sm:text-xl font-bold flex items-center gap-1.5 truncate">
                    <span className="shrink-0">{selectedTaskGroup.icon}</span>
                    <span className="truncate max-w-[140px] sm:max-w-none">{selectedTaskGroup.name}</span>
                  </h1>
                )}
              </div>
            </div>
          
            {/* Right side: Action buttons - always visible */}
            <div className="flex items-center gap-1.5 shrink-0">
              {viewMode === 'topics' && isAdmin && (
                <Button onClick={() => { resetForm(); setCreateTopicOpen(true); }} size="sm" className="gap-1.5 h-8">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">תחום חדש</span>
                </Button>
              )}
              {viewMode === 'taskGroups' && (
                <Button onClick={() => { resetForm(); setCreateGroupOpen(true); }} size="sm" className="gap-1.5 h-8">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">נושא STEM</span>
                </Button>
              )}
              {viewMode === 'questions' && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)} className="gap-1.5 h-8">
                    <Eye className="h-4 w-4" />
                    <span className="hidden sm:inline">תצוגה</span>
                  </Button>
                  <Button size="sm" onClick={() => { resetQuestionForm(); setCreateQuestionOpen(true); }} className="gap-1.5 h-8">
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">הוסף</span>
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Breadcrumb - hidden on mobile, shown on sm+ */}
          {viewMode !== 'topics' && (
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground mt-2">
              <button onClick={() => { setViewMode('topics'); setSelectedTopic(null); setSelectedTaskGroup(null); }} className="hover:text-foreground">
                משימות
              </button>
              {selectedTopic && (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  <button 
                    onClick={() => { setViewMode('taskGroups'); setSelectedTaskGroup(null); }} 
                    className={viewMode === 'taskGroups' ? 'text-foreground font-medium' : 'hover:text-foreground'}
                  >
                    {selectedTopic.icon} {selectedTopic.name}
                  </button>
                </>
              )}
              {selectedTaskGroup && (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  <span className="text-foreground font-medium truncate max-w-[200px]">
                    {selectedTaskGroup.icon} {selectedTaskGroup.name}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="container px-3 sm:px-4 py-4 sm:py-6">

        {/* Topics Grid */}
        {viewMode === 'topics' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredTopics?.map((topic) => (
              <div
                key={topic.id}
                className="relative rounded-2xl border bg-card p-6 transition-all duration-300 hover:shadow-lg cursor-pointer"
                onClick={() => openTopic(topic)}
              >
                <div className={`${!topic.is_enabled ? 'opacity-60' : ''}`}>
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
                </div>

                {/* Only show admin controls for admins */}
                {isAdmin && (
                  <div className="flex items-center justify-between pt-4 border-t" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2 flex-row-reverse">
                    <span className="text-sm text-muted-foreground">
                      {topic.is_enabled ? 'פעיל' : 'לא פעיל'}
                    </span>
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
                )}
              </div>
            ))}

            {(!filteredTopics || filteredTopics.length === 0) && (
              <div className="col-span-full text-center py-12">
                <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">{isAdmin ? 'אין תחומים עדיין' : 'אין לך הרשאות לנושאים'}</h3>
                <p className="text-muted-foreground mb-4">
                  {isAdmin ? 'צור תחום חדש כדי להתחיל' : 'פנה למנהל המערכת לקבלת הרשאות'}
                </p>
                {isAdmin && (
                  <Button onClick={() => { resetForm(); setCreateTopicOpen(true); }}>
                    <Plus className="h-4 w-4 ml-2" />
                    צור תחום ראשון
                  </Button>
                )}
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
                className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-xl border bg-card p-3 sm:p-4 transition-all duration-200 hover:shadow-md cursor-pointer hover:border-primary/30"
                onClick={() => openTaskGroup(group)}
              >
                {/* Main content row */}
                <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                  <span className="text-base sm:text-lg font-bold text-muted-foreground w-6 sm:w-8 shrink-0">{index + 1}.</span>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-primary/10 flex items-center justify-center text-lg sm:text-xl flex-shrink-0">
                    {group.icon || '📋'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm sm:text-lg font-bold truncate">{group.name}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground">לחץ לניהול משימות וסרטונים</p>
                  </div>
                </div>

                {/* Action buttons - separate row on mobile */}
                <div className="flex items-center gap-1 justify-end sm:justify-start border-t sm:border-t-0 pt-2 sm:pt-0 mt-1 sm:mt-0" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditGroupDialog(group)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => { setEditingGroup(group); setDeleteGroupOpen(true); }}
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

        {/* Questions/Content List */}
        {viewMode === 'questions' && (
          <div className="space-y-2 sm:space-y-3">
            <AnimatePresence mode="popLayout">
              {questions?.map((question, index) => (
                <motion.div
                  key={question.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{
                    layout: { type: "spring", stiffness: 350, damping: 30 },
                    opacity: { duration: 0.2 },
                    scale: { duration: 0.2 }
                  }}
                  className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-xl border bg-card p-3 sm:p-4 ${!question.is_active ? 'opacity-50' : ''}`}
                >
                  {/* Main content row */}
                  <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                    <motion.span 
                      layout="position"
                      className="text-base sm:text-lg font-bold text-muted-foreground w-6 sm:w-8 shrink-0"
                    >
                      {index + 1}.
                    </motion.span>
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 bg-primary/10">
                      {question.type === 'video' ? (
                        <Video className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                      ) : (
                        <HelpCircle className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <Badge variant={question.type === 'video' ? 'secondary' : 'default'} className="text-xs">
                          {question.type === 'video' ? 'סרטון' : 'משימה'}
                        </Badge>
                        {!question.is_active && (
                          <Badge variant="secondary" className="text-xs">לא פעיל</Badge>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-medium truncate mt-1">
                        {question.title || (question.type === 'video' ? 'סרטון YouTube' : question.text?.substring(0, 50) + (question.text && question.text.length > 50 ? '...' : ''))}
                      </h3>
                    </div>
                  </div>

                  {/* Action buttons - separate row on mobile */}
                  <div className="flex items-center gap-1 justify-end sm:justify-start border-t sm:border-t-0 pt-2 sm:pt-0 mt-1 sm:mt-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleMoveQuestion(question, 'up')}
                      disabled={index === 0 || reorderQuestion.isPending}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleMoveQuestion(question, 'down')}
                      disabled={index === (questions?.length ?? 0) - 1 || reorderQuestion.isPending}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditQuestionDialog(question)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => { setEditingQuestion(question); setDeleteQuestionOpen(true); }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {(!questions || questions.length === 0) && (
              <div className="text-center py-12">
                <HelpCircle className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">אין תכנים</h3>
                <p className="text-muted-foreground mb-4">הוסף משימות או סרטונים לנושא זה</p>
                <Button onClick={() => { resetQuestionForm(); setCreateQuestionOpen(true); }}>
                  <Plus className="h-4 w-4 ml-2" />
                  הוסף משימה ראשונה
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
            <p className="text-destructive text-sm">פעולה זו תמחק את כל הנושאים והתכנים הקשורים.</p>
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
            <p className="text-destructive text-sm">פעולה זו תמחק את כל השאלות והסרטונים הקשורים.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteGroupOpen(false)}>ביטול</Button>
              <Button variant="destructive" onClick={handleDeleteGroup} disabled={deleteTaskGroup.isPending}>
                {deleteTaskGroup.isPending ? 'מוחק...' : 'מחק'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Question Dialog */}
        <Dialog open={createQuestionOpen} onOpenChange={setCreateQuestionOpen}>
          <DialogContent className="w-[95vw] max-w-2xl max-h-[95vh] sm:max-h-[90vh] p-4 sm:p-6 flex flex-col">
            <DialogHeader>
              <DialogTitle>הוספת משימה חדשה</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4 overflow-y-auto flex-1">
              <div className="space-y-3">
                <label className="text-sm font-medium">סוג המשימה</label>
                <RadioGroup value={formQuestionType} onValueChange={(val) => setFormQuestionType(val as 'question' | 'video')} className="flex gap-4">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <RadioGroupItem value="question" id="type-question" />
                    <Label htmlFor="type-question" className="flex items-center gap-2 cursor-pointer">
                      <HelpCircle className="h-4 w-4" />
                      משימה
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
                <label className="text-sm font-medium">כותרת המשימה <span className="text-destructive">*</span></label>
                <Input
                  value={formQuestionTitle}
                  onChange={(e) => setFormQuestionTitle(e.target.value)}
                  placeholder="הזן כותרת למשימה"
                  dir="rtl"
                />
              </div>

              {formQuestionType === 'question' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">תוכן המשימה (שאלות) <span className="text-destructive">*</span></label>
                  <RichTextEditor
                    content={formQuestionText}
                    onChange={setFormQuestionText}
                    placeholder="הזן את השאלות של המשימה - ניתן להזין מספור, טבלאות ועיצוב טקסט"
                  />
                </div>
              )}

              {formQuestionType === 'video' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">קישור YouTube <span className="text-destructive">*</span></label>
                  <Input
                    value={formVideoUrl}
                    onChange={(e) => setFormVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    dir="ltr"
                  />
                </div>
              )}
            </div>
            <DialogFooter className="flex-shrink-0">
              <Button variant="outline" onClick={() => setCreateQuestionOpen(false)}>ביטול</Button>
              <Button 
                onClick={handleCreateQuestion} 
                disabled={
                  createQuestion.isPending || 
                  !formQuestionTitle.trim() ||
                  (formQuestionType === 'question' && !formQuestionText.trim()) ||
                  (formQuestionType === 'video' && !formVideoUrl.trim())
                }
              >
                {createQuestion.isPending ? 'מוסיף...' : 'הוסף משימה'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Question Dialog */}
        <Dialog open={editQuestionOpen} onOpenChange={setEditQuestionOpen}>
          <DialogContent className="w-[95vw] max-w-2xl max-h-[95vh] sm:max-h-[90vh] p-4 sm:p-6 flex flex-col">
            <DialogHeader>
              <DialogTitle>עריכת משימה</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4 overflow-y-auto flex-1">
              <div className="space-y-3">
                <label className="text-sm font-medium">סוג המשימה</label>
                <RadioGroup value={formQuestionType} onValueChange={(val) => setFormQuestionType(val as 'question' | 'video')} className="flex gap-4">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <RadioGroupItem value="question" id="edit-type-question" />
                    <Label htmlFor="edit-type-question" className="flex items-center gap-2 cursor-pointer">
                      <HelpCircle className="h-4 w-4" />
                      משימה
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
                <label className="text-sm font-medium">כותרת המשימה <span className="text-destructive">*</span></label>
                <Input
                  value={formQuestionTitle}
                  onChange={(e) => setFormQuestionTitle(e.target.value)}
                  placeholder="הזן כותרת למשימה"
                  dir="rtl"
                />
              </div>

              {formQuestionType === 'question' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">תוכן המשימה (שאלות) <span className="text-destructive">*</span></label>
                  <RichTextEditor
                    content={formQuestionText}
                    onChange={setFormQuestionText}
                    placeholder="הזן את השאלות של המשימה - ניתן להזין מספור, טבלאות ועיצוב טקסט"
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
            <DialogFooter className="flex-shrink-0">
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

        {/* Student Preview Dialog */}
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="w-[95vw] max-w-3xl h-[85vh] sm:h-[80vh] flex flex-col p-3 sm:p-6">
            <DialogHeader className="flex-shrink-0 pb-2">
              <DialogTitle className="flex items-center gap-2 text-sm sm:text-lg">
                <Eye className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
                <span className="hidden sm:inline">תצוגה מקדימה - כך התלמיד יראה</span>
                <span className="sm:hidden">תצוגה מקדימה</span>
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 min-h-0 overflow-y-auto -mx-3 px-3 sm:-mx-6 sm:px-6">
              <div className="space-y-3 sm:space-y-6 py-2 sm:py-4" dir="rtl">
                {(() => {
                  const activeQuestions = questions?.filter(q => q.is_active) || [];
                  let questionCounter = 0;
                  
                  return activeQuestions.map((question) => {
                    const isVideo = question.type === 'video';
                    if (!isVideo) questionCounter++;
                    
                    const youtubeId = isVideo && question.video_url 
                      ? extractYouTubeId(question.video_url) 
                      : null;
                    
                    return (
                      <div key={question.id} className="rounded-xl border bg-card p-3 sm:p-6">
                        <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-4">
                          {isVideo ? (
                            <div className="h-7 w-7 sm:h-10 sm:w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <Video className="h-3.5 w-3.5 sm:h-5 sm:w-5 text-primary" />
                            </div>
                          ) : (
                            <div className="h-7 w-7 sm:h-10 sm:w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <span className="text-sm sm:text-lg font-bold text-primary">{questionCounter}</span>
                            </div>
                          )}
                          <h3 className="text-sm sm:text-lg font-bold truncate">
                            {question.title || (isVideo ? 'סרטון' : `משימה ${questionCounter}`)}
                          </h3>
                        </div>
                        
                        {/* YouTube Player */}
                        {isVideo && youtubeId && (
                          <div className="aspect-video rounded-lg overflow-hidden bg-muted mb-2 sm:mb-4">
                            <iframe
                              src={`https://www.youtube.com/embed/${youtubeId}`}
                              title={question.title || 'סרטון'}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="w-full h-full"
                            />
                          </div>
                        )}
                        
                        {/* Question Text */}
                        {question.text && (
                          <div 
                            className="prose prose-sm dark:prose-invert max-w-none text-sm sm:text-base [&_p]:my-1 sm:[&_p]:my-2 [&_ul]:my-1 sm:[&_ul]:my-2 [&_ol]:my-1 sm:[&_ol]:my-2"
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(question.text) }}
                          />
                        )}
                        
                        {/* Sample Answer Box (questions only) */}
                        {!isVideo && (
                          <div className="mt-2 sm:mt-4 p-2 sm:p-4 rounded-lg bg-muted/50 border border-dashed">
                            <p className="text-xs sm:text-sm text-muted-foreground text-center">
                              [כאן תופיע תיבת התשובה של התלמיד]
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
                
                {(!questions || questions.filter(q => q.is_active).length === 0) && (
                  <div className="text-center py-6 sm:py-8 text-muted-foreground text-sm sm:text-base">
                    אין משימות פעילות להצגה
                  </div>
                )}
              </div>
            </div>
            <DialogFooter className="flex-shrink-0 pt-2 border-t mt-2">
              <Button onClick={() => setPreviewOpen(false)} className="w-full sm:w-auto">סגור</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}