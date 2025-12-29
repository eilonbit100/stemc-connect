import { useState } from 'react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { UserPlus, Loader2 } from 'lucide-react';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

interface CreateUserDialogProps {
  classes: { id: string; name: string }[];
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

export function CreateUserDialog({ classes }: CreateUserDialogProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<AppRole>('student');
  const [classId, setClassId] = useState<string>('');
  const [groupNumber, setGroupNumber] = useState<string>('');

  const queryClient = useQueryClient();

  const createUserMutation = useMutation({
    mutationFn: async (userData: {
      email: string;
      password: string;
      fullName: string;
      role: AppRole;
      classId?: string;
      groupNumber?: number;
    }) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('לא מחובר');

      const response = await supabase.functions.invoke('create-user', {
        body: userData,
      });

      if (response.error) {
        throw new Error(response.error.message || 'שגיאה ביצירת המשתמש');
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('המשתמש נוצר בהצלחה!');
      resetForm();
      setOpen(false);
    },
    onError: (error: Error) => {
      console.error('Create user error:', error);
      if (error.message.includes('already registered') || error.message.includes('already been registered')) {
        toast.error('כתובת האימייל כבר רשומה במערכת');
      } else {
        toast.error(error.message || 'שגיאה ביצירת המשתמש');
      }
    },
  });

  const resetForm = () => {
    setEmail('');
    setFullName('');
    setRole('student');
    setClassId('');
    setGroupNumber('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !fullName) {
      toast.error('נא למלא את כל השדות הנדרשים');
      return;
    }

    // Auto-generate password
    const password = generatePassword();

    createUserMutation.mutate({
      email,
      password,
      fullName,
      role,
      classId: classId && classId !== 'none' ? classId : undefined,
      groupNumber: groupNumber ? parseInt(groupNumber) : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetForm();
    }}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="h-4 w-4" />
          הוסף משתמש
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>יצירת משתמש חדש</DialogTitle>
          <DialogDescription>
            הזן את פרטי המשתמש החדש. הסיסמה תיווצר אוטומטית ותוצג בטבלה.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">שם מלא *</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="ישראל ישראלי"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">אימייל *</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              dir="ltr"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">תפקיד</Label>
            <Select value={role} onValueChange={(val) => setRole(val as AppRole)}>
              <SelectTrigger>
                <SelectValue placeholder="בחר תפקיד" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="student">תלמיד</SelectItem>
                <SelectItem value="teacher">מורה</SelectItem>
                <SelectItem value="admin">מנהל</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(role === 'student' || role === 'teacher') && (
            <div className="space-y-2">
              <Label htmlFor="classId">כיתה</Label>
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger>
                  <SelectValue placeholder="בחר כיתה" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ללא כיתה</SelectItem>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {role === 'student' && (
            <div className="space-y-2">
              <Label htmlFor="groupNumber">מספר קבוצה</Label>
              <Select value={groupNumber} onValueChange={setGroupNumber}>
                <SelectTrigger>
                  <SelectValue placeholder="בחר קבוצה (לא חובה)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ללא קבוצה</SelectItem>
                  <SelectItem value="1">קבוצה 1</SelectItem>
                  <SelectItem value="2">קבוצה 2</SelectItem>
                  <SelectItem value="3">קבוצה 3</SelectItem>
                  <SelectItem value="4">קבוצה 4</SelectItem>
                  <SelectItem value="5">קבוצה 5</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              ביטול
            </Button>
            <Button
              type="submit"
              disabled={createUserMutation.isPending}
            >
              {createUserMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  יוצר...
                </>
              ) : (
                'צור משתמש'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
