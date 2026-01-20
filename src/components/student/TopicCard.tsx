import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TopicCardProps {
  name: string;
  icon: string;
  isEnabled: boolean;
  comingSoonText?: string | null;
  onClick?: () => void;
}

export function TopicCard({ name, icon, isEnabled, comingSoonText, onClick }: TopicCardProps) {
  return (
    <button
      onClick={isEnabled ? onClick : undefined}
      disabled={!isEnabled}
      className={cn(
        "relative w-full p-4 xs:p-6 rounded-2xl border-2 transition-all duration-300",
        "flex flex-col items-center justify-center gap-3 xs:gap-4 min-h-[140px] xs:min-h-[180px]",
        isEnabled
          ? "bg-card border-primary/30 hover:border-primary hover:shadow-glow cursor-pointer hover:scale-[1.02]"
          : "bg-muted border-border/30 cursor-not-allowed opacity-60"
      )}
    >
      {/* Icon */}
      <span className="text-4xl xs:text-5xl">{icon}</span>
      
      {/* Name */}
      <h3 className={cn(
        "text-lg xs:text-xl font-bold text-center",
        isEnabled ? "text-foreground" : "text-muted-foreground"
      )}>
        {name}
      </h3>
      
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
