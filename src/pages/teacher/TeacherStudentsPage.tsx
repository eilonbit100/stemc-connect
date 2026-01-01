import { useState } from 'react';
import { useTeacherClasses, useTeacherStudents } from '@/hooks/useAdminData';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, Users, School, GraduationCap, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export default function TeacherStudentsPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { data: classes, isLoading: classesLoading } = useTeacherClasses();

  if (classesLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container px-4 py-8">
          <Skeleton className="h-10 w-40 mb-8" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!classes || classes.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container px-4 py-8">
          <Button variant="ghost" onClick={() => navigate('/dashboard')} className="mb-6">
            <ArrowRight className="h-4 w-4 ml-2" />
            חזרה לדשבורד
          </Button>
          
          <div className="text-center py-12 space-y-4">
            <School className="h-16 w-16 mx-auto text-muted-foreground" />
            <div>
              <h3 className="text-lg font-semibold">לא משויך לכיתות</h3>
              <p className="text-muted-foreground">
                פנה למנהל המערכת לשיוך לכיתות
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If only one class, show it directly without tabs
  const singleClass = classes.length === 1;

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
              <h1 className="text-2xl font-bold">התלמידים שלי</h1>
              <p className="text-muted-foreground">
                {singleClass 
                  ? `כיתה ${classes[0].name}`
                  : `${classes.length} כיתות`
                }
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-4">
            <div className="bg-card border rounded-lg px-4 py-2 flex items-center gap-2">
              <School className="h-4 w-4 text-primary" />
              <span className="font-bold">{classes.length}</span>
              <span className="text-muted-foreground text-sm">כיתות</span>
            </div>
            <div className="bg-card border rounded-lg px-4 py-2 flex items-center gap-2">
              <Users className="h-4 w-4 text-green-600" />
              <span className="font-bold">
                {classes.reduce((acc, c) => acc + (c.students_count || 0), 0)}
              </span>
              <span className="text-muted-foreground text-sm">תלמידים</span>
            </div>
          </div>
        </div>

        {singleClass ? (
          <StudentsTable classId={classes[0].id} className={classes[0].name} />
        ) : (
          <Tabs defaultValue={classes[0].id} className="space-y-6">
            <TabsList className="flex flex-wrap h-auto gap-2 bg-muted/50 p-2">
              {classes.map((cls) => (
                <TabsTrigger
                  key={cls.id}
                  value={cls.id}
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2"
                >
                  <GraduationCap className="h-4 w-4" />
                  {cls.name}
                  <Badge variant="secondary" className="mr-1">
                    {cls.students_count}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>

            {classes.map((cls) => (
              <TabsContent key={cls.id} value={cls.id}>
                <StudentsTable classId={cls.id} className={cls.name} />
              </TabsContent>
            ))}
          </Tabs>
        )}
      </div>
    </div>
  );
}

function StudentsTable({ classId, className }: { classId: string; className: string }) {
  const { data: students, isLoading } = useTeacherStudents(classId);

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!students || students.length === 0) {
    return (
      <div className="text-center py-12 border rounded-xl bg-card">
        <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="font-medium text-lg">אין תלמידים בכיתה {className}</h3>
        <p className="text-muted-foreground">
          המנהל יכול להוסיף תלמידים לכיתה
        </p>
      </div>
    );
  }

  // Group students by group_number for display
  const groupedStudents = students.reduce((acc, student) => {
    const groupKey = student.group_number || 0;
    if (!acc[groupKey]) {
      acc[groupKey] = [];
    }
    acc[groupKey].push(student);
    return acc;
  }, {} as Record<number, typeof students>);

  // Sort groups: numbered groups first, then ungrouped (0)
  const sortedGroupKeys = Object.keys(groupedStudents)
    .map(Number)
    .sort((a, b) => {
      if (a === 0) return 1;
      if (b === 0) return -1;
      return a - b;
    });

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right w-12">#</TableHead>
            <TableHead className="text-right">שם התלמיד</TableHead>
            <TableHead className="text-right">אימייל</TableHead>
            <TableHead className="text-right">קבוצה</TableHead>
            <TableHead className="text-right">סטטוס</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedGroupKeys.map((groupNum) => {
            const groupStudents = groupedStudents[groupNum];
            return groupStudents.map((student, index) => (
              <TableRow
                key={student.user_id}
                className={`${!student.is_active ? 'opacity-50' : ''} ${
                  groupNum > 0 && index === 0 ? 'border-t-2 border-primary/20' : ''
                }`}
              >
                <TableCell className="text-muted-foreground">
                  {students.indexOf(student) + 1}
                </TableCell>
                <TableCell className="font-medium">
                  {student.full_name || 'ללא שם'}
                </TableCell>
                <TableCell>
                  {student.email ? (
                    <div className="flex items-center gap-1 text-muted-foreground text-sm">
                      <Mail className="h-3 w-3" />
                      <span className="max-w-[200px] truncate">{student.email}</span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  {student.group_number ? (
                    <Badge variant="outline" className="gap-1">
                      <Users className="h-3 w-3" />
                      {student.group_number}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={student.is_active ? 'default' : 'secondary'}>
                    {student.is_active ? 'פעיל' : 'מושבת'}
                  </Badge>
                </TableCell>
              </TableRow>
            ));
          })}
        </TableBody>
      </Table>
    </div>
  );
}
