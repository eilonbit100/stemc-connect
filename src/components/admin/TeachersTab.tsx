import { useState } from 'react';
import { useTeachers, useAssignTeacherToClass } from '@/hooks/useAdminData';
import { useClasses } from '@/hooks/useTeacherSubmissions';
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
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Search, UserCheck, UserX, Settings } from 'lucide-react';

export function TeachersTab() {
  const { data: teachers, isLoading } = useTeachers();
  const { data: allClasses } = useClasses();
  const assignTeacher = useAssignTeacherToClass();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<string | null>(null);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);

  const filteredTeachers = teachers?.filter(
    (teacher) =>
      !searchQuery ||
      teacher.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleToggleClass = (teacherId: string, classId: string, isAssigned: boolean) => {
    assignTeacher.mutate({
      teacherId,
      classId,
      action: isAssigned ? 'remove' : 'add',
    });
  };

  const selectedTeacherData = teachers?.find((t) => t.user_id === selectedTeacher);

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="חיפוש מורה..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pr-10"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <UserCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">
              {teachers?.filter((t) => t.is_active).length || 0}
            </p>
            <p className="text-sm text-muted-foreground">מורים פעילים</p>
          </div>
        </div>
        <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            <UserX className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-2xl font-bold">
              {teachers?.filter((t) => !t.is_active).length || 0}
            </p>
            <p className="text-sm text-muted-foreground">מורים מושבתים</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">שם</TableHead>
              <TableHead className="text-right">כיתות משויכות</TableHead>
              <TableHead className="text-right">סטטוס</TableHead>
              <TableHead className="text-right w-24">פעולות</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  טוען...
                </TableCell>
              </TableRow>
            ) : filteredTeachers?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  לא נמצאו מורים
                </TableCell>
              </TableRow>
            ) : (
              filteredTeachers?.map((teacher) => (
                <TableRow
                  key={teacher.user_id}
                  className={!teacher.is_active ? 'opacity-50' : ''}
                >
                  <TableCell className="font-medium">
                    {teacher.full_name || 'ללא שם'}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {teacher.assigned_classes.length === 0 ? (
                        <span className="text-muted-foreground text-sm">לא משויך</span>
                      ) : (
                        teacher.assigned_classes.map((cls) => (
                          <Badge key={cls.id} variant="secondary">
                            {cls.name}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={teacher.is_active ? 'default' : 'secondary'}>
                      {teacher.is_active ? 'פעיל' : 'מושבת'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedTeacher(teacher.user_id);
                        setIsAssignDialogOpen(true);
                      }}
                    >
                      <Settings className="h-4 w-4 ml-1" />
                      שיוך
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Assign Classes Dialog */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>שיוך כיתות למורה</DialogTitle>
            <DialogDescription>
              {selectedTeacherData?.full_name || 'מורה'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {allClasses?.map((cls) => {
              const isAssigned = selectedTeacherData?.assigned_classes.some(
                (ac) => ac.id === cls.id
              );
              return (
                <div
                  key={cls.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <span>{cls.name}</span>
                  <Checkbox
                    checked={isAssigned}
                    onCheckedChange={() => {
                      if (selectedTeacher) {
                        handleToggleClass(selectedTeacher, cls.id, !!isAssigned);
                      }
                    }}
                    disabled={assignTeacher.isPending}
                  />
                </div>
              );
            })}
            {(!allClasses || allClasses.length === 0) && (
              <p className="text-center text-muted-foreground">אין כיתות במערכת</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
