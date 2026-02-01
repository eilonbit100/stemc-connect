import { useState } from 'react';
import type React from 'react';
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
import { isInvalidSessionError } from '@/lib/authErrors';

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
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<AppRole>('student');
  const [classId, setClassId] = useState<string>('');
  const [groupNumber, setGroupNumber] = useState<string>('');
  const [usernameError, setUsernameError] = useState('');

  const queryClient = useQueryClient();

  const handleCreateUserErrorMessage = (message: string) => {
    const normalized = message || 'שגיאה ביצירת המשתמש';

    if (isInvalidSessionError(normalized)) {
      toast.error('הסשן פג תוקף', {
        description: 'אתה מתנתק ותצטרך להתחבר מחדש',
      });
      setTimeout(async () => {
        await supabase.auth.signOut();
        window.location.href = '/auth';
      }, 1500);
      return;
    }

    if (normalized.includes('כבר קיים')) {
      toast.error('שם המשתמש כבר קיים במערכת', {
        description: 'נסה שם משתמש אחר',
      });
      return;
    }

    if (normalized.includes('הרשאה') || normalized.includes('מנהלים')) {
      toast.error(normalized, {
        description: 'נדרשת הרשאת מנהל לביצוע פעולה זו',
      });
      return;
    }

    if (normalized.includes('שדות חובה') || normalized.includes('תקין')) {
      toast.error(normalized);
      return;
    }

    if (normalized.includes('שרת')) {
      toast.error(normalized, {
        description: 'אם הבעיה נמשכת, פנה לתמיכה',
      });
      return;
    }

    toast.error(normalized);
  };

  type CreateUserResult =
    | { ok: true; data: unknown }
    | { ok: false; error: string };

  const createUserMutation = useMutation({
    mutationFn: async (userData: {
      username: string;
      password: string;
      fullName: string;
      role: AppRole;
      classId?: string;
      groupNumber?: number;
    }): Promise<CreateUserResult> => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return { ok: false, error: 'לא מחובר' };

        const response = await supabase.functions.invoke('create-user', {
          body: userData,
        });

        // Extract error message from various possible locations
        let errorMessage: string | null = null;

        // Case 1: error returned in data
        if (response.data && typeof response.data === 'object' && 'error' in response.data) {
          const maybeError = (response.data as { error?: unknown }).error;
          if (typeof maybeError === 'string' && maybeError.trim()) {
            errorMessage = maybeError;
          }
        }

        // Case 2: non-2xx response: error context body contains JSON { error: ... }
        if (response.error) {
          const contextBody = (response.error as unknown as { context?: { body?: string } })?.context?.body;
          if (contextBody) {
            try {
              const parsed = JSON.parse(contextBody);
              if (parsed?.error && typeof parsed.error === 'string') {
                errorMessage = parsed.error;
              }
            } catch {
              errorMessage = contextBody;
            }
          }

          if (!errorMessage) {
            errorMessage = response.error.message || 'שגיאה ביצירת המשתמש';
          }
        }

        if (errorMessage) {
          return { ok: false, error: errorMessage };
        }

        return { ok: true, data: response.data };
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'שגיאה ביצירת המשתמש';
        return { ok: false, error: msg };
      }
    },
    onSuccess: (result: CreateUserResult) => {
      if (result.ok === false) {
        handleCreateUserErrorMessage(result.error);
        return;
      }

      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('המשתמש נוצר בהצלחה!');
      resetForm();
      setOpen(false);
    },
    onError: (error: Error) => {
      // Safety net: we try not to throw from mutationFn anymore.
      console.warn('Create user unexpected error:', error);
      handleCreateUserErrorMessage(error.message || 'שגיאה ביצירת המשתמש');
    },
  });

  const resetForm = () => {
    setUsername('');
    setFullName('');
    setRole('student');
    setClassId('');
    setGroupNumber('');
    setUsernameError('');
  };

  const validateUsername = (value: string) => {
    const usernameRegex = /^[a-z0-9.]+$/;
    if (!value) {
      setUsernameError('שם משתמש הוא שדה חובה');
      return false;
    }
    if (!usernameRegex.test(value)) {
      setUsernameError('שם משתמש יכול להכיל רק אותיות אנגליות קטנות, מספרים ונקודות');
      return false;
    }
    setUsernameError('');
    return true;
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toLowerCase();
    setUsername(value);
    if (value) {
      validateUsername(value);
    } else {
      setUsernameError('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateUsername(username) || !fullName) {
      if (!fullName) {
        toast.error('נא למלא את כל השדות הנדרשים');
      }
      return;
    }

    // Auto-generate password
    const password = generatePassword();

    createUserMutation.mutate({
      username,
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
      <DialogContent className="w-[95vw] max-w-md max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>יצירת משתמש חדש</DialogTitle>
          <DialogDescription>
            הזן את פרטי המשתמש החדש. הסיסמה תיווצר אוטומטית ותוצג בטבלה.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">שם מלא (בעברית) *</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="ישראל ישראלי"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">שם משתמש (באנגלית) *</Label>
            <Input
              id="username"
              value={username}
              onChange={handleUsernameChange}
              placeholder="israel.israeli"
              dir="ltr"
              required
            />
            {usernameError && (
              <p className="text-sm text-destructive">{usernameError}</p>
            )}
            <p className="text-xs text-muted-foreground">
              לדוגמה: eilon.barak - אותיות קטנות באנגלית, מספרים ונקודות בלבד
            </p>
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
              <Input
                id="groupNumber"
                type="number"
                min={100}
                max={999}
                value={groupNumber}
                onChange={(e) => setGroupNumber(e.target.value)}
                placeholder="לדוגמה: 101"
                className="w-full"
              />
            </div>
          )}

          <div className="p-3 bg-muted rounded-lg text-sm text-muted-foreground">
            💡 הסיסמה תיווצר אוטומטית ותוצג בטבלת המשתמשים
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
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