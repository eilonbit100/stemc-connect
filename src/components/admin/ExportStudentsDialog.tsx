import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Download, Loader2, FileDown } from 'lucide-react';

interface ExportStudentsDialogProps {
  classes: { id: string; name: string }[];
}

export function ExportStudentsDialog({ classes }: ExportStudentsDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);

  const exportStudents = async () => {
    if (!selectedClassId) {
      toast.error('נא לבחור כיתה');
      return;
    }

    setIsExporting(true);

    try {
      // Get students from selected class
      const { data: students, error: studentsError } = await supabase
        .from('profiles')
        .select('*')
        .eq('class_id', selectedClassId)
        .eq('role', 'student')
        .order('group_number', { ascending: true, nullsFirst: false })
        .order('full_name');

      if (studentsError) throw studentsError;

      if (!students || students.length === 0) {
        toast.error('אין תלמידים בכיתה זו');
        setIsExporting(false);
        return;
      }

      // Get emails from edge function
      const userIds = students.map(s => s.user_id);
      let emailsMap: Record<string, string> = {};

      try {
        const { data: emailData, error: emailError } = await supabase.functions.invoke('get-student-emails', {
          body: { userIds },
        });
        
        if (!emailError && emailData?.emails) {
          emailsMap = emailData.emails;
        }
      } catch (e) {
        console.error('Error fetching emails:', e);
      }

      // Build CSV content
      const className = classes.find(c => c.id === selectedClassId)?.name || 'כיתה';
      const headers = ['שם מלא', 'אימייל', 'סיסמה', 'קבוצה'];
      const rows = students.map(student => [
        student.full_name || 'ללא שם',
        emailsMap[student.user_id] || '-',
        student.initial_password || '-',
        student.group_number?.toString() || '-',
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
      ].join('\n');

      // Add BOM for Hebrew support in Excel
      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      // Download
      const link = document.createElement('a');
      link.href = url;
      link.download = `תלמידי_${className}_${new Date().toLocaleDateString('he-IL')}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`${students.length} תלמידים יוצאו בהצלחה`);
      setOpen(false);
    } catch (error) {
      console.error('Export error:', error);
      toast.error('שגיאה בייצוא התלמידים');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          ייצוא תלמידים
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileDown className="h-5 w-5" />
            ייצוא תלמידי כיתה
          </DialogTitle>
          <DialogDescription>
            בחר כיתה לייצוא קובץ CSV עם שם מלא, אימייל, סיסמה ומספר קבוצה.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>בחר כיתה</Label>
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger>
                <SelectValue placeholder="בחר כיתה לייצוא" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-sm text-muted-foreground">
            הקובץ יכלול: שם מלא, אימייל, סיסמה התחלתית ומספר קבוצה.
            ניתן לשלוח את הקובץ למורים לשיתוף עם התלמידים.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            ביטול
          </Button>
          <Button
            onClick={exportStudents}
            disabled={isExporting || !selectedClassId}
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
                מייצא...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 ml-2" />
                ייצא לקובץ
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
