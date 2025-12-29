import { useState } from 'react';
import {
  useClassesWithDetails,
  useCreateClass,
  useUpdateClass,
  useStudentsByClass,
  useAssignStudentToClass,
} from '@/hooks/useAdminData';
import { useToggleUserActive } from '@/hooks/useUsers';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Plus,
  ChevronDown,
  ChevronUp,
  Users,
  GraduationCap,
  School,
} from 'lucide-react';

export function ClassesTab() {
  const { data: classes, isLoading } = useClassesWithDetails();
  const createClass = useCreateClass();
  const updateClass = useUpdateClass();
  
  const [newClassName, setNewClassName] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [expandedClass, setExpandedClass] = useState<string | null>(null);

  const handleCreateClass = () => {
    if (!newClassName.trim()) return;
    createClass.mutate(
      { name: newClassName.trim() },
      {
        onSuccess: () => {
          setNewClassName('');
          setIsCreateDialogOpen(false);
        },
      }
    );
  };

  const toggleExpand = (classId: string) => {
    setExpandedClass(expandedClass === classId ? null : classId);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 ml-4">
          <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <School className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{classes?.length || 0}</p>
              <p className="text-sm text-muted-foreground">כיתות</p>
            </div>
          </div>
          <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {classes?.reduce((acc, c) => acc + c.students_count, 0) || 0}
              </p>
              <p className="text-sm text-muted-foreground">תלמידים</p>
            </div>
          </div>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 ml-2" />
              כיתה חדשה
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>יצירת כיתה חדשה</DialogTitle>
              <DialogDescription>הזן את שם הכיתה</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Input
                placeholder="שם הכיתה (לדוגמה: ז׳1)"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateClass()}
              />
              <Button
                onClick={handleCreateClass}
                className="w-full"
                disabled={!newClassName.trim() || createClass.isPending}
              >
                {createClass.isPending ? 'יוצר...' : 'צור כיתה'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Classes List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">טוען...</div>
        ) : classes?.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            אין כיתות במערכת
          </div>
        ) : (
          classes?.map((cls) => (
            <Collapsible
              key={cls.id}
              open={expandedClass === cls.id}
              onOpenChange={() => toggleExpand(cls.id)}
            >
              <div className="border rounded-lg bg-card overflow-hidden">
                <CollapsibleTrigger asChild>
                  <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                        <GraduationCap className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">{cls.name}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>{cls.students_count} תלמידים</span>
                          <span>•</span>
                          <span>
                            {cls.teachers.length === 0
                              ? 'ללא מורה'
                              : cls.teachers.map((t) => t.full_name).join(', ')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={cls.is_active ? 'default' : 'secondary'}>
                        {cls.is_active ? 'פעילה' : 'מושבתת'}
                      </Badge>
                      {expandedClass === cls.id ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="border-t p-4">
                    <ClassStudentsTable classId={cls.id} allClasses={classes} />
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          ))
        )}
      </div>
    </div>
  );
}

function ClassStudentsTable({
  classId,
  allClasses,
}: {
  classId: string;
  allClasses: { id: string; name: string }[];
}) {
  const { data: students, isLoading } = useStudentsByClass(classId);
  const assignStudent = useAssignStudentToClass();
  const toggleActive = useToggleUserActive();

  const handleClassChange = (studentId: string, newClassId: string) => {
    assignStudent.mutate({
      studentId,
      classId: newClassId === 'none' ? null : newClassId,
    });
  };

  if (isLoading) {
    return <div className="text-center py-4 text-muted-foreground">טוען תלמידים...</div>;
  }

  if (!students || students.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        אין תלמידים בכיתה זו
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-right">שם</TableHead>
          <TableHead className="text-right">כיתה</TableHead>
          <TableHead className="text-right">סטטוס</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {students.map((student) => (
          <TableRow
            key={student.user_id}
            className={!student.is_active ? 'opacity-50' : ''}
          >
            <TableCell className="font-medium">
              {student.full_name || 'ללא שם'}
            </TableCell>
            <TableCell>
              <Select
                value={student.class_id || 'none'}
                onValueChange={(val) => handleClassChange(student.user_id, val)}
              >
                <SelectTrigger className="w-32 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ללא כיתה</SelectItem>
                  {allClasses.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TableCell>
            <TableCell>
              <Badge
                variant={student.is_active ? 'default' : 'secondary'}
                className="cursor-pointer"
                onClick={() =>
                  toggleActive.mutate({
                    userId: student.user_id,
                    isActive: !student.is_active,
                  })
                }
              >
                {student.is_active ? 'פעיל' : 'מושבת'}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
