import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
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
  Rocket,
  Stethoscope,
  Building2,
  Shield,
  Atom,
  Cpu,
  Wrench,
  Calculator,
  FileText,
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

type ViewMode = 'topics' | 'taskGroups' | 'tasks';

export default function TopicsManagementPage() {
  const navigate = useNavigate();
  
  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('topics');
  const [selectedTopic, setSelectedTopic] = useState<{ id: string; name: string; icon: string } | null>(null);
  const [selectedTaskGroup, setSelectedTaskGroup] = useState<{ id: string; name: string; icon: string | null } | null>(null);

  // Data hooks
  const { data: topics, isLoading: topicsLoading } = useTopics();
  const { data: taskGroups, isLoading: taskGroupsLoading } = useTaskGroups(selectedTopic?.id);
  const { data: tasks, isLoading: tasksLoading } = useTasks(selectedTaskGroup?.id);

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

  // Form states
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('📚');
  const [formDescription, setFormDescription] = useState('');

  // Navigation functions
  const openTopic = (topic: NonNullable<typeof topics>[0]) => {
    setSelectedTopic({ id: topic.id, name: topic.name, icon: topic.icon });
    setViewMode('taskGroups');
  };

  const openTaskGroup = (group: NonNullable<typeof taskGroups>[0]) => {
    setSelectedTaskGroup({ id: group.id, name: group.name, icon: group.icon });
    setViewMode('tasks');
  };

  const goBack = () => {
    if (viewMode === 'tasks') {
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

  const resetForm = () => {
    setFormName('');
    setFormIcon('📚');
    setFormDescription('');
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

  const isLoading = viewMode === 'topics' ? topicsLoading : 
                   viewMode === 'taskGroups' ? taskGroupsLoading : tasksLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container px-4 py-8">
          <Skeleton className="h-10 w-40 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-48" />)}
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
                  <p className="text-muted-foreground">בחר נושא STEM</p>
                </>
              )}
              {viewMode === 'tasks' && selectedTaskGroup && (
                <>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    <span>{selectedTaskGroup.icon}</span>
                    {selectedTaskGroup.name}
                  </h1>
                  <p className="text-muted-foreground">ניהול משימות לתלמידים</p>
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
        </div>

        {/* Breadcrumb */}
        {viewMode !== 'topics' && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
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
                <span className="text-foreground font-medium">
                  {selectedTaskGroup.icon} {selectedTaskGroup.name}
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

        {/* Task Groups Grid */}
        {viewMode === 'taskGroups' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {taskGroups?.map((group) => (
              <div
                key={group.id}
                className="rounded-2xl border bg-card p-6 transition-all duration-300 hover:shadow-lg cursor-pointer hover:border-primary/30"
                onClick={() => openTaskGroup(group)}
              >
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-2xl mb-4">
                  {group.icon || '📋'}
                </div>

                <h3 className="text-lg font-bold mb-2">{group.name}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  לחץ לניהול משימות
                </p>

                <div className="flex justify-end gap-1 pt-4 border-t" onClick={(e) => e.stopPropagation()}>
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
              <div className="col-span-full text-center py-12">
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

        {/* Tasks Grid */}
        {viewMode === 'tasks' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tasks?.map((task) => (
              <div
                key={task.id}
                className="rounded-2xl border bg-card p-6 transition-all duration-300 hover:shadow-lg"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex gap-1">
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

                <h3 className="text-lg font-bold mb-2">{task.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {task.description || 'אין תיאור'}
                </p>
              </div>
            ))}

            {(!tasks || tasks.length === 0) && (
              <div className="col-span-full text-center py-12">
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
      </div>
    </div>
  );
}
