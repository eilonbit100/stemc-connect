import { ChevronLeft, Lock, XCircle, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTaskGroupQuestionProgress } from '@/hooks/useTasks';

interface TaskGroupCardProps {
  id: string;
  name: string;
  icon: string | null;
  isLocked?: boolean;
  isNotSelected?: boolean; // New: task group was not selected by the group
  isMandatory?: boolean; // New: is this the mandatory task group
  onClick?: () => void;
}

export function TaskGroupCard({ 
  id, 
  name, 
  icon, 
  isLocked = false, 
  isNotSelected = false,
  isMandatory = false,
  onClick 
}: TaskGroupCardProps) {
  const { data: progress } = useTaskGroupQuestionProgress(id);
  
  const total = progress?.total ?? 0;
  const submitted = progress?.submitted ?? 0;
  const percentage = progress?.percentage ?? 0;

  const handleClick = () => {
    if (!isLocked && !isNotSelected && onClick) {
      onClick();
    }
  };

  // Determine the display state
  const isDisabled = isLocked || isNotSelected;

  return (
    <button
      onClick={handleClick}
      disabled={isDisabled}
      className={cn(
        "w-full p-5 rounded-xl border-2 transition-all duration-300",
        "flex items-center justify-between gap-4 text-right",
        isNotSelected
          ? "bg-muted/20 border-border/20 cursor-not-allowed opacity-50"
          : isLocked 
            ? "bg-muted/30 border-border/30 cursor-not-allowed opacity-60"
            : "bg-card/50 border-border/50 hover:border-primary/50 hover:shadow-elegant"
      )}
    >
      <div className="flex items-center gap-4">
        {/* Icon */}
        <div className="relative">
          <span className={cn("text-3xl", isDisabled && "opacity-50")}>{icon || '📋'}</span>
          {isLocked && !isNotSelected && (
            <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-muted rounded-full flex items-center justify-center border-2 border-background">
              <Lock className="h-3 w-3 text-muted-foreground" />
            </div>
          )}
          {isNotSelected && (
            <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-destructive/20 rounded-full flex items-center justify-center border-2 border-background">
              <XCircle className="h-3 w-3 text-destructive" />
            </div>
          )}
          {isMandatory && !isDisabled && (
            <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-primary/20 rounded-full flex items-center justify-center border-2 border-background">
              <CheckCircle className="h-3 w-3 text-primary" />
            </div>
          )}
        </div>
        
        {/* Content */}
        <div className="flex flex-col items-start">
          <h3 className={cn(
            "text-lg font-semibold", 
            isNotSelected 
              ? "text-muted-foreground/60" 
              : isLocked 
                ? "text-muted-foreground" 
                : "text-foreground"
          )}>
            {name}
            {isMandatory && <span className="text-xs text-primary mr-2">(חובה)</span>}
          </h3>
          <span className="text-sm text-muted-foreground">
            {isNotSelected 
              ? 'לא נבחר על ידי הקבוצה' 
              : isLocked 
                ? 'נעול - השלם את הקטגוריות הקודמות' 
                : `${submitted}/${total} משימות הושלמו`}
          </span>
        </div>
      </div>
      
      {/* Progress + Arrow */}
      <div className="flex items-center gap-3">
        {!isDisabled && total > 0 && (
          <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
        )}
        
        {isNotSelected ? (
          <XCircle className="w-5 h-5 text-muted-foreground/50" />
        ) : isLocked ? (
          <Lock className="w-5 h-5 text-muted-foreground" />
        ) : (
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        )}
      </div>
    </button>
  );
}
