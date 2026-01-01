import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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
  Lock,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  useSaveAnswer, 
  useUploadFile, 
  useDeleteFile, 
  AnswerWithFiles, 
  AnswerStatus 
} from '@/hooks/useAnswers';
import { Question } from '@/hooks/useQuestions';

interface TaskGroupQuestionViewProps {
  taskGroupId: string;
  questions: Question[];
  existingAnswers: AnswerWithFiles[];
}

const statusConfig: Record<AnswerStatus, { label: string; icon: React.ReactNode; className: string }> = {
  draft: { label: 'טיוטה', icon: <Save className="h-3 w-3" />, className: 'bg-muted text-muted-foreground' },
  submitted: { label: 'נשלח', icon: <Clock className="h-3 w-3" />, className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' },
  waiting_review: { label: 'ממתין לבדיקה', icon: <Clock className="h-3 w-3" />, className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' },
  returned: { label: 'הוחזר לתיקון', icon: <RotateCcw className="h-3 w-3" />, className: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300' },
  approved: { label: 'אושר', icon: <CheckCircle2 className="h-3 w-3" />, className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' },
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
  existingAnswers 
}: TaskGroupQuestionViewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState<Record<string, boolean>>({});
  const autoSaveTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

  const saveAnswer = useSaveAnswer();
  const uploadFile = useUploadFile();
  const deleteFile = useDeleteFile();

  // Initialize answers from existing data
  useEffect(() => {
    const initialAnswers: Record<string, string> = {};
    existingAnswers.forEach(answer => {
      initialAnswers[answer.question_id] = answer.student_note || '';
    });
    setAnswers(initialAnswers);
  }, [existingAnswers]);

  const getExistingAnswer = (questionId: string): AnswerWithFiles | undefined => {
    return existingAnswers.find(a => a.question_id === questionId);
  };

  // Check if a question is unlocked (all previous questions are submitted)
  const isQuestionUnlocked = (questionIndex: number): boolean => {
    // First question is always unlocked
    if (questionIndex === 0) return true;

    // Check all previous questions (only non-video questions need to be submitted)
    for (let i = 0; i < questionIndex; i++) {
      const prevQuestion = questions[i];
      // Videos don't require submission, skip them
      if (prevQuestion.type === 'video') continue;
      
      const prevAnswer = getExistingAnswer(prevQuestion.id);
      // If previous question has no answer or is just a draft, this question is locked
      if (!prevAnswer || prevAnswer.status === 'draft') {
        return false;
      }
    }
    return true;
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

  const handleTextChange = (questionId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
    setHasChanges(prev => ({ ...prev, [questionId]: true }));

    // Clear existing timeout
    if (autoSaveTimeoutRef.current[questionId]) {
      clearTimeout(autoSaveTimeoutRef.current[questionId]);
    }

    // Auto-save after 3 seconds
    autoSaveTimeoutRef.current[questionId] = setTimeout(() => {
      handleSaveDraft(questionId, value);
    }, 3000);
  };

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
      toast.success('התשובה נשלחה בהצלחה');
    } catch (error) {
      toast.error('שגיאה בשליחת התשובה');
    }
  };

  const handleFileUpload = async (questionId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('גודל הקובץ המקסימלי הוא 10MB');
      return;
    }

    let existingAnswer = getExistingAnswer(questionId);

    // Create answer first if it doesn't exist
    if (!existingAnswer) {
      try {
        const newAnswer = await saveAnswer.mutateAsync({
          questionId,
          taskGroupId,
          studentNote: answers[questionId] || '',
          submit: false,
        });
        existingAnswer = { 
          ...newAnswer, 
          files: [],
          status: newAnswer.status as AnswerStatus,
        };
      } catch (error) {
        toast.error('שגיאה ביצירת התשובה');
        return;
      }
    }

    try {
      await uploadFile.mutateAsync({
        answerId: existingAnswer.id,
        taskGroupId,
        file,
      });
      toast.success('הקובץ הועלה בהצלחה');
    } catch (error) {
      toast.error('שגיאה בהעלאת הקובץ');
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
    <div className="space-y-6">
      {/* Instructions */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-primary mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-medium">הוראות</p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>צפו בסרטונים וקראו את המשימות בעיון</li>
                <li>ענו על כל משימה בשדה הטקסט המתאים</li>
                <li>יש לשלוח כל משימה כדי לפתוח את הבאה</li>
                <li>ניתן להעלות קבצים נוספים (תמונות, מסמכים)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Questions */}
      {questions.map((question, index) => {
        const existingAnswer = getExistingAnswer(question.id);
        const status = existingAnswer?.status;
        const statusInfo = status ? statusConfig[status] : null;
        const isEditable = canEdit(question.id);
        const isVideo = question.type === 'video';
        const youtubeId = isVideo && question.video_url ? extractYouTubeId(question.video_url) : null;
        const isUnlocked = isQuestionUnlocked(index);
        const questionNumber = isVideo ? null : getQuestionNumber(index);

        return (
          <Card 
            key={question.id} 
            className={`animate-slide-up transition-opacity ${!isUnlocked ? 'opacity-60' : ''}`}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {isVideo ? (
                    <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                      <Play className="h-5 w-5 text-red-600 dark:text-red-400" />
                    </div>
                  ) : !isUnlocked ? (
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      <Lock className="h-5 w-5 text-muted-foreground" />
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-lg font-bold text-primary">{questionNumber}</span>
                    </div>
                  )}
                  <div>
                    <CardTitle className="text-lg">
                      {question.title || (isVideo ? 'סרטון' : `משימה ${questionNumber}`)}
                    </CardTitle>
                    {isVideo && (
                      <p className="text-sm text-muted-foreground">צפו בסרטון</p>
                    )}
                    {!isUnlocked && !isVideo && (
                      <p className="text-sm text-muted-foreground">יש להשלים את המשימות הקודמות תחילה</p>
                    )}
                  </div>
                </div>
                {statusInfo && !isVideo && (
                  <Badge className={statusInfo.className}>
                    {statusInfo.icon}
                    <span className="mr-1">{statusInfo.label}</span>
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
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: question.text }}
                />
              )}

              {/* Locked Message for non-video questions */}
              {!isVideo && !isUnlocked && (
                <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                  <Lock className="h-5 w-5 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    משימה זו נעולה. יש לשלוח את המשימות הקודמות כדי לפתוח אותה.
                  </p>
                </div>
              )}

              {/* Only show answer section for non-video questions that are unlocked */}
              {!isVideo && isUnlocked && (
                <>
                  {/* Feedback from teacher */}
                  {existingAnswer?.feedback && (
                    <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                      <p className="text-sm font-medium text-orange-800 dark:text-orange-300 mb-1">
                        הערות המורה:
                      </p>
                      <p className="text-sm text-orange-700 dark:text-orange-400">
                        {existingAnswer.feedback}
                      </p>
                    </div>
                  )}

                  {/* Grade */}
                  {existingAnswer?.grade !== null && existingAnswer?.grade !== undefined && (
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-green-600 border-green-300">
                        ציון: {existingAnswer.grade}
                      </Badge>
                    </div>
                  )}

                  {/* Answer Input */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">התשובה שלך:</label>
                    <Textarea
                      value={answers[question.id] || ''}
                      onChange={(e) => handleTextChange(question.id, e.target.value)}
                      placeholder="כתבו את התשובה שלכם כאן..."
                      className="min-h-[120px] resize-y"
                      disabled={!isEditable}
                    />
                  </div>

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
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {/* Upload File */}
                      <label className="cursor-pointer">
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => handleFileUpload(question.id, e)}
                          disabled={uploadFile.isPending}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="pointer-events-none"
                          disabled={uploadFile.isPending}
                        >
                          {uploadFile.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin ml-2" />
                          ) : (
                            <Upload className="h-4 w-4 ml-2" />
                          )}
                          העלאת קובץ
                        </Button>
                      </label>

                      {/* Save Draft */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSaveDraft(question.id)}
                        disabled={saveAnswer.isPending || !hasChanges[question.id]}
                      >
                        {saveAnswer.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin ml-2" />
                        ) : (
                          <Save className="h-4 w-4 ml-2" />
                        )}
                        שמור טיוטה
                      </Button>

                      {/* Submit */}
                      <Button
                        size="sm"
                        onClick={() => handleSubmit(question.id)}
                        disabled={saveAnswer.isPending}
                      >
                        {saveAnswer.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin ml-2" />
                        ) : (
                          <Send className="h-4 w-4 ml-2" />
                        )}
                        שלח
                      </Button>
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
