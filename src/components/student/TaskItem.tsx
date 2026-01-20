import { cn } from '@/lib/utils';
import type { TaskStatus } from '@/hooks/useTasks';
import { ChevronLeft } from 'lucide-react';

interface TaskItemProps {
  title: string;
  description?: string | null;
  status: TaskStatus;
  onClick?: () => void;
}

const statusConfig: Record<TaskStatus, { label: string; icon: string; className: string }> = {
  not_submitted: {
    label: 'לא הוגש',
    icon: '❗',
    className: 'bg-destructive/20 text-destructive border-destructive/30',
  },
  draft: {
    label: 'בטיוטה',
    icon: '📝',
    className: 'bg-muted text-muted-foreground border-muted',
  },
  pending_review: {
    label: 'ממתין לבדיקה',
    icon: '⏳',
    className: 'bg-muted text-muted-foreground border-border',
  },
  returned: {
    label: 'הוחזר לתיקון',
    icon: '🔁',
    className: 'bg-muted text-foreground border-border',
  },
  approved: {
    label: 'הוגש ואושר',
    icon: '✅',
    className: 'bg-primary/20 text-primary border-primary/30',
  },
};

export function TaskItem({ title, description, status, onClick }: TaskItemProps) {
  const { label, icon, className } = statusConfig[status];

  return (
    <div
      onClick={onClick}
      className={cn(
        "w-full p-4 rounded-xl border transition-all duration-200",
        "bg-card border-border/30 hover:border-border/60",
        onClick && "cursor-pointer hover:shadow-elegant group"
      )}
    >
      <div className="flex items-center justify-between gap-4">
        {/* Task info */}
        <div className="flex-1 text-right">
          <h4 className="font-medium text-foreground">{title}</h4>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        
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
          <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
        )}
      </div>
    </div>
  );
}
