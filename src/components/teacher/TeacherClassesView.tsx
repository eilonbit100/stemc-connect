import { useState } from 'react';
import { useTeacherClasses, useTeacherStudents } from '@/hooks/useAdminData';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  ChevronDown,
  ChevronUp,
  Users,
  GraduationCap,
  School,
} from 'lucide-react';

export function TeacherClassesView() {
  const { data: classes, isLoading } = useTeacherClasses();
  const [expandedClass, setExpandedClass] = useState<string | null>(null);

  const toggleExpand = (classId: string) => {
    setExpandedClass(expandedClass === classId ? null : classId);
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">טוען...</div>;
  }

  if (!classes || classes.length === 0) {
    return (
      <div className="text-center py-12 space-y-4">
        <School className="h-16 w-16 mx-auto text-muted-foreground" />
        <div>
          <h3 className="text-lg font-semibold">לא משויך לכיתות</h3>
          <p className="text-muted-foreground">
            פנה למנהל המערכת לשיוך לכיתות
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <School className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">{classes.length}</p>
            <p className="text-sm text-muted-foreground">כיתות</p>
          </div>
        </div>
        <div className="bg-card border rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
            <Users className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold">
              {classes.reduce((acc, c) => acc + (c.students_count || 0), 0)}
            </p>
            <p className="text-sm text-muted-foreground">תלמידים</p>
          </div>
        </div>
      </div>

      {/* Classes List */}
      <div className="space-y-4">
        {classes.map((cls) => (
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
                      <p className="text-sm text-muted-foreground">
                        {cls.students_count} תלמידים
                      </p>
                    </div>
                  </div>
                  {expandedClass === cls.id ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <div className="border-t p-4">
                  <TeacherStudentsTable classId={cls.id} />
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>
        ))}
      </div>
    </div>
  );
}

function TeacherStudentsTable({ classId }: { classId: string }) {
  const { data: students, isLoading } = useTeacherStudents(classId);

  if (isLoading) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        טוען תלמידים...
      </div>
    );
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
              <Badge variant={student.is_active ? 'default' : 'secondary'}>
                {student.is_active ? 'פעיל' : 'מושבת'}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
