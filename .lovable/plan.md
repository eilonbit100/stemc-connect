

## הוספת אישור לפני התנתקות

### סקירה

כרגע כפתור ההתנתקות מתנתק מיד בלי לשאול את המשתמש. נוסיף חלון אישור שישאל "האם אתה בטוח שברצונך להתנתק?" לפני ביצוע ההתנתקות.

### מיקומי כפתור ההתנתקות

כפתור ההתנתקות קיים ב-4 קבצים:
1. **StudentLayout.tsx** - כל דפי התלמידים
2. **TeacherDashboard.tsx** - דשבורד מורים ומנהלים
3. **AdminDashboard.tsx** - דשבורד מנהל ישן
4. **UserManagementPage.tsx** - דף ניהול משתמשים

### פתרון מומלץ: קומפוננטת LogoutButton

ליצור קומפוננטה נפרדת `LogoutConfirmDialog` שתכלול את כל הלוגיקה, ולהשתמש בה בכל המקומות.

---

## שינויים נדרשים

### 1. יצירת קומפוננטה חדשה

**קובץ חדש: `src/components/shared/LogoutConfirmDialog.tsx`**

```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/hooks/useAuth';

interface LogoutConfirmDialogProps {
  variant?: 'icon' | 'button' | 'full';
  className?: string;
  redirectTo?: string;
}

export function LogoutConfirmDialog({ 
  variant = 'button', 
  className,
  redirectTo = '/auth'
}: LogoutConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate(redirectTo, { replace: true });
  };

  return (
    <>
      {/* כפתור לפי סוג */}
      {variant === 'icon' && (
        <Button variant="ghost" size="icon" className={className} onClick={() => setOpen(true)}>
          <LogOut className="h-5 w-5" />
        </Button>
      )}
      
      {variant === 'button' && (
        <Button variant="ghost" size="sm" className={className} onClick={() => setOpen(true)}>
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline mr-2">התנתק</span>
        </Button>
      )}

      {variant === 'full' && (
        <Button variant="ghost" size="icon" className={className} onClick={() => setOpen(true)}>
          <LogOut className="h-4 w-4" />
          <span className="hidden xs:inline mr-2">התנתק</span>
        </Button>
      )}

      {/* דיאלוג אישור */}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <LogOut className="h-5 w-5" />
              התנתקות מהמערכת
            </AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              האם אתה בטוח שברצונך להתנתק?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={handleSignOut}>
              התנתק
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
```

### 2. עדכון StudentLayout.tsx

החלפת כפתור ההתנתקות בקומפוננטה החדשה:

```typescript
// הוספת import
import { LogoutConfirmDialog } from '@/components/shared/LogoutConfirmDialog';

// החלפת הכפתור (שורה 85-88)
// לפני:
<Button variant="ghost" size="icon" className="..." onClick={handleSignOut}>
  <LogOut className="h-4 w-4" />
  <span className="hidden xs:inline mr-2">התנתק</span>
</Button>

// אחרי:
<LogoutConfirmDialog 
  variant="full" 
  className="h-8 w-8 xs:h-9 xs:w-auto xs:px-3" 
/>
```

### 3. עדכון TeacherDashboard.tsx

```typescript
// הוספת import
import { LogoutConfirmDialog } from '@/components/shared/LogoutConfirmDialog';

// החלפת הכפתור (שורה 152-155)
<LogoutConfirmDialog 
  variant="button" 
  className="h-8 xs:h-9 px-2 xs:px-3" 
/>
```

### 4. עדכון AdminDashboard.tsx

```typescript
// הוספת import
import { LogoutConfirmDialog } from '@/components/shared/LogoutConfirmDialog';

// החלפת הכפתור (שורה 78-85)
<LogoutConfirmDialog 
  variant="icon" 
  className="text-muted-foreground hover:text-foreground"
  redirectTo="/"
/>
```

### 5. עדכון UserManagementPage.tsx

```typescript
// הוספת import
import { LogoutConfirmDialog } from '@/components/shared/LogoutConfirmDialog';

// החלפת הכפתור (שורה 546-548)
<LogoutConfirmDialog 
  variant="icon" 
  className="h-8 w-8 sm:h-10 sm:w-10" 
/>
```

---

## תוצאה צפויה

1. לחיצה על "התנתק" תפתח חלון אישור
2. החלון יציג: "האם אתה בטוח שברצונך להתנתק?"
3. שני כפתורים: "התנתק" ו"ביטול"
4. לחיצה על "ביטול" סוגרת את החלון בלי לעשות כלום
5. לחיצה על "התנתק" מבצעת התנתקות ומעבירה לדף ההתחברות

