import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGroupProgress } from '@/hooks/useTasks';

interface TaskGroupCardProps {
  id: string;
  name: string;
  icon: string | null;
  onClick?: () => void;
}

export function TaskGroupCard({ id, name, icon, onClick }: TaskGroupCardProps) {
  const { total, completed, percentage } = useGroupProgress(id);

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full p-5 rounded-xl border-2 transition-all duration-300",
        "bg-card/50 border-border/50 hover:border-primary/50 hover:shadow-elegant",
        "flex items-center justify-between gap-4 text-right"
      )}
    >
      <div className="flex items-center gap-4">
        {/* Icon */}
        <span className="text-3xl">{icon || '📋'}</span>
        
        {/* Content */}
        <div className="flex flex-col items-start">
          <h3 className="text-lg font-semibold text-foreground">{name}</h3>
          <span className="text-sm text-muted-foreground">
            {completed}/{total} משימות הושלמו
          </span>
        </div>
      </div>
      
      {/* Progress + Arrow */}
      <div className="flex items-center gap-3">
        {/* Progress bar */}
        <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${percentage}%` }}
          />
        </div>
        
        <ChevronLeft className="w-5 h-5 text-muted-foreground" />
      </div>
    </button>
  );
}
