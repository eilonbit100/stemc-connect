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
  Atom,
  Cpu,
  Wrench,
  Calculator,
  Pencil,
  Trash2,
  GripVertical,
  BookOpen,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTopics, useCreateTopic, useUpdateTopic, useDeleteTopic } from '@/hooks/useTopicsManagement';

const defaultIcons = [
  { icon: '🔬', label: 'מדע' },
  { icon: '💻', label: 'טכנולוגיה' },
  { icon: '⚙️', label: 'הנדסה' },
  { icon: '📐', label: 'מתמטיקה' },
  { icon: '🧪', label: 'כימיה' },
  { icon: '🌍', label: 'גאוגרפיה' },
  { icon: '🎨', label: 'אומנות' },
  { icon: '📚', label: 'כללי' },
];

export default function TopicsManagementPage() {
  const navigate = useNavigate();
  const { data: topics, isLoading } = useTopics();
  const createTopic = useCreateTopic();
  const updateTopic = useUpdateTopic();
  const deleteTopic = useDeleteTopic();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<typeof topics extends (infer T)[] | undefined ? T : never | null>(null);
  
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicIcon, setNewTopicIcon] = useState('📚');
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicIcon, setEditTopicIcon] = useState('');

  const handleCreate = async () => {
    if (!newTopicName.trim()) return;
    
    await createTopic.mutateAsync({
      name: newTopicName,
      icon: newTopicIcon,
    });
    
    setCreateDialogOpen(false);
    setNewTopicName('');
    setNewTopicIcon('📚');
  };

  const handleEdit = async () => {
    if (!selectedTopic || !editTopicName.trim()) return;
    
    await updateTopic.mutateAsync({
      id: selectedTopic.id,
      name: editTopicName,
      icon: editTopicIcon,
    });
    
    setEditDialogOpen(false);
    setSelectedTopic(null);
  };

  const handleDelete = async () => {
    if (!selectedTopic) return;
    
    await deleteTopic.mutateAsync(selectedTopic.id);
    
    setDeleteDialogOpen(false);
    setSelectedTopic(null);
  };

  const handleToggleEnabled = async (topic: NonNullable<typeof topics>[0]) => {
    await updateTopic.mutateAsync({
      id: topic.id,
      is_enabled: !topic.is_enabled,
    });
  };

  const openEditDialog = (topic: NonNullable<typeof topics>[0]) => {
    setSelectedTopic(topic);
    setEditTopicName(topic.name);
    setEditTopicIcon(topic.icon);
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (topic: NonNullable<typeof topics>[0]) => {
    setSelectedTopic(topic);
    setDeleteDialogOpen(true);
  };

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
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate('/dashboard')}>
              <ArrowRight className="h-4 w-4 ml-2" />
              חזרה
            </Button>
            <div>
              <h1 className="text-2xl font-bold">ניהול נושאים ומשימות</h1>
              <p className="text-muted-foreground">הוספה ועריכה של נושאי לימוד</p>
            </div>
          </div>
          
          <Button onClick={() => setCreateDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            נושא חדש
          </Button>
        </div>

        {/* Topics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {topics?.map((topic) => (
            <div
              key={topic.id}
              className={`
                relative rounded-2xl border bg-card p-6 
                transition-all duration-300 hover:shadow-lg
                ${!topic.is_enabled ? 'opacity-60' : ''}
              `}
            >
              {/* Status Badge */}
              <div className="absolute top-4 left-4">
                <Badge variant={topic.is_enabled ? 'default' : 'secondary'}>
                  {topic.is_enabled ? 'פעיל' : 'מושבת'}
                </Badge>
              </div>

              {/* Icon */}
              <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center text-3xl mb-4">
                {topic.icon}
              </div>

              {/* Content */}
              <h3 className="text-xl font-bold mb-2">{topic.name}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {topic.coming_soon_text || 'נושא פעיל'}
              </p>

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">פעיל</span>
                  <Switch
                    checked={topic.is_enabled}
                    onCheckedChange={() => handleToggleEnabled(topic)}
                  />
                </div>
                
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(topic)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openDeleteDialog(topic)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {/* Empty State */}
          {(!topics || topics.length === 0) && (
            <div className="col-span-full text-center py-12">
              <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">אין נושאים עדיין</h3>
              <p className="text-muted-foreground mb-4">צור נושא חדש כדי להתחיל</p>
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 ml-2" />
                צור נושא ראשון
              </Button>
            </div>
          )}
        </div>

        {/* Create Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>יצירת נושא חדש</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם הנושא</label>
                <Input
                  value={newTopicName}
                  onChange={(e) => setNewTopicName(e.target.value)}
                  placeholder="לדוגמה: מדעים"
                  dir="rtl"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">אייקון</label>
                <div className="flex flex-wrap gap-2">
                  {defaultIcons.map((item) => (
                    <button
                      key={item.icon}
                      onClick={() => setNewTopicIcon(item.icon)}
                      className={`
                        w-12 h-12 rounded-lg text-2xl
                        flex items-center justify-center
                        transition-all
                        ${newTopicIcon === item.icon 
                          ? 'bg-primary text-primary-foreground ring-2 ring-primary' 
                          : 'bg-muted hover:bg-muted/80'
                        }
                      `}
                    >
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                ביטול
              </Button>
              <Button 
                onClick={handleCreate} 
                disabled={!newTopicName.trim() || createTopic.isPending}
              >
                {createTopic.isPending ? 'יוצר...' : 'צור נושא'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>עריכת נושא</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם הנושא</label>
                <Input
                  value={editTopicName}
                  onChange={(e) => setEditTopicName(e.target.value)}
                  placeholder="לדוגמה: מדעים"
                  dir="rtl"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">אייקון</label>
                <div className="flex flex-wrap gap-2">
                  {defaultIcons.map((item) => (
                    <button
                      key={item.icon}
                      onClick={() => setEditTopicIcon(item.icon)}
                      className={`
                        w-12 h-12 rounded-lg text-2xl
                        flex items-center justify-center
                        transition-all
                        ${editTopicIcon === item.icon 
                          ? 'bg-primary text-primary-foreground ring-2 ring-primary' 
                          : 'bg-muted hover:bg-muted/80'
                        }
                      `}
                    >
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                ביטול
              </Button>
              <Button 
                onClick={handleEdit} 
                disabled={!editTopicName.trim() || updateTopic.isPending}
              >
                {updateTopic.isPending ? 'שומר...' : 'שמור שינויים'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>מחיקת נושא</DialogTitle>
            </DialogHeader>
            
            <div className="py-4">
              <p className="text-muted-foreground">
                האם אתה בטוח שברצונך למחוק את הנושא "{selectedTopic?.name}"?
              </p>
              <p className="text-destructive text-sm mt-2">
                פעולה זו תמחק את כל המשימות והשאלות הקשורות לנושא זה.
              </p>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                ביטול
              </Button>
              <Button 
                variant="destructive"
                onClick={handleDelete} 
                disabled={deleteTopic.isPending}
              >
                {deleteTopic.isPending ? 'מוחק...' : 'מחק נושא'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
