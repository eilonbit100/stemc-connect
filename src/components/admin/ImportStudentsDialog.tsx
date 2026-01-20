import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { Upload, Loader2, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import * as XLSX from 'xlsx';

interface StudentRow {
  fullName: string;
  username: string;
  className: string;
  groupNumber?: string;
  status: 'pending' | 'success' | 'error';
  error?: string;
}

// Generate a random password
function generatePassword(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let password = '';
  for (let i = 0; i < 8; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password + '!';
}

// Parse CSV content
function parseCSV(content: string): { fullName: string; username: string; className: string; groupNumber?: string }[] {
  const lines = content.trim().split('\n');
  const students: { fullName: string; username: string; className: string; groupNumber?: string }[] = [];
  
  // Skip header if exists
  const startIndex = lines[0]?.toLowerCase().includes('username') || 
                     lines[0]?.toLowerCase().includes('שם משתמש') ||
                     lines[0]?.toLowerCase().includes('שם') ? 1 : 0;
  
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Split by comma or tab
    const parts = line.includes('\t') ? line.split('\t') : line.split(',');
    
    if (parts.length >= 3) {
      students.push({
        fullName: parts[0].trim().replace(/^["']|["']$/g, ''),
        username: parts[1].trim().replace(/^["']|["']$/g, '').toLowerCase(),
        className: parts[2].trim().replace(/^["']|["']$/g, ''),
        groupNumber: parts[3]?.trim().replace(/^["']|["']$/g, '') || undefined,
      });
    }
  }
  
  return students;
}

// Parse Excel content
function parseExcel(data: ArrayBuffer): { fullName: string; username: string; className: string; groupNumber?: string }[] {
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  
  // Convert to JSON array
  const jsonData = XLSX.utils.sheet_to_json<any>(worksheet, { header: 1 });
  
  if (jsonData.length === 0) return [];
  
  const students: { fullName: string; username: string; className: string; groupNumber?: string }[] = [];
  
  // Check if first row is header
  const firstRow = jsonData[0] as any[];
  const hasHeader = firstRow?.some(cell => 
    typeof cell === 'string' && (
      cell.toLowerCase().includes('username') || 
      cell.toLowerCase().includes('שם משתמש') ||
      cell.toLowerCase().includes('שם') ||
      cell.toLowerCase().includes('name')
    )
  );
  
  const startIndex = hasHeader ? 1 : 0;
  
  for (let i = startIndex; i < jsonData.length; i++) {
    const row = jsonData[i] as any[];
    if (!row || row.length < 3) continue;
    
    const fullName = String(row[0] || '').trim();
    const username = String(row[1] || '').trim().toLowerCase();
    const className = String(row[2] || '').trim();
    const groupNumber = row[3] ? String(row[3]).trim() : undefined;
    
    if (fullName && username && className) {
      students.push({ fullName, username, className, groupNumber });
    }
  }
  
  return students;
}

interface ImportStudentsDialogProps {
  existingClasses: { id: string; name: string }[];
}

export function ImportStudentsDialog({ existingClasses }: ImportStudentsDialogProps) {
  const [open, setOpen] = useState(false);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    
    if (isExcel) {
      // Parse Excel file
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = event.target?.result as ArrayBuffer;
          const parsed = parseExcel(data);
          
          if (parsed.length === 0) {
            toast.error('לא נמצאו תלמידים בקובץ', { 
              description: 'ודא שהפורמט נכון: שם מלא, שם משתמש, כיתה, קבוצה' 
            });
            return;
          }
          
          setStudents(parsed.map(s => ({ ...s, status: 'pending' as const })));
        } catch (error) {
          console.error('Error parsing Excel:', error);
          toast.error('שגיאה בקריאת הקובץ', { description: 'ודא שהקובץ תקין ונסה שוב' });
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // Parse CSV file
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const parsed = parseCSV(content);
        
        if (parsed.length === 0) {
          toast.error('לא נמצאו תלמידים בקובץ', { 
            description: 'ודא שהפורמט נכון: שם מלא, שם משתמש, כיתה, קבוצה' 
          });
          return;
        }
        
        setStudents(parsed.map(s => ({ ...s, status: 'pending' as const })));
      };
      reader.readAsText(file);
    }
  };

  const importStudents = async () => {
    if (students.length === 0) return;

    setIsImporting(true);
    setImportProgress({ current: 0, total: students.length });

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error('לא מחובר', { description: 'התחבר מחדש ונסה שוב' });
      setIsImporting(false);
      return;
    }

    // Get existing classes map
    const classMap = new Map(existingClasses.map(c => [c.name.toLowerCase(), c.id]));
    
    // Create missing classes first
    const newClassNames = [...new Set(students.map(s => s.className))]
      .filter(name => !classMap.has(name.toLowerCase()));
    
    for (const className of newClassNames) {
      const { data, error } = await supabase
        .from('classes')
        .insert({ name: className })
        .select()
        .single();
      
      if (data) {
        classMap.set(className.toLowerCase(), data.id);
      } else if (error) {
        console.error('Error creating class:', error);
      }
    }

    // Import students one by one
    const updatedStudents = [...students];
    
    for (let i = 0; i < students.length; i++) {
      const student = students[i];
      setImportProgress({ current: i + 1, total: students.length });

      try {
        const classId = classMap.get(student.className.toLowerCase());
        const password = generatePassword();

        const response = await supabase.functions.invoke('create-user', {
          body: {
            username: student.username,
            password,
            fullName: student.fullName,
            role: 'student',
            classId,
            groupNumber: student.groupNumber ? parseInt(student.groupNumber) : undefined,
          },
        });

        if (response.error || response.data?.error) {
          updatedStudents[i] = {
            ...student,
            status: 'error',
            error: response.data?.error || response.error?.message || 'שגיאה לא ידועה',
          };
        } else {
          updatedStudents[i] = { ...student, status: 'success' };
        }
      } catch (error) {
        updatedStudents[i] = {
          ...student,
          status: 'error',
          error: error instanceof Error ? error.message : 'שגיאה לא ידועה',
        };
      }

      setStudents([...updatedStudents]);
    }

    setIsImporting(false);
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    queryClient.invalidateQueries({ queryKey: ['classes'] });

    const successCount = updatedStudents.filter(s => s.status === 'success').length;
    const errorCount = updatedStudents.filter(s => s.status === 'error').length;

    if (errorCount === 0) {
      toast.success(`${successCount} תלמידים יובאו בהצלחה!`, { 
        description: 'התלמידים נוספו למערכת' 
      });
    } else {
      toast.warning(`${successCount} יובאו, ${errorCount} נכשלו`, { 
        description: 'בדוק את הטבלה לפרטי השגיאות' 
      });
    }
  };

  const resetDialog = () => {
    setStudents([]);
    setImportProgress({ current: 0, total: 0 });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetDialog();
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Upload className="h-4 w-4" />
          ייבוא תלמידים
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            ייבוא תלמידים מקובץ
          </DialogTitle>
          <DialogDescription>
            העלה קובץ CSV או Excel עם ארבע עמודות: שם מלא, שם משתמש, כיתה, קבוצה. הסיסמה תיווצר אוטומטית.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {students.length === 0 ? (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <p className="font-medium mb-2">פורמט הקובץ (CSV או Excel):</p>
                  <code className="text-sm bg-muted px-2 py-1 rounded block" dir="ltr">
                    שם מלא | שם משתמש | כיתה | קבוצה<br/>
                    ישראל ישראלי | israel.israeli | ח-1 | 101<br/>
                    דני כהן | dani.cohen | ח-1 | 102
                  </code>
                  <p className="mt-2 text-sm">
                    כיתות שלא קיימות ייווצרו אוטומטית. ניתן להעלות קבצי CSV, TXT או Excel (xlsx, xls).
                  </p>
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label>בחר קובץ CSV או Excel</Label>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt,.xlsx,.xls"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {students.length} תלמידים נמצאו בקובץ
                </span>
                {isImporting && (
                  <span className="text-sm text-primary">
                    מייבא {importProgress.current}/{importProgress.total}...
                  </span>
                )}
              </div>

              <ScrollArea className="h-[300px] border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">שם מלא</TableHead>
                      <TableHead className="text-right">שם משתמש</TableHead>
                      <TableHead className="text-right">כיתה</TableHead>
                      <TableHead className="text-right">קבוצה</TableHead>
                      <TableHead className="text-right w-24">סטטוס</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student, index) => (
                      <TableRow key={index}>
                        <TableCell>{student.fullName}</TableCell>
                        <TableCell dir="ltr" className="text-right">
                          <code className="text-sm">{student.username}</code>
                        </TableCell>
                        <TableCell>{student.className}</TableCell>
                        <TableCell>{student.groupNumber || '-'}</TableCell>
                        <TableCell>
                          {student.status === 'pending' && (
                            <Badge variant="outline">ממתין</Badge>
                          )}
                          {student.status === 'success' && (
                            <Badge variant="default" className="bg-green-600">
                              <CheckCircle2 className="h-3 w-3 ml-1" />
                              נוצר
                            </Badge>
                          )}
                          {student.status === 'error' && (
                            <Badge variant="destructive" title={student.error}>
                              <AlertCircle className="h-3 w-3 ml-1" />
                              שגיאה
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (students.length > 0 && students.some(s => s.status === 'pending')) {
                resetDialog();
              } else {
                setOpen(false);
              }
            }}
          >
            {students.length > 0 && students.some(s => s.status === 'pending') ? 'נקה' : 'סגור'}
          </Button>
          {students.length > 0 && students.some(s => s.status === 'pending') && (
            <Button
              onClick={importStudents}
              disabled={isImporting}
            >
              {isImporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  מייבא...
                </>
              ) : (
                `ייבא ${students.length} תלמידים`
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}