import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Loader2, School } from 'lucide-react';

export function CreateClassDialog() {
  const [open, setOpen] = useState(false);
  const [className, setClassName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const queryClient = useQueryClient();

  const handleCreate = async () => {
    if (!className.trim()) return;

    setIsCreating(true);
    try {
      const { error } = await supabase
        .from('classes')
        .insert({ name: className.trim() });

      if (error) throw error;

      toast.success(`כיתה "${className.trim()}" נוצרה בהצלחה`);
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['admin-classes'] });
      setClassName('');
      setOpen(false);
    } catch (error) {
      console.error('Error creating class:', error);
      toast.error('שגיאה ביצירת הכיתה');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <School className="h-4 w-4" />
          כיתה חדשה
        </Button>
      </DialogTrigger>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <School className="h-5 w-5" />
            יצירת כיתה חדשה
          </DialogTitle>
          <DialogDescription>
            הזן את שם הכיתה החדשה
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Input
            placeholder="שם הכיתה (לדוגמה: ז׳1)"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            disabled={isCreating}
          />
          <Button
            onClick={handleCreate}
            className="w-full"
            disabled={!className.trim() || isCreating}
          >
            {isCreating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
                יוצר...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 ml-2" />
                צור כיתה
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
