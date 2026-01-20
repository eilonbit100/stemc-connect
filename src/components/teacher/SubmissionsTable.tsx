import { useState } from 'react';
import DOMPurify from 'dompurify';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Eye, 
  CheckCircle, 
  RotateCcw, 
  FileText, 
  Download,
  Filter,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { 
  useTeacherSubmissions, 
  useGradeSubmission,
  useClasses,
  useStudents,
  type SubmissionView,
  type SubmissionFilters,
} from '@/hooks/useTeacherSubmissions';
import { useTopics } from '@/hooks/useTopics';
import type { AnswerStatus } from '@/hooks/useAnswers';
import { supabase } from '@/integrations/supabase/client';

const statusConfig: Record<AnswerStatus, { label: string; className: string }> = {
  draft: {
    label: 'טיוטה',
    className: 'bg-muted text-muted-foreground',
  },
  submitted: {
    label: 'ממתין לבדיקה',
    className: 'bg-yellow-500/20 text-yellow-600',
  },
  waiting_review: {
    label: 'ממתין לבדיקה',
    className: 'bg-yellow-500/20 text-yellow-600',
  },
  returned: {
    label: 'הוחזר לתיקון',
    className: 'bg-purple-500/20 text-purple-600',
  },
  approved: {
    label: 'אושר',
    className: 'bg-success/20 text-success',
  },
};

export function SubmissionsTable() {
  const [filters, setFilters] = useState<SubmissionFilters>({ status: 'pending' });
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionView | null>(null);
  const [gradeDialogOpen, setGradeDialogOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [grade, setGrade] = useState('');

  const { data: submissions, isLoading } = useTeacherSubmissions(filters);
  const { data: classes } = useClasses();
  const { data: students } = useStudents(filters.classId);
  const { data: topics } = useTopics();
  const gradeSubmission = useGradeSubmission();

  const handleViewSubmission = (submission: SubmissionView) => {
    setSelectedSubmission(submission);
    setFeedback(submission.feedback || '');
    setGrade(submission.grade?.toString() || '');
    setGradeDialogOpen(true);
  };

  const handleGrade = async (status: 'approved' | 'returned') => {
    if (!selectedSubmission) return;

    await gradeSubmission.mutateAsync({
      answerId: selectedSubmission.id,
      feedback: feedback || undefined,
      grade: grade ? parseInt(grade) : undefined,
      status,
    });

    setGradeDialogOpen(false);
    setSelectedSubmission(null);
  };

  const getFileDownloadUrl = async (fileUrl: string) => {
    const { data } = await supabase.storage
      .from('submissions')
      .createSignedUrl(fileUrl, 3600);
    return data?.signedUrl;
  };

  const handleDownloadFile = async (fileUrl: string, fileName: string) => {
    const url = await getFileDownloadUrl(fileUrl);
    if (url) {
      window.open(url, '_blank');
    }
  };

  const clearFilters = () => {
    setFilters({ status: 'pending' });
  };

  const hasActiveFilters = Object.values(filters).some(v => v && v !== 'all');

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-10 w-40" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="rounded-xl bg-card border p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Mobile: Submissions count at top */}
          <div className="flex items-center justify-between sm:hidden">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">סינון</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {submissions?.length || 0} הגשות
            </span>
          </div>

          {/* Desktop: Filter icon */}
          <Filter className="hidden sm:block h-5 w-5 text-muted-foreground shrink-0" />
          
          {/* Filter dropdowns - stack on mobile, row on desktop */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3 flex-1">
            <Select
              value={filters.classId || 'all'}
              onValueChange={(value) => setFilters(prev => ({ 
                ...prev, 
                classId: value === 'all' ? undefined : value,
                studentId: undefined,
              }))}
            >
              <SelectTrigger className="w-full sm:w-[140px] h-9 sm:h-10 text-sm bg-background">
                <SelectValue placeholder="כיתה" />
              </SelectTrigger>
              <SelectContent className="bg-card border shadow-lg z-50">
                <SelectItem value="all">כל הכיתות</SelectItem>
                {classes?.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.studentId || 'all'}
              onValueChange={(value) => setFilters(prev => ({ 
                ...prev, 
                studentId: value === 'all' ? undefined : value,
              }))}
            >
              <SelectTrigger className="w-full sm:w-[160px] h-9 sm:h-10 text-sm bg-background">
                <SelectValue placeholder="תלמיד" />
              </SelectTrigger>
              <SelectContent className="bg-card border shadow-lg z-50">
                <SelectItem value="all">כל התלמידים</SelectItem>
                {students?.map(s => (
                  <SelectItem key={s.user_id} value={s.user_id}>
                    {s.full_name || 'ללא שם'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.status || 'all'}
              onValueChange={(value) => setFilters(prev => ({ 
                ...prev, 
                status: value === 'all' ? undefined : value as AnswerStatus | 'pending',
              }))}
            >
              <SelectTrigger className="w-full sm:w-[160px] h-9 sm:h-10 text-sm bg-background">
                <SelectValue placeholder="סטטוס" />
              </SelectTrigger>
              <SelectContent className="bg-card border shadow-lg z-50">
                <SelectItem value="pending">ממתין לבדיקה</SelectItem>
                <SelectItem value="all">כל הסטטוסים</SelectItem>
                <SelectItem value="returned">הוחזר לתיקון</SelectItem>
                <SelectItem value="approved">אושר</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.topicId || 'all'}
              onValueChange={(value) => setFilters(prev => ({ 
                ...prev, 
                topicId: value === 'all' ? undefined : value,
              }))}
            >
              <SelectTrigger className="w-full sm:w-[140px] h-9 sm:h-10 text-sm bg-background">
                <SelectValue placeholder="נושא" />
              </SelectTrigger>
              <SelectContent className="bg-card border shadow-lg z-50">
                <SelectItem value="all">כל הנושאים</SelectItem>
                {topics?.map(t => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.icon} {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Clear filters + count (desktop) */}
          <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0">
            {hasActiveFilters && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearFilters} 
                className="h-9 sm:h-10 px-3 text-sm gap-1"
              >
                <X className="h-4 w-4" />
                נקה מסננים
              </Button>
            )}
            <span className="hidden sm:inline text-sm text-muted-foreground whitespace-nowrap">
              {submissions?.length || 0} הגשות
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Cards View */}
      <div className="md:hidden space-y-3">
        {submissions && submissions.length > 0 ? (
          submissions.map((submission) => (
            <div key={submission.id} className="rounded-xl border bg-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate">{submission.student_name}</p>
                  <p className="text-xs text-muted-foreground">{submission.class_name || '-'}</p>
                </div>
                <Badge className={cn(statusConfig[submission.status].className, "text-xs shrink-0")}>
                  {statusConfig[submission.status].label}
                </Badge>
              </div>
              
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="text-xs">{submission.topic_name}</Badge>
                <Badge variant="secondary" className="text-xs">{submission.task_title}</Badge>
              </div>
              
              <p className="text-xs text-muted-foreground line-clamp-2">{submission.question_summary}</p>
              
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="text-xs text-muted-foreground">
                  {submission.submitted_at 
                    ? format(new Date(submission.submitted_at), 'dd/MM HH:mm', { locale: he })
                    : '-'
                  }
                  {submission.grade !== null && (
                    <span className="mr-2 font-medium text-foreground">ציון: {submission.grade}</span>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleViewSubmission(submission)}
                  className="h-8 text-xs"
                >
                  <Eye className="h-3 w-3 ml-1" />
                  צפה
                </Button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-muted-foreground text-sm">
            אין הגשות להצגה
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">כיתה</TableHead>
              <TableHead className="text-right">תלמיד</TableHead>
              <TableHead className="text-right">נושא</TableHead>
              <TableHead className="text-right">משימה</TableHead>
              <TableHead className="text-right">שאלה</TableHead>
              <TableHead className="text-right">סטטוס</TableHead>
              <TableHead className="text-right">ציון</TableHead>
              <TableHead className="text-right">תאריך הגשה</TableHead>
              <TableHead className="text-right">פעולות</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {submissions && submissions.length > 0 ? (
              submissions.map((submission) => (
                <TableRow key={submission.id}>
                  <TableCell>{submission.class_name || '-'}</TableCell>
                  <TableCell className="font-medium">{submission.student_name}</TableCell>
                  <TableCell>{submission.topic_name}</TableCell>
                  <TableCell>{submission.task_title}</TableCell>
                  <TableCell className="max-w-[200px]" title={submission.question_summary}>
                    {submission.question_summary}
                  </TableCell>
                  <TableCell>
                    <Badge className={cn(statusConfig[submission.status].className)}>
                      {statusConfig[submission.status].label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {submission.grade !== null ? submission.grade : '-'}
                  </TableCell>
                  <TableCell>
                    {submission.submitted_at 
                      ? format(new Date(submission.submitted_at), 'dd/MM/yyyy HH:mm', { locale: he })
                      : '-'
                    }
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewSubmission(submission)}
                    >
                      <Eye className="h-4 w-4 ml-1" />
                      צפה
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  אין הגשות להצגה
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Grade Dialog */}
      <Dialog open={gradeDialogOpen} onOpenChange={setGradeDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg xs:text-xl">
              בדיקת הגשה - {selectedSubmission?.student_name}
            </DialogTitle>
          </DialogHeader>

          {selectedSubmission && (
            <div className="space-y-4 xs:space-y-6">
              {/* Info */}
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 xs:gap-4 text-xs xs:text-sm">
                <div>
                  <span className="text-muted-foreground">כיתה:</span>
                  <span className="mr-2 font-medium">{selectedSubmission.class_name || '-'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">נושא:</span>
                  <span className="mr-2 font-medium">{selectedSubmission.topic_name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">משימה:</span>
                  <span className="mr-2 font-medium">{selectedSubmission.task_title}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">תאריך הגשה:</span>
                  <span className="mr-2 font-medium">
                    {selectedSubmission.submitted_at 
                      ? format(new Date(selectedSubmission.submitted_at), 'dd/MM/yyyy HH:mm', { locale: he })
                      : '-'
                    }
                  </span>
                </div>
              </div>

              {/* Question */}
              <div className="p-4 rounded-lg bg-muted">
                <p className="text-sm text-muted-foreground mb-2">שאלה:</p>
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none font-medium"
                  dir="rtl"
                  dangerouslySetInnerHTML={{ 
                    __html: DOMPurify.sanitize(selectedSubmission.question_text) 
                  }}
                />
              </div>

              {/* Student Answer */}
              <div className="space-y-2">
                <p className="text-sm font-medium">תשובת התלמיד:</p>
                <div className="p-4 rounded-lg border bg-card">
                  {selectedSubmission.student_note ? (
                    <div 
                      className="prose prose-sm dark:prose-invert max-w-none"
                      dir="rtl"
                      dangerouslySetInnerHTML={{ 
                        __html: DOMPurify.sanitize(selectedSubmission.student_note) 
                      }}
                    />
                  ) : (
                    <p className="text-muted-foreground">לא הוזנה תשובה</p>
                  )}
                </div>
              </div>

              {/* Files */}
              {selectedSubmission.files.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">קבצים מצורפים:</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedSubmission.files.map(file => (
                      <Button
                        key={file.id}
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadFile(file.file_url, file.file_name)}
                      >
                        <FileText className="h-4 w-4 ml-2" />
                        {file.file_name}
                        <Download className="h-4 w-4 mr-2" />
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Feedback */}
              <div className="space-y-2">
                <label className="text-sm font-medium">משוב למידה:</label>
                <Textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="כתוב הערות ומשוב לתלמיד..."
                  className="min-h-[100px]"
                  dir="rtl"
                />
              </div>

              {/* Grade */}
              <div className="space-y-2">
                <label className="text-sm font-medium">ציון (0-100):</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="הזן ציון"
                  className="w-32"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex-col xs:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => handleGrade('returned')}
              disabled={gradeSubmission.isPending}
              className="w-full xs:w-auto"
            >
              <RotateCcw className="h-4 w-4 ml-2" />
              החזר לתיקון
            </Button>
            <Button
              onClick={() => handleGrade('approved')}
              disabled={gradeSubmission.isPending}
              className="gradient-primary w-full xs:w-auto"
            >
              <CheckCircle className="h-4 w-4 ml-2" />
              אשר הגשה
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
