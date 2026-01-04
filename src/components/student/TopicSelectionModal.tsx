import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSelectableTaskGroups, useSelectTaskGroups } from '@/hooks/useGroupTopicSelections';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface TopicSelectionModalProps {
  topicId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function TopicSelectionModal({ topicId, isOpen, onClose }: TopicSelectionModalProps) {
  const { data: selectableGroups, isLoading } = useSelectableTaskGroups(topicId);
  const selectMutation = useSelectTaskGroups();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleToggle = (id: string) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(x => x !== id);
      }
      if (prev.length >= 2) {
        // Replace the first selected with the new one
        return [prev[1], id];
      }
      return [...prev, id];
    });
  };

  const handleSubmit = () => {
    if (selectedIds.length !== 2) return;
    setShowConfirm(true);
  };

  const handleConfirm = async () => {
    await selectMutation.mutateAsync({ topicId, taskGroupIds: selectedIds });
    setShowConfirm(false);
    onClose();
  };

  if (showConfirm) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              אישור בחירה סופית
            </DialogTitle>
            <DialogDescription className="text-right">
              שימו לב! לאחר אישור הבחירה לא ניתן יהיה לשנות את הנושאים שנבחרו.
              רק המחנך יוכל לאפס את הבחירה במקרים מיוחדים.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 my-4">
            <p className="font-medium">הנושאים שבחרתם:</p>
            {selectableGroups?.filter(g => selectedIds.includes(g.id)).map(group => (
              <div key={group.id} className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg border border-primary/20">
                <span className="text-xl">{group.icon || '📋'}</span>
                <span className="font-medium">{group.name}</span>
              </div>
            ))}
          </div>

          <Alert variant="destructive" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              זוהי בחירה סופית! האם אתם בטוחים?
            </AlertDescription>
          </Alert>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setShowConfirm(false)}
              className="gap-2"
            >
              <X className="h-4 w-4" />
              חזרה לבחירה
            </Button>
            <Button 
              onClick={handleConfirm}
              disabled={selectMutation.isPending}
              className="gap-2 bg-primary hover:bg-primary/90"
            >
              <Check className="h-4 w-4" />
              {selectMutation.isPending ? 'שומר...' : 'אישור סופי'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-xl">בחירת נושאים לקבוצה</DialogTitle>
          <DialogDescription className="text-right">
            כעת עליכם לבחור <strong>2 נושאים</strong> מתוך הרשימה. 
            הבחירה תחול על כל חברי הקבוצה ותהיה סופית.
          </DialogDescription>
        </DialogHeader>

        <Alert className="my-2 border-amber-500/50 bg-amber-500/10">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            שימו לב! זוהי בחירה סופית. לאחר הבחירה לא ניתן יהיה לשנות.
          </AlertDescription>
        </Alert>

        <div className="space-y-2 my-4">
          <p className="text-sm text-muted-foreground mb-3">
            נבחרו: <span className="font-bold text-foreground">{selectedIds.length}/2</span>
          </p>
          
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : (
            selectableGroups?.map(group => {
              const isSelected = selectedIds.includes(group.id);
              
              return (
                <button
                  key={group.id}
                  onClick={() => handleToggle(group.id)}
                  className={cn(
                    "w-full p-4 rounded-lg border-2 transition-all duration-200",
                    "flex items-center gap-3 text-right",
                    isSelected
                      ? "border-primary bg-primary/10 shadow-md"
                      : "border-border/50 bg-card/50 hover:border-primary/30"
                  )}
                >
                  <div className={cn(
                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                    isSelected 
                      ? "border-primary bg-primary text-primary-foreground" 
                      : "border-muted-foreground/30"
                  )}>
                    {isSelected && <Check className="h-4 w-4" />}
                  </div>
                  
                  <span className="text-2xl">{group.icon || '📋'}</span>
                  
                  <span className={cn(
                    "font-medium",
                    isSelected ? "text-primary" : "text-foreground"
                  )}>
                    {group.name}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <DialogFooter>
          <Button 
            onClick={handleSubmit}
            disabled={selectedIds.length !== 2}
            className="w-full gap-2"
          >
            <Check className="h-4 w-4" />
            {selectedIds.length === 2 ? 'המשך לאישור' : `בחרו עוד ${2 - selectedIds.length} נושאים`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
