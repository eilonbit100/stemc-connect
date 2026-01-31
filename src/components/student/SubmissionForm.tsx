import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StudentRichTextEditor } from './StudentRichTextEditor';
import { MathContent } from '@/components/shared/MathContent';
import { Input } from '@/components/ui/input';
import { 
  Save, 
  Send, 
  Upload, 
  X, 
  FileText, 
  Image as ImageIcon, 
  File,
  Loader2,
  CheckCircle,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { SUBMISSION_ACCEPT, isSubmissionFileAllowed } from '@/lib/submissionFiles';
import type { Question } from '@/hooks/useQuestions';
import { 
  useSaveAnswer, 
  useUploadFile, 
  useDeleteFile,
  type AnswerWithFiles,
  type AnswerStatus,
} from '@/hooks/useAnswers';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface SubmissionFormProps {
  taskId: string;
  questions: Question[];
  existingAnswers: AnswerWithFiles[];
  onSubmitSuccess?: () => void;
}

const statusConfig: Record<AnswerStatus, { label: string; icon: React.ReactNode; className: string }> = {
  draft: {
    label: 'טיוטה',
    icon: <Save className="h-4 w-4" />,
    className: 'bg-muted text-muted-foreground',
  },
  submitted: {
    label: 'הוגש',
    icon: <Send className="h-4 w-4" />,
    className: 'bg-primary/20 text-primary',
  },
  waiting_review: {
    label: 'ממתין לבדיקה',
    icon: <Clock className="h-4 w-4" />,
    className: 'bg-yellow-500/20 text-yellow-600',
  },
  returned: {
    label: 'הוחזר לתיקון',
    icon: <AlertCircle className="h-4 w-4" />,
    className: 'bg-purple-500/20 text-purple-600',
  },
  approved: {
    label: 'אושר',
    icon: <CheckCircle className="h-4 w-4" />,
    className: 'bg-success/20 text-success',
  },
};

export function SubmissionForm({ 
  taskId, 
  questions, 
  existingAnswers,
  onSubmitSuccess,
}: SubmissionFormProps) {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  // Track locally created answers to avoid RLS timing issues
  const [localAnswerIds, setLocalAnswerIds] = useState<Record<string, string>>({});
  // Track files currently being uploaded per question
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, string[]>>({});

  const saveAnswer = useSaveAnswer();
  const uploadFile = useUploadFile();
  const deleteFile = useDeleteFile();

  // Initialize answers from existing data
  useEffect(() => {
    const initial: Record<string, string> = {};
    existingAnswers.forEach(answer => {
      initial[answer.question_id] = answer.student_note || '';
    });
    setAnswers(initial);
  }, [existingAnswers]);

  // Handle unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasChanges]);

  const handleTextChange = (questionId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
    setHasChanges(true);
  };

  // Auto-save draft after 2 seconds of no typing
  const autoSaveTimeouts = useRef<Record<string, NodeJS.Timeout>>({});

  const triggerAutoSave = useCallback((questionId: string, text: string) => {
    // Check if the value actually changed from the original
    const existingAnswer = existingAnswers.find(a => a.question_id === questionId);
    const originalText = existingAnswer?.student_note || '';
    
    // Don't save if there's no real change
    if (text === originalText) {
      return;
    }

    if (autoSaveTimeouts.current[questionId]) {
      clearTimeout(autoSaveTimeouts.current[questionId]);
    }

    autoSaveTimeouts.current[questionId] = setTimeout(async () => {
      try {
        await saveAnswer.mutateAsync({
          questionId,
          taskId,
          studentNote: text,
          submit: false,
        });
        setHasChanges(false);
        toast.success('נשמר כטיוטה', { duration: 1500 });
      } catch (error) {
        // Don't show error toast for auto-save failures - just log it
        console.error('Auto-save failed:', error);
      }
    }, 2000);
  }, [saveAnswer, taskId, existingAnswers]);

  useEffect(() => {
    return () => {
      Object.values(autoSaveTimeouts.current).forEach(clearTimeout);
    };
  }, []);

  const handleTextChangeWithAutoSave = (questionId: string, value: string) => {
    handleTextChange(questionId, value);
    triggerAutoSave(questionId, value);
  };

  const handleSaveDraft = async (questionId: string) => {
    try {
      await saveAnswer.mutateAsync({
        questionId,
        taskId,
        studentNote: answers[questionId] || '',
        submit: false,
      });
      setHasChanges(false);
      toast.success('נשמר כטיוטה', { description: 'תוכל להמשיך מאוחר יותר' });
    } catch (error) {
      toast.error('שגיאה בשמירה', { description: 'לא ניתן לשמור, נסה שוב' });
    }
  };

  const handleSubmit = async (questionId: string) => {
    const text = answers[questionId] || '';
    if (!text.trim()) {
      toast.error('חסרה תשובה', { description: 'יש להזין תשובה לפני השליחה' });
      return;
    }

    try {
      await saveAnswer.mutateAsync({
        questionId,
        taskId,
        studentNote: text,
        submit: true,
      });
      setHasChanges(false);
      toast.success('הוגש בהצלחה!', { description: 'התשובה נשמרה עבור כל חברי הקבוצה' });
      onSubmitSuccess?.();
    } catch (error) {
      toast.error('שגיאה בהגשה', { description: 'בדוק את החיבור ונסה שוב' });
    }
  };

  const getUploadErrorMessage = (error: unknown) => {
    if (error instanceof Error) return error.message;
    if (typeof error === 'object' && error && 'message' in error && typeof (error as any).message === 'string') {
      return (error as any).message;
    }
    return 'שגיאה בהעלאת קובץ';
  };

  const handleFileUpload = async (questionId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;

    // Validate file types
    for (const file of Array.from(files)) {
      if (!isSubmissionFileAllowed(file)) {
        toast.error('סוג קובץ לא נתמך', { 
          description: `${file.name} - ניתן להעלות: תמונות, וידאו, מסמכים` 
        });
        return;
      }
    }

    const fileNames = Array.from(files).map(f => f.name);
    // Add files to uploading state
    setUploadingFiles(prev => ({
      ...prev,
      [questionId]: [...(prev[questionId] || []), ...fileNames],
    }));

    // Check local state first, then existingAnswers
    const existingAnswer = existingAnswers.find(a => a.question_id === questionId);
    const localAnswerId = localAnswerIds[questionId];
    const answerId = existingAnswer?.id || localAnswerId;

    const removeFromUploading = (name: string) => {
      setUploadingFiles(prev => ({
        ...prev,
        [questionId]: (prev[questionId] || []).filter(n => n !== name),
      }));
    };

    if (!answerId) {
      // Create answer first
      try {
        const newAnswer = await saveAnswer.mutateAsync({
          questionId,
          taskId,
          studentNote: answers[questionId] || '',
          submit: false,
        });

        // Save to local state to avoid duplicate creation
        setLocalAnswerIds(prev => ({ ...prev, [questionId]: newAnswer.id }));

        // Small delay for RLS to recognize the new answer
        await new Promise(resolve => setTimeout(resolve, 150));

        for (const file of Array.from(files)) {
          try {
            await uploadFile.mutateAsync({
              answerId: newAnswer.id,
              taskId,
              file,
            });
          } finally {
            removeFromUploading(file.name);
          }
        }
        toast.success('הקבצים הועלו בהצלחה', { description: 'הקבצים נשמרו במערכת' });
      } catch (error) {
        // Clear all uploading files on error
        setUploadingFiles(prev => ({ ...prev, [questionId]: [] }));
        toast.error('שגיאה בהעלאת קבצים', { description: getUploadErrorMessage(error) });
      }
    } else {
      let failed = 0;
      for (const file of Array.from(files)) {
        try {
          await uploadFile.mutateAsync({
            answerId,
            taskId,
            file,
          });
        } catch (error) {
          failed += 1;
          toast.error(`שגיאה בהעלאת ${file.name}`, { description: getUploadErrorMessage(error) });
        } finally {
          removeFromUploading(file.name);
        }
      }
      if (failed === 0) toast.success('הקבצים הועלו בהצלחה', { description: 'הקבצים נשמרו במערכת' });
    }
  };

  const handleDeleteFile = async (fileId: string, fileUrl: string) => {
    try {
      await deleteFile.mutateAsync({ fileId, fileUrl });
      toast.success('הקובץ נמחק');
    } catch (error) {
      toast.error('שגיאה במחיקת הקובץ', { description: 'לא ניתן למחוק, נסה שוב' });
    }
  };

  const getFileIcon = (type: string | null) => {
    if (!type) return <File className="h-4 w-4" />;
    if (type.startsWith('image/')) return <ImageIcon className="h-4 w-4" />;
    if (type.includes('pdf')) return <FileText className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleNavigateBack = () => {
    if (hasChanges) {
      setShowExitDialog(true);
    } else {
      navigate(-1);
    }
  };

  const confirmNavigation = () => {
    setShowExitDialog(false);
    setHasChanges(false);
    if (pendingNavigation) {
      navigate(pendingNavigation);
    } else {
      navigate(-1);
    }
  };

  return (
    <>
      <div className="space-y-6">
        {/* Instructions */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-3 xs:p-4">
            <div className="flex items-start gap-2 xs:gap-3">
              <div className="w-7 h-7 xs:w-8 xs:h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                <FileText className="h-3.5 w-3.5 xs:h-4 xs:w-4 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground text-sm xs:text-base mb-0.5 xs:mb-1">הנחיות</h3>
                <ul className="text-xs xs:text-sm text-muted-foreground space-y-0.5 xs:space-y-1">
                  <li>• ענו על השאלות בצורה מפורטת</li>
                  <li className="hidden xs:list-item">• ניתן להעלות: תמונות, וידאו, מסמכים</li>
                  <li>• לחצו "שלח" כשסיימתם להגיש</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Questions */}
        {questions.map((question, index) => {
          const existingAnswer = existingAnswers.find(a => a.question_id === question.id);
          const status = existingAnswer?.status || 'draft';
          const isLocked = status === 'approved' || status === 'submitted' || status === 'waiting_review';
          const canEdit = status === 'draft' || status === 'returned' || !existingAnswer;
          const statusInfo = statusConfig[status];

          return (
            <Card 
              key={question.id} 
              className={cn(
                "transition-all duration-200",
                isLocked && "opacity-80"
              )}
            >
              <CardHeader className="pb-2 xs:pb-3">
                <div className="flex flex-col xs:flex-row xs:items-start justify-between gap-2 xs:gap-4">
                  <CardTitle className="text-base xs:text-lg flex items-start gap-2 min-w-0">
                    <span className="w-7 h-7 xs:w-8 xs:h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-xs xs:text-sm shrink-0">
                      {index + 1}
                    </span>
                    <MathContent html={question.text} className="flex-1 text-sm xs:text-base" />
                  </CardTitle>
                  {existingAnswer && (
                    <Badge className={cn("gap-1 xs:gap-1.5 text-xs shrink-0 self-start", statusInfo.className)}>
                      {statusInfo.icon}
                      <span className="hidden xs:inline">{statusInfo.label}</span>
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Text Answer */}
                <div>
                  <StudentRichTextEditor
                    content={answers[question.id] || ''}
                    onChange={(value) => handleTextChangeWithAutoSave(question.id, value)}
                    placeholder="כתוב את תשובתך כאן..."
                    disabled={!canEdit}
                  />
                </div>

                {/* Feedback from teacher */}
                {existingAnswer?.feedback && (
                  <div className="p-4 rounded-lg bg-accent/10 border border-accent/20">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="h-4 w-4 text-accent" />
                      <span className="font-medium text-sm">הערת המורה:</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{existingAnswer.feedback}</p>
                  </div>
                )}

                {/* Grade */}
                {existingAnswer?.grade !== null && existingAnswer?.grade !== undefined && (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-lg px-3 py-1">
                      ציון: {existingAnswer.grade}
                    </Badge>
                  </div>
                )}

                {/* Uploading Files */}
                {uploadingFiles[question.id]?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-primary">מעלה קבצים...</p>
                    <div className="flex flex-wrap gap-2">
                      {uploadingFiles[question.id].map((fileName, idx) => (
                        <div 
                          key={`uploading-${idx}`}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 text-sm animate-pulse"
                        >
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span className="truncate max-w-[150px]">{fileName}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Files */}
                {existingAnswer?.files && existingAnswer.files.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">קבצים מצורפים:</p>
                    <div className="flex flex-wrap gap-2">
                      {existingAnswer.files.map(file => (
                        <div 
                          key={file.id}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted text-sm"
                        >
                          {getFileIcon(file.file_type)}
                          <span className="truncate max-w-[150px]">{file.file_name}</span>
                          <span className="text-muted-foreground text-xs">
                            {formatFileSize(file.file_size)}
                          </span>
                          {canEdit && (
                            <button
                              onClick={() => handleDeleteFile(file.id, file.file_url)}
                              className="text-destructive hover:text-destructive/80 transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                {canEdit && (
                  <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-2 pt-2">
                    <input
                      type="file"
                      multiple
                      accept={SUBMISSION_ACCEPT}
                      className="hidden"
                      ref={(el) => { fileInputRefs.current[question.id] = el; }}
                      onChange={(e) => handleFileUpload(question.id, e.target.files)}
                    />
                    
                    {/* Submit - first on mobile */}
                    <Button
                      size="sm"
                      onClick={() => handleSubmit(question.id)}
                      disabled={saveAnswer.isPending || !answers[question.id]?.trim()}
                      className="gradient-primary w-full xs:w-auto order-first xs:order-last"
                    >
                      {saveAnswer.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin ml-2" />
                      ) : (
                        <Send className="h-4 w-4 ml-2" />
                      )}
                      {status === 'returned' ? 'עדכן הגשה' : 'שלח'}
                    </Button>

                    {/* Secondary actions row */}
                    <div className="flex gap-2 w-full xs:w-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRefs.current[question.id]?.click()}
                        disabled={uploadFile.isPending}
                        className="flex-1 xs:flex-none"
                      >
                        {uploadFile.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin ml-2" />
                        ) : (
                          <Upload className="h-4 w-4 ml-2" />
                        )}
                        <span className="hidden xs:inline">העלה קבצים</span>
                        <span className="xs:hidden">העלה</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSaveDraft(question.id)}
                        disabled={saveAnswer.isPending}
                        className="flex-1 xs:flex-none"
                      >
                        {saveAnswer.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin ml-2" />
                        ) : (
                          <Save className="h-4 w-4 ml-2" />
                        )}
                        <span className="hidden xs:inline">שמור טיוטה</span>
                        <span className="xs:hidden">שמור</span>
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Exit confirmation dialog */}
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>יש שינויים שלא נשמרו</AlertDialogTitle>
            <AlertDialogDescription>
              האם אתה בטוח שברצונך לצאת? השינויים שביצעת לא נשמרו.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>הישאר</AlertDialogCancel>
            <AlertDialogAction onClick={confirmNavigation} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              צא בלי לשמור
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
