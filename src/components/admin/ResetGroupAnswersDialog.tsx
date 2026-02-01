import { useState } from 'react';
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
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ResetGroupAnswersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupNumber: number | null;
  className: string;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function ResetGroupAnswersDialog({
  open,
  onOpenChange,
  groupNumber,
  className,
  onConfirm,
  isLoading = false,
}: ResetGroupAnswersDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent dir="rtl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            איפוס שאלות קבוצה {groupNumber}
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-4 text-right">
            <p>
              פעולה זו תמחק את <strong>כל התשובות</strong> של קבוצה {groupNumber} בכיתת "{className}":
            </p>
            <ul className="list-disc pr-6 space-y-1 text-sm">
              <li>כל התשובות שהוגשו</li>
              <li>כל הקבצים המצורפים</li>
              <li>טיוטות שלא הוגשו</li>
            </ul>
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
              <span className="text-destructive font-medium text-sm">
                הפעולה בלתי הפיכה!
              </span>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row-reverse gap-2">
          <AlertDialogCancel disabled={isLoading}>ביטול</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            {isLoading ? 'מאפס...' : 'אפס שאלות'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
