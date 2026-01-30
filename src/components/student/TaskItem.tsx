import { cn } from '@/lib/utils';
import type { TaskStatus } from '@/hooks/useTasks';
import { ChevronLeft, Star } from 'lucide-react';

interface TaskItemProps {
  title: string;
  description?: string | null;
  status: TaskStatus;
  grade?: number | null;
  onClick?: () => void;
}

const statusConfig: Record<TaskStatus, { label: string; icon: string; className: string; cardClassName: string }> = {
  not_submitted: {
    label: 'לא הוגש',
    icon: '❗',
    className: 'bg-destructive/20 text-destructive border-destructive/30',
    cardClassName: '',
  },
  draft: {
    label: 'בטיוטה',
    icon: '📝',
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600',
    cardClassName: '',
  },
  pending_review: {
    label: 'ממתין לבדיקה',
    icon: '⏳',
    className: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-400 dark:border-amber-600',
    cardClassName: 'border-amber-300 dark:border-amber-700 bg-amber-50/30 dark:bg-amber-900/10',
  },
  returned: {
    label: 'הוחזר לתיקון',
    icon: '🔁',
    className: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-400 dark:border-orange-600',
    cardClassName: 'border-orange-300 dark:border-orange-700 bg-orange-50/30 dark:bg-orange-900/10',
  },
  approved: {
    label: 'אושר',
    icon: '✅',
    className: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-400 dark:border-green-600',
    cardClassName: 'border-green-400 dark:border-green-600 bg-green-50/50 dark:bg-green-900/10',
  },
};

export function TaskItem({ title, description, status, grade, onClick }: TaskItemProps) {
  const { label, icon, className, cardClassName } = statusConfig[status];
  const hasGrade = status === 'approved' && grade !== null && grade !== undefined;

  return (
    <div
      onClick={onClick}
      className={cn(
        "w-full p-4 rounded-xl border-2 transition-all duration-200",
        "bg-card",
        cardClassName || "border-border/30 hover:border-border/60",
        onClick && "cursor-pointer hover:shadow-elegant group"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Task info */}
        <div className="flex-1 text-right min-w-0">
          <h4 className="font-medium text-foreground">{title}</h4>
          {description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{description}</p>
          )}
        </div>
        
        {/* Grade badge - prominent display */}
        {hasGrade && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold text-sm shadow-sm shrink-0">
            <Star className="h-4 w-4 fill-yellow-300 text-yellow-300" />
            <span>{grade}</span>
          </div>
        )}
        
        {/* Status badge */}
        <div className={cn(
          "flex items-center gap-1 xs:gap-1.5 sm:gap-2 px-2 xs:px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full border text-xs sm:text-sm font-medium shrink-0",
          className
        )}>
          <span className="text-xs sm:text-sm">{icon}</span>
          <span className="hidden xs:inline">{label}</span>
        </div>

        {/* Arrow indicator */}
        {onClick && (
          <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
        )}
      </div>
    </div>
  );
}
