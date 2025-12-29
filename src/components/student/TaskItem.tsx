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
    className: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30',
  },
  returned: {
    label: 'הוחזר לתיקון',
    icon: '🔁',
    className: 'bg-purple-500/20 text-purple-500 border-purple-500/30',
  },
  approved: {
    label: 'הוגש ואושר',
    icon: '✅',
    className: 'bg-green-500/20 text-green-500 border-green-500/30',
  },
};

export function TaskItem({ title, description, status, onClick }: TaskItemProps) {
  const { label, icon, className } = statusConfig[status];

  return (
    <div
      onClick={onClick}
      className={cn(
        "w-full p-4 rounded-xl border transition-all duration-200",
        "bg-card/30 border-border/30 hover:border-border/60",
        onClick && "cursor-pointer hover:bg-card/50 group"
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
          "flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium shrink-0",
          className
        )}>
          <span>{icon}</span>
          <span>{label}</span>
        </div>

        {/* Arrow indicator */}
        {onClick && (
          <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
        )}
      </div>
    </div>
  );
}
