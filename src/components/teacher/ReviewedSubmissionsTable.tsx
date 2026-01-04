import { useState } from 'react';
import { useTeacherSubmissions, useUpdateFeedback, SubmissionFilters, SubmissionView } from '@/hooks/useTeacherSubmissions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Pencil, Trash2, Filter, X, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

export function ReviewedSubmissionsTable() {
  const [filters, setFilters] = useState<SubmissionFilters>({ status: 'approved' });
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionView | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [grade, setGrade] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);

  const { data: submissions, isLoading, error } = useTeacherSubmissions({ ...filters, status: 'approved' });
  const updateFeedback = useUpdateFeedback();

  // Fetch classes for filter
  const { data: classes } = useQuery({
    queryKey: ['teacher-classes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teacher_classes')
        .select('class_id, classes(id, name)')
        .order('created_at');
      if (error) throw error;
      return data?.map(tc => tc.classes).filter(Boolean) || [];
    },
  });

  // Fetch topics for filter
  const { data: topics } = useQuery({
    queryKey: ['topics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('topics')
        .select('id, name')
        .order('order');
      if (error) throw error;
      return data || [];
    },
  });

  const openEditDialog = (submission: SubmissionView) => {
    setSelectedSubmission(submission);
    setFeedback(submission.feedback || '');
    setGrade(submission.grade?.toString() || '');
    setEditDialogOpen(true);
  };

  const handleSaveFeedback = async () => {
    if (!selectedSubmission) return;

    try {
      await updateFeedback.mutateAsync({
        answerId: selectedSubmission.id,
        feedback: feedback || null,
        grade: grade ? parseInt(grade) : null,
      });
      toast.success('המשוב עודכן בהצלחה');
      setEditDialogOpen(false);
      setSelectedSubmission(null);
    } catch (error) {
      toast.error('שגיאה בעדכון המשוב');
    }
  };

  const handleDeleteFeedback = async () => {
    if (!selectedSubmission) return;

    try {
      await updateFeedback.mutateAsync({
        answerId: selectedSubmission.id,
        feedback: null,
        grade: null,
      });
      toast.success('המשוב נמחק בהצלחה');
      setEditDialogOpen(false);
      setSelectedSubmission(null);
    } catch (error) {
      toast.error('שגיאה במחיקת המשוב');
    }
  };

  const clearFilters = () => {
    setFilters({ status: 'approved' });
  };

  const hasActiveFilters = filters.classId || filters.topicId;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-destructive">
        שגיאה בטעינת ההגשות
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-2">
        <Button
          variant={showFilters ? 'secondary' : 'outline'}
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter className="h-4 w-4 ml-2" />
          סינון
        </Button>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="h-4 w-4 ml-1" />
            נקה סינון
          </Button>
        )}
      </div>

      {showFilters && (
        <div className="flex flex-wrap gap-3 p-4 bg-muted/50 rounded-lg">
          <Select
            value={filters.classId || 'all'}
            onValueChange={(value) => setFilters(prev => ({
              ...prev,
              classId: value === 'all' ? undefined : value,
            }))}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="כיתה" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">כל הכיתות</SelectItem>
              {classes?.map((cls: any) => (
                <SelectItem key={cls.id} value={cls.id}>
                  {cls.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.topicId || 'all'}
            onValueChange={(value) => setFilters(prev => ({
              ...prev,
              topicId: value === 'all' ? undefined : value,
            }))}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="נושא" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">כל הנושאים</SelectItem>
              {topics?.map((topic) => (
                <SelectItem key={topic.id} value={topic.id}>
                  {topic.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        {submissions?.length || 0} הגשות שנבדקו
      </div>

      {/* Table */}
      {submissions && submissions.length > 0 ? (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">כיתה</TableHead>
                <TableHead className="text-right">תלמיד</TableHead>
                <TableHead className="text-right">נושא</TableHead>
                <TableHead className="text-right">משימה</TableHead>
                <TableHead className="text-right">ציון</TableHead>
                <TableHead className="text-right">משוב</TableHead>
                <TableHead className="text-right">תאריך אישור</TableHead>
                <TableHead className="text-right">פעולות</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((submission) => (
                <TableRow key={submission.id}>
                  <TableCell>{submission.class_name}</TableCell>
                  <TableCell>{submission.student_name}</TableCell>
                  <TableCell>{submission.topic_name}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div className="font-medium">{submission.task_group_name}</div>
                      {submission.task_title && (
                        <div className="text-muted-foreground">{submission.task_title}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {submission.grade !== null ? (
                      <Badge variant="secondary">{submission.grade}</Badge>
                    ) : '-'}
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <span className="line-clamp-2 text-sm">
                      {submission.feedback || '-'}
                    </span>
                  </TableCell>
                  <TableCell>
                    {submission.graded_at
                      ? format(new Date(submission.graded_at), 'dd/MM/yyyy HH:mm', { locale: he })
                      : '-'}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(submission)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          אין הגשות שנבדקו
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>עריכת משוב - {selectedSubmission?.student_name}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Submission info */}
            <div className="p-3 bg-muted rounded-lg space-y-1 text-sm">
              <div><strong>נושא:</strong> {selectedSubmission?.topic_name}</div>
              <div><strong>משימה:</strong> {selectedSubmission?.task_group_name}</div>
              {selectedSubmission?.task_title && (
                <div><strong>תת-משימה:</strong> {selectedSubmission.task_title}</div>
              )}
            </div>

            {/* Grade */}
            <div className="space-y-2">
              <label className="text-sm font-medium">ציון</label>
              <Input
                type="number"
                min="0"
                max="100"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="הזן ציון (0-100)"
              />
            </div>

            {/* Feedback */}
            <div className="space-y-2">
              <label className="text-sm font-medium">משוב</label>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="הזן משוב לתלמיד..."
                rows={4}
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2 sm:gap-0">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="h-4 w-4 ml-2" />
                  מחק משוב
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>האם למחוק את המשוב?</AlertDialogTitle>
                  <AlertDialogDescription>
                    פעולה זו תמחק את המשוב והציון. ההגשה עצמה תישאר.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>ביטול</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteFeedback}>
                    מחק
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Button onClick={handleSaveFeedback} disabled={updateFeedback.isPending}>
              {updateFeedback.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              ) : null}
              שמור שינויים
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
