import { ChevronLeft, Lock, XCircle, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTaskGroupQuestionProgress } from '@/hooks/useTasks';

interface TaskGroupCardProps {
  id: string;
  name: string;
  icon: string | null;
  isLocked?: boolean;
  isNotSelected?: boolean;
  isMandatory?: boolean;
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
  
  // Check if fully complete (all questions submitted)
  const isFullyComplete = total > 0 && submitted === total;

  const handleClick = () => {
    if (!isLocked && !isNotSelected && onClick) {
      onClick();
    }
  };

  const isDisabled = isLocked || isNotSelected;

  return (
    <button
      onClick={handleClick}
      disabled={isDisabled}
      className={cn(
        "w-full p-5 rounded-xl border-2 transition-all duration-300 relative",
        "flex items-center justify-between gap-4 text-right",
        isNotSelected
          ? "bg-muted border-border/20 cursor-not-allowed opacity-50"
          : isLocked 
            ? "bg-muted border-border/30 cursor-not-allowed opacity-60"
            : isFullyComplete
              ? "bg-green-50/50 dark:bg-green-900/10 border-green-400 dark:border-green-600 hover:shadow-elegant"
              : "bg-card border-border/50 hover:border-primary/50 hover:shadow-elegant"
      )}
    >
      {/* Completion badge */}
      {isFullyComplete && !isDisabled && (
        <div className="absolute -top-2 -left-2 px-2.5 py-1 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs font-bold rounded-full shadow-sm flex items-center gap-1">
          <CheckCircle className="h-3 w-3" />
          <span>הושלם</span>
        </div>
      )}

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
          {isMandatory && !isDisabled && !isFullyComplete && (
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
                : isFullyComplete
                  ? "text-green-700 dark:text-green-300"
                  : "text-foreground"
          )}>
            {name}
            {isMandatory && <span className="text-xs text-primary mr-2">(חובה)</span>}
          </h3>
          <span className={cn(
            "text-sm",
            isFullyComplete && !isDisabled
              ? "text-green-600 dark:text-green-400 font-medium"
              : "text-muted-foreground"
          )}>
            {isNotSelected 
              ? 'לא נבחר על ידי הקבוצה' 
              : isLocked 
                ? 'נעול - השלם את הקטגוריות הקודמות' 
                : isFullyComplete
                  ? `✓ ${submitted}/${total} משימות הושלמו`
                  : `${submitted}/${total} משימות הושלמו`}
          </span>
        </div>
      </div>
      
      {/* Progress + Arrow */}
      <div className="flex items-center gap-3">
        {!isDisabled && total > 0 && (
          <div className={cn(
            "w-20 h-2 rounded-full overflow-hidden",
            isFullyComplete ? "bg-green-200 dark:bg-green-800" : "bg-muted"
          )}>
            <div 
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isFullyComplete 
                  ? "bg-gradient-to-r from-green-500 to-emerald-500" 
                  : "bg-primary"
              )}
              style={{ width: `${percentage}%` }}
            />
          </div>
        )}
        
        {isNotSelected ? (
          <XCircle className="w-5 h-5 text-muted-foreground/50" />
        ) : isLocked ? (
          <Lock className="w-5 h-5 text-muted-foreground" />
        ) : isFullyComplete ? (
          <CheckCircle className="w-5 h-5 text-green-500" />
        ) : (
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        )}
      </div>
    </button>
  );
}
