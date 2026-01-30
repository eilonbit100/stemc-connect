import { Lock, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface TopicCardProps {
  name: string;
  icon: string;
  isEnabled: boolean;
  comingSoonText?: string | null;
  progress?: {
    percentage: number;
    submittedQuestions: number;
    totalQuestions: number;
    isComplete: boolean;
  };
  onClick?: () => void;
}

export function TopicCard({ name, icon, isEnabled, comingSoonText, progress, onClick }: TopicCardProps) {
  const hasProgress = progress && progress.totalQuestions > 0;
  const isComplete = progress?.isComplete && hasProgress;

  return (
    <button
      onClick={isEnabled ? onClick : undefined}
      disabled={!isEnabled}
      className={cn(
        "relative w-full p-4 xs:p-6 rounded-2xl border-2 transition-all duration-300",
        "flex flex-col items-center justify-center gap-2 xs:gap-3 min-h-[160px] xs:min-h-[200px]",
        isEnabled
          ? isComplete
            ? "bg-green-50/50 dark:bg-green-900/10 border-green-400 dark:border-green-600 hover:shadow-glow cursor-pointer hover:scale-[1.02]"
            : "bg-card border-primary/30 hover:border-primary hover:shadow-glow cursor-pointer hover:scale-[1.02]"
          : "bg-muted border-border/30 cursor-not-allowed opacity-60"
      )}
    >
      {/* Completion badge */}
      {isComplete && isEnabled && (
        <div className="absolute -top-2 -right-2 px-2 py-1 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs font-bold rounded-full shadow-sm flex items-center gap-1">
          <CheckCircle className="h-3 w-3" />
          <span>הושלם</span>
        </div>
      )}

      {/* Icon */}
      <span className="text-4xl xs:text-5xl">{icon}</span>
      
      {/* Name */}
      <h3 className={cn(
        "text-lg xs:text-xl font-bold text-center",
        isEnabled 
          ? isComplete 
            ? "text-green-700 dark:text-green-300"
            : "text-foreground" 
          : "text-muted-foreground"
      )}>
        {name}
      </h3>

      {/* Progress section */}
      {isEnabled && hasProgress && (
        <div className="w-full px-2 space-y-1.5">
          {/* Progress bar */}
          <div className={cn(
            "w-full h-2 rounded-full overflow-hidden",
            isComplete ? "bg-green-200 dark:bg-green-800" : "bg-muted"
          )}>
            <div 
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isComplete 
                  ? "bg-gradient-to-r from-green-500 to-emerald-500" 
                  : "bg-primary"
              )}
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
          
          {/* Progress text */}
          <div className={cn(
            "text-xs text-center font-medium",
            isComplete 
              ? "text-green-600 dark:text-green-400"
              : "text-muted-foreground"
          )}>
            {isComplete ? (
              <span>✓ {progress.submittedQuestions}/{progress.totalQuestions}</span>
            ) : (
              <span>{progress.percentage}% ({progress.submittedQuestions}/{progress.totalQuestions})</span>
            )}
          </div>
        </div>
      )}
      
      {/* Locked overlay */}
      {!isEnabled && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/60 rounded-2xl">
          <Lock className="w-6 h-6 xs:w-8 xs:h-8 text-muted-foreground mb-2" />
          <span className="text-xs xs:text-sm text-muted-foreground">
            {comingSoonText || 'בקרוב'}
          </span>
        </div>
      )}
    </button>
  );
}
