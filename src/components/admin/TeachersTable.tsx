import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Edit, Trash2, Shield } from 'lucide-react';
import { TeacherPermissionsDialog } from './TeacherPermissionsDialog';
import { useTeacherPermissions } from '@/hooks/useTeacherPermissions';

interface ClassInfo {
  id: string;
  name: string;
}

interface Teacher {
  user_id: string;
  full_name: string | null;
  email?: string;
  is_active: boolean;
  role?: 'teacher' | 'admin';
  assigned_classes: ClassInfo[];
}

interface TeachersTableProps {
  teachers: Teacher[];
  allClasses: ClassInfo[];
  onToggleActive?: (userId: string, isActive: boolean) => void;
  onToggleClass?: (teacherId: string, classId: string, assigned: boolean) => void;
  onEdit?: (teacher: Teacher) => void;
  onDelete?: (userId: string) => void;
  isLoading?: boolean;
}

export function TeachersTable({
  teachers,
  allClasses,
  onToggleActive,
  onToggleClass,
  onEdit,
  onDelete,
  isLoading = false,
}: TeachersTableProps) {
  const [permissionsDialogOpen, setPermissionsDialogOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const { data: permissions } = useTeacherPermissions();

  const getTeacherPermissionBadge = (teacherId: string) => {
    const perm = permissions?.find(p => p.teacher_id === teacherId);
    if (perm?.can_manage_questions) {
      return <Badge variant="outline" className="text-xs">ניהול שאלות</Badge>;
    }
    return null;
  };

  const handleOpenPermissions = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setPermissionsDialogOpen(true);
  };
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (teachers.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        אין מורים להצגה
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="text-right font-semibold">שם מלא</TableHead>
            <TableHead className="text-right font-semibold">אימייל</TableHead>
            <TableHead className="text-right font-semibold">תפקיד</TableHead>
            <TableHead className="text-right font-semibold">הרשאות</TableHead>
            <TableHead className="text-right font-semibold">כיתות</TableHead>
            <TableHead className="text-right font-semibold">סטטוס</TableHead>
            <TableHead className="text-right font-semibold">פעולות</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {teachers.map((teacher) => (
            <TableRow key={teacher.user_id} className="hover:bg-muted/30">
              <TableCell className="font-medium">
                {teacher.full_name || 'ללא שם'}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {teacher.email || '-'}
              </TableCell>
              <TableCell>
                <Badge variant={teacher.role === 'admin' ? 'default' : 'secondary'}>
                  {teacher.role === 'admin' ? 'מנהל' : 'מורה'}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {teacher.role !== 'admin' && (
                    <>
                      {getTeacherPermissionBadge(teacher.user_id)}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        onClick={() => handleOpenPermissions(teacher)}
                      >
                        <Shield className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                  {teacher.role === 'admin' && (
                    <Badge variant="outline" className="text-xs">כל ההרשאות</Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-2">
                  {allClasses.map((cls) => {
                    const isAssigned = teacher.assigned_classes.some((ac) => ac.id === cls.id);
                    return (
                      <div key={cls.id} className="flex items-center gap-1">
                        <Checkbox
                          id={`${teacher.user_id}-${cls.id}`}
                          checked={isAssigned}
                          onCheckedChange={(checked) => 
                            onToggleClass?.(teacher.user_id, cls.id, !!checked)
                          }
                          className="data-[state=checked]:bg-primary"
                        />
                        <label
                          htmlFor={`${teacher.user_id}-${cls.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {cls.name}
                        </label>
                      </div>
                    );
                  })}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={teacher.is_active}
                    onCheckedChange={(checked) => onToggleActive?.(teacher.user_id, checked)}
                    className="data-[state=checked]:bg-success"
                  />
                  <span className={`text-sm ${teacher.is_active ? 'text-success' : 'text-muted-foreground'}`}>
                    {teacher.is_active ? 'פעיל' : 'מושבת'}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  {onEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onEdit(teacher)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => onDelete(teacher.user_id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {selectedTeacher && (
        <TeacherPermissionsDialog
          open={permissionsDialogOpen}
          onOpenChange={setPermissionsDialogOpen}
          teacherId={selectedTeacher.user_id}
          teacherName={selectedTeacher.full_name || 'מורה'}
        />
      )}
    </div>
  );
}
