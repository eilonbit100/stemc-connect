import { useGroupTopicSelections, useMandatoryTaskGroupComplete } from '@/hooks/useGroupTopicSelections';
import { Button } from '@/components/ui/button';
import { Check, ListChecks, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SelectionStatusBannerProps {
  topicId: string;
  onOpenSelection: () => void;
}

export function SelectionStatusBanner({ topicId, onOpenSelection }: SelectionStatusBannerProps) {
  const { data: selections, isLoading: selectionsLoading } = useGroupTopicSelections(topicId);
  const { data: isMandatoryComplete, isLoading: mandatoryLoading } = useMandatoryTaskGroupComplete(topicId);

  const isLoading = selectionsLoading || mandatoryLoading;
  const hasSelections = selections && selections.length > 0;
  const selectionCount = selections?.length ?? 0;

  if (isLoading) {
    return (
      <div className="p-4 rounded-xl border-2 border-dashed border-border/50 bg-muted/20 animate-pulse">
        <div className="h-6 w-48 bg-muted rounded" />
      </div>
    );
  }

  // If mandatory is not complete, show locked message
  if (!isMandatoryComplete) {
    return (
      <div className="p-4 rounded-xl border-2 border-dashed border-border/50 bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-muted">
            <Lock className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium text-muted-foreground">בחירת נושאים נעולה</p>
            <p className="text-sm text-muted-foreground/80">השלימו את משימת החובה כדי לפתוח את האפשרות לבחור נושאים</p>
          </div>
        </div>
      </div>
    );
  }

  // If already selected
  if (hasSelections && selectionCount >= 2) {
    return (
      <div className="p-4 rounded-xl border-2 border-primary/30 bg-primary/5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Check className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-primary">הנושאים נבחרו</p>
            <p className="text-sm text-muted-foreground">הקבוצה שלכם בחרה 2 נושאים - ניתן לצפות בהם למטה</p>
          </div>
        </div>
      </div>
    );
  }

  // Ready to select
  return (
    <div className="p-4 rounded-xl border-2 border-amber-500/30 bg-amber-500/5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10">
            <ListChecks className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="font-medium text-amber-700 dark:text-amber-300">בחירת נושאים</p>
            <p className="text-sm text-muted-foreground">הגיע הזמן לבחור 2 נושאים לקבוצה שלכם!</p>
          </div>
        </div>
        <Button 
          onClick={onOpenSelection}
          className="bg-amber-500 hover:bg-amber-600 text-white"
        >
          בחרו נושאים
        </Button>
      </div>
    </div>
  );
}
