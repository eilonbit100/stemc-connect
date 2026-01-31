import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StudentRichTextEditor } from './StudentRichTextEditor';
import { Progress } from '@/components/ui/progress';
import { MathContent } from '@/components/shared/MathContent';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { 
  Upload, 
  Loader2, 
  Save, 
  Send, 
  Trash2, 
  FileText, 
  Image as ImageIcon, 
  File,
  CheckCircle2,
  Clock,
  RotateCcw,
  Play,
  AlertCircle,
  ChevronDown,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { SUBMISSION_ACCEPT, isSubmissionFileAllowed } from '@/lib/submissionFiles';
import { 
  useSaveAnswer, 
  useUploadFile, 
  useDeleteFile, 
  AnswerWithFiles, 
  AnswerStatus 
} from '@/hooks/useAnswers';
import { Question } from '@/hooks/useQuestions';
import { MaxHintButton } from '@/components/max/MaxHintButton';

interface TaskGroupQuestionViewProps {
  taskGroupId: string;
  questions: Question[];
  existingAnswers: AnswerWithFiles[];
  topicName?: string;
}

const statusConfig: Record<AnswerStatus, { label: string; icon: React.ReactNode; className: string; cardClassName: string }> = {
  draft: { 
    label: 'טיוטה', 
    icon: <Save className="h-3 w-3" />, 
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
    cardClassName: '',
  },
  submitted: { 
    label: 'נשלח לבדיקה', 
    icon: <Clock className="h-3 w-3" />, 
    className: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-400',
    cardClassName: 'border-amber-300 dark:border-amber-700 bg-amber-50/30 dark:bg-amber-900/5',
  },
  waiting_review: { 
    label: 'ממתין לבדיקה', 
    icon: <Clock className="h-3 w-3" />, 
    className: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-400',
    cardClassName: 'border-amber-300 dark:border-amber-700 bg-amber-50/30 dark:bg-amber-900/5',
  },
  returned: { 
    label: 'הוחזר לתיקון', 
    icon: <RotateCcw className="h-3 w-3" />, 
    className: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-400',
    cardClassName: 'border-orange-300 dark:border-orange-700 bg-orange-50/30 dark:bg-orange-900/5',
  },
  approved: { 
    label: 'אושר', 
    icon: <CheckCircle2 className="h-3 w-3" />, 
    className: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-400',
    cardClassName: 'border-green-400 dark:border-green-600 bg-green-50/50 dark:bg-green-900/10',
  },
};


// Extract YouTube video ID from URL
function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function getFileIcon(fileType: string | null) {
  if (fileType?.startsWith('image/')) return <ImageIcon className="h-4 w-4" />;
  if (fileType?.includes('pdf')) return <FileText className="h-4 w-4" />;
  return <File className="h-4 w-4" />;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TaskGroupQuestionView({ 
  taskGroupId, 
  questions, 
  existingAnswers,
  topicName = 'כללי',
}: TaskGroupQuestionViewProps) {
  const { user } = useAuth();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState<Record<string, boolean>>({});
  const autoSaveTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});
  // Track locally created answers to avoid RLS timing issues
  const [localAnswerIds, setLocalAnswerIds] = useState<Record<string, string>>({});
  // Track files currently being uploaded per question
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, string[]>>({});

  const saveAnswer = useSaveAnswer();
  const uploadFile = useUploadFile();
  const deleteFile = useDeleteFile();

  // Initialize answers from existing data - ONLY from current user's answers
  useEffect(() => {
    const initialAnswers: Record<string, string> = {};
    existingAnswers
      .filter(answer => answer.student_id === user?.id)
      .forEach(answer => {
        initialAnswers[answer.question_id] = answer.student_note || '';
      });
    setAnswers(initialAnswers);
  }, [existingAnswers, user?.id]);

  // Get the current user's answer for a question
  const getExistingAnswer = (questionId: string): AnswerWithFiles | undefined => {
    return existingAnswers.find(
      a => a.question_id === questionId && a.student_id === user?.id
    );
  };

  // Count question number (excluding videos)
  const getQuestionNumber = (questionIndex: number): number => {
    let count = 0;
    for (let i = 0; i <= questionIndex; i++) {
      if (questions[i].type !== 'video') {
        count++;
      }
    }
    return count;
  };

  // Calculate progress
  const questionItems = questions.filter(q => q.type !== 'video');
  const totalQuestions = questionItems.length;
  const submittedStatuses = ['submitted', 'waiting_review', 'approved'];
  const submittedCount = questionItems.filter(q => {
    const answer = getExistingAnswer(q.id);
    return answer && submittedStatuses.includes(answer.status);
  }).length;
  const progressPercentage = totalQuestions > 0 ? Math.round((submittedCount / totalQuestions) * 100) : 0;

  const handleTextChange = (questionId: string, value: string) => {
    // Check if the value actually changed from the original
    const existingAnswer = getExistingAnswer(questionId);
    const originalText = existingAnswer?.student_note || '';
    
    setAnswers(prev => ({ ...prev, [questionId]: value }));
    
    // Don't trigger auto-save if there's no real change
    if (value === originalText) {
      return;
    }
    
    setHasChanges(prev => ({ ...prev, [questionId]: true }));

    // Clear existing timeout
    if (autoSaveTimeoutRef.current[questionId]) {
      clearTimeout(autoSaveTimeoutRef.current[questionId]);
    }

    // Auto-save after 3 seconds (silent - no toast on failure)
    autoSaveTimeoutRef.current[questionId] = setTimeout(() => {
      handleAutoSave(questionId, value);
    }, 3000);
  };

  // Silent auto-save - no error toast to avoid spamming user
  const handleAutoSave = async (questionId: string, text: string) => {
    try {
      await saveAnswer.mutateAsync({
        questionId,
        taskGroupId,
        studentNote: text,
        submit: false,
      });
      setHasChanges(prev => ({ ...prev, [questionId]: false }));
      toast.success('טיוטה נשמרה', { duration: 1500 });
    } catch (error) {
      // Don't show error toast for auto-save - just log it
      console.error('Auto-save failed:', error);
    }
  };

  // Manual save with feedback toast
  const handleSaveDraft = async (questionId: string, text?: string) => {
    const noteText = text ?? answers[questionId] ?? '';
    
    try {
      await saveAnswer.mutateAsync({
        questionId,
        taskGroupId,
        studentNote: noteText,
        submit: false,
      });
      setHasChanges(prev => ({ ...prev, [questionId]: false }));
      toast.success('טיוטה נשמרה');
    } catch (error) {
      toast.error('שגיאה בשמירת הטיוטה');
    }
  };

  const handleSubmit = async (questionId: string) => {
    const noteText = answers[questionId] ?? '';
    
    if (!noteText.trim()) {
      toast.error('יש לכתוב תשובה לפני השליחה');
      return;
    }

    try {
      await saveAnswer.mutateAsync({
        questionId,
        taskGroupId,
        studentNote: noteText,
        submit: true,
      });
      setHasChanges(prev => ({ ...prev, [questionId]: false }));
      toast.success('התשובה נשלחה בהצלחה', {
        description: 'התשובה נשמרה עבור כל חברי הקבוצה',
      });
    } catch (error) {
      toast.error('שגיאה בשליחת התשובה');
    }
  };

  const handleFileUpload = async (questionId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!isSubmissionFileAllowed(file)) {
      toast.error('סוג הקובץ אינו נתמך. ניתן להעלות: תמונות (jpg, png, heic, webp), וידאו (mp4, mov), מסמכים (pdf, docx)');
      event.target.value = '';
      return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('גודל הקובץ המקסימלי הוא 10MB');
      event.target.value = '';
      return;
    }

    // Add file to uploading state
    setUploadingFiles(prev => ({
      ...prev,
      [questionId]: [...(prev[questionId] || []), file.name],
    }));

    const removeFromUploading = () => {
      setUploadingFiles(prev => ({
        ...prev,
        [questionId]: (prev[questionId] || []).filter(n => n !== file.name),
      }));
    };

    // Check local state first, then existingAnswers
    const existingAnswer = getExistingAnswer(questionId);
    const localAnswerId = localAnswerIds[questionId];
    let answerId = existingAnswer?.id || localAnswerId;

    // Create answer first if it doesn't exist
    if (!answerId) {
      try {
        const newAnswer = await saveAnswer.mutateAsync({
          questionId,
          taskGroupId,
          studentNote: answers[questionId] || '',
          submit: false,
        });
        
        // Save to local state to avoid duplicate creation
        setLocalAnswerIds(prev => ({ ...prev, [questionId]: newAnswer.id }));
        answerId = newAnswer.id;
        
        // Small delay for RLS to recognize the new answer
        await new Promise(resolve => setTimeout(resolve, 150));
      } catch (error) {
        removeFromUploading();
        toast.error('שגיאה ביצירת התשובה');
        event.target.value = '';
        return;
      }
    }

    try {
      await uploadFile.mutateAsync({
        answerId,
        taskGroupId,
        file,
      });
      toast.success('הקובץ הועלה בהצלחה');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'שגיאה בהעלאת הקובץ';
      toast.error(message);
    } finally {
      removeFromUploading();
    }

    // Reset input
    event.target.value = '';
  };

  const handleDeleteFile = async (fileId: string, fileUrl: string) => {
    try {
      await deleteFile.mutateAsync({ fileId, fileUrl });
      toast.success('הקובץ נמחק');
    } catch (error) {
      toast.error('שגיאה במחיקת הקובץ');
    }
  };

  const canEdit = (questionId: string): boolean => {
    const answer = getExistingAnswer(questionId);
    if (!answer) return true;
    return answer.status === 'draft' || answer.status === 'returned';
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
      {/* Compact Progress + Instructions Row */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        {/* Progress Bar */}
        {totalQuestions > 0 && (
          <Card className="bg-card flex-1">
            <CardContent className="p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs sm:text-sm font-medium">התקדמות</span>
                <span className="text-xs sm:text-sm text-muted-foreground">
                  {submittedCount}/{totalQuestions} הושלמו
                </span>
              </div>
              <Progress value={progressPercentage} className="h-1.5" />
              {progressPercentage === 100 && (
                <div className="flex items-center gap-1.5 mt-2 text-green-600 dark:text-green-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span className="text-xs font-medium">הושלם!</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Collapsible Instructions - collapsed by default on mobile */}
        <Collapsible defaultOpen={false} className="sm:hidden">
          <Card className="bg-primary/5 border-primary/20">
            <CollapsibleTrigger asChild>
              <CardContent className="p-3 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-xs font-medium">הוראות</span>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
                </div>
              </CardContent>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="px-3 pb-3">
                <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
                  <li>צפו בסרטונים וענו על המשימות</li>
                  <li>ניתן להעלות קבצים נוספים</li>
                  <li>לחצו "שלח" להגשת כל תשובה</li>
                </ul>
              </div>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        {/* Instructions - always visible on sm+ */}
        <Card className="bg-primary/5 border-primary/20 hidden sm:block">
          <CardContent className="p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="space-y-0.5 text-xs">
                <p className="font-medium">הוראות</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                  <li>צפו בסרטונים וענו על המשימות</li>
                  <li>ניתן להעלות קבצים נוספים</li>
                  <li>לחצו "שלח" להגשת כל תשובה</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Questions */}
      {questions.map((question, index) => {
        const existingAnswer = getExistingAnswer(question.id);
        const status = existingAnswer?.status;
        const statusInfo = status ? statusConfig[status] : null;
        const isEditable = canEdit(question.id);
        const isVideo = question.type === 'video';
        const youtubeId = isVideo && question.video_url ? extractYouTubeId(question.video_url) : null;
        const questionNumber = isVideo ? null : getQuestionNumber(index);

        return (
          <Card 
            key={question.id} 
            className={cn(
              "animate-slide-up border-2",
              statusInfo?.cardClassName
            )}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardHeader className="pb-2 sm:pb-3">
              <div className="flex flex-col xs:flex-row xs:items-start justify-between gap-2 xs:gap-3">
                <div className="flex items-center gap-2 xs:gap-3 min-w-0">
                  {isVideo ? (
                    <div className="h-8 w-8 xs:h-10 xs:w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Play className="h-4 w-4 xs:h-5 xs:w-5 text-primary" />
                    </div>
                  ) : (
                    <div className="h-8 w-8 xs:h-10 xs:w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-base xs:text-lg font-bold text-primary">{questionNumber}</span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <CardTitle className="text-base xs:text-lg leading-tight">
                      {question.title || (isVideo ? 'סרטון' : `משימה ${questionNumber}`)}
                    </CardTitle>
                    {isVideo && (
                      <p className="text-xs xs:text-sm text-muted-foreground">צפו בסרטון</p>
                    )}
                  </div>
                </div>
                {statusInfo && !isVideo && (
                  <Badge className={cn(statusInfo.className, "text-xs self-start xs:self-auto shrink-0")}>
                    {statusInfo.icon}
                    <span className="mr-1 hidden xs:inline">{statusInfo.label}</span>
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Video Player - Always show videos */}
              {isVideo && youtubeId && (
                <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                  <iframe
                    src={`https://www.youtube.com/embed/${youtubeId}`}
                    title={question.title || 'סרטון'}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              )}

              {/* Question Text - Always show for context */}
              {question.text && (
                <MathContent 
                  html={question.text}
                  className="prose prose-sm dark:prose-invert max-w-prose"
                />
              )}

              {/* Only show answer section for non-video questions */}
              {!isVideo && (
                <>
                  {/* Feedback from teacher */}
                  {existingAnswer?.feedback && (
                    <div className="p-3 bg-muted rounded-lg border border-border">
                      <p className="text-sm font-medium text-foreground mb-1">
                        הערות המורה:
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {existingAnswer.feedback}
                      </p>
                    </div>
                  )}

                  {/* Grade */}
                  {existingAnswer?.grade !== null && existingAnswer?.grade !== undefined && (
                    <div className="flex items-center justify-center gap-3 p-4 bg-gradient-to-r from-green-500/10 via-emerald-500/10 to-green-500/10 rounded-xl border-2 border-green-400 dark:border-green-600">
                      <Star className="h-6 w-6 text-yellow-500 fill-yellow-400" />
                      <span className="text-xl font-bold text-green-700 dark:text-green-300">
                        ציון: {existingAnswer.grade}
                      </span>
                      <Star className="h-6 w-6 text-yellow-500 fill-yellow-400" />
                    </div>
                  )}

                  {/* Answer Input */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">התשובה שלך:</label>
                    <StudentRichTextEditor
                      content={answers[question.id] || ''}
                      onChange={(value) => handleTextChange(question.id, value)}
                      placeholder="כתבו את התשובה שלכם כאן..."
                      disabled={!isEditable}
                    />
                  </div>

                  {/* Uploading Files */}
                  {uploadingFiles[question.id]?.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-primary">מעלה קבצים...</label>
                      <div className="flex flex-wrap gap-2">
                        {uploadingFiles[question.id].map((fileName, idx) => (
                          <div 
                            key={`uploading-${idx}`}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 text-sm animate-pulse"
                          >
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span className="max-w-[150px] truncate">{fileName}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Existing Files */}
                  {existingAnswer?.files && existingAnswer.files.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">קבצים מצורפים:</label>
                      <div className="flex flex-wrap gap-2">
                        {existingAnswer.files.map(file => (
                          <div 
                            key={file.id}
                            className="flex items-center gap-2 px-3 py-2 bg-muted rounded-lg text-sm"
                          >
                            {getFileIcon(file.file_type)}
                            <span className="max-w-[150px] truncate">{file.file_name}</span>
                            <span className="text-muted-foreground text-xs">
                              {formatFileSize(file.file_size)}
                            </span>
                            {isEditable && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-destructive hover:text-destructive"
                                onClick={() => handleDeleteFile(file.id, file.file_url)}
                                disabled={deleteFile.isPending}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {isEditable && (
                    <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-2 pt-2">
                      {/* Submit - first on mobile */}
                      <Button
                        size="sm"
                        onClick={() => handleSubmit(question.id)}
                        disabled={saveAnswer.isPending}
                        className="flex-row-reverse gap-2 w-full xs:w-auto order-first xs:order-last"
                      >
                        {saveAnswer.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        שלח
                      </Button>

                      {/* Secondary actions row */}
                      <div className="flex gap-2 w-full xs:w-auto">
                        {/* Max Hint Button */}
                        <MaxHintButton
                          questionId={question.id}
                          questionText={question.text}
                          topicName={topicName}
                          studentAnswer={answers[question.id] || ''}
                          className="flex-1 xs:flex-none"
                        />

                        {/* Upload File */}
                        <label className="cursor-pointer flex-1 xs:flex-none">
                          <input
                            type="file"
                            accept={SUBMISSION_ACCEPT}
                            className="hidden"
                            onChange={(e) => handleFileUpload(question.id, e)}
                            disabled={uploadFile.isPending}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="pointer-events-none flex-row-reverse gap-2 w-full"
                            disabled={uploadFile.isPending}
                          >
                            {uploadFile.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                            <span className="hidden xs:inline">העלאת קובץ</span>
                            <span className="xs:hidden">העלה</span>
                          </Button>
                        </label>

                        {/* Save Draft */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSaveDraft(question.id)}
                          disabled={saveAnswer.isPending || !hasChanges[question.id]}
                          className="flex-row-reverse gap-2 flex-1 xs:flex-none"
                        >
                          {saveAnswer.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                          <span className="hidden xs:inline">שמור טיוטה</span>
                          <span className="xs:hidden">שמור</span>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Not Editable Message */}
                  {!isEditable && status && (
                    <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                      {status === 'submitted' && 'התשובה נשלחה וממתינה לבדיקה'}
                      {status === 'waiting_review' && 'התשובה ממתינה לבדיקת המורה'}
                      {status === 'approved' && 'התשובה אושרה על ידי המורה'}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        );
      })}

      {/* Empty State */}
      {questions.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          אין משימות זמינות כרגע
        </div>
      )}
    </div>
  );
}
