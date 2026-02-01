
# תכנית: הוספת אפשרות שינוי סיסמה למנהלים

## סקירה כללית
נוסיף למנהלים אפשרות לשנות את הסיסמה של תלמידים ומורים בדף "ניהול משתמשים". האפשרות תופיע בתפריט הפעולות של כל משתמש.

## שלבי הביצוע

### שלב 1: יצירת Edge Function חדש
יצירת פונקציה `reset-user-password` שתשמש לאיפוס סיסמת משתמש:

```text
supabase/functions/reset-user-password/index.ts
```

הפונקציה תכלול:
- אימות שהמשתמש הקורא הוא מנהל (admin)
- קבלת userId וסיסמה חדשה
- עדכון הסיסמה באמצעות Supabase Admin API
- עדכון טבלת user_credentials עם הסיסמה החדשה
- בדיקות אבטחה מלאות

### שלב 2: הוספת Hook ב-useUsers.ts
הוספת mutation חדש לקריאה לפונקציה:

```typescript
export function useResetUserPassword() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, newPassword }) => {
      // קריאה ל-edge function
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('הסיסמה עודכנה בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון הסיסמה');
    }
  });
}
```

### שלב 3: יצירת דיאלוג שינוי סיסמה
יצירת קומפוננטה `ResetPasswordDialog`:

```text
src/components/admin/ResetPasswordDialog.tsx
```

הדיאלוג יכלול:
- שדה סיסמה חדשה עם אפשרות לראות/להסתיר
- כפתור ליצירת סיסמה אקראית
- כפתור העתקה ללוח
- ולידציה (מינימום 6 תווים)
- אזהרה שהפעולה תשנה את הסיסמה לצמיתות

### שלב 4: עדכון UserManagementPage.tsx
הוספת אופציה לתפריט הפעולות:

**לתלמידים (בטבלה ובכרטיסים):**
```typescript
<DropdownMenuItem onClick={() => openPasswordDialog(student)}>
  <Key className="h-4 w-4 ml-2" />
  שנה סיסמה
</DropdownMenuItem>
```

**למורים ומנהלים (בטבלה ובכרטיסים):**
```typescript
<DropdownMenuItem onClick={() => openPasswordDialog(teacher)}>
  <Key className="h-4 w-4 ml-2" />
  שנה סיסמה
</DropdownMenuItem>
```

### שלב 5: עדכון MobileUserCard.tsx
הוספת אותה אפשרות לתפריטים המובייליים:
- MobileStudentCard - הוספת "שנה סיסמה" לתפריט
- MobileTeacherCard - הוספת "שנה סיסמה" לתפריט

## עיצוב הדיאלוג

```text
┌─────────────────────────────────────────┐
│         שינוי סיסמה - {שם משתמש}         │
│─────────────────────────────────────────│
│                                         │
│  סיסמה חדשה:                            │
│  ┌────────────────────────────┐ [👁️]    │
│  │ ●●●●●●●●                   │         │
│  └────────────────────────────┘         │
│                                         │
│  [🎲 צור סיסמה אקראית]  [📋 העתק]      │
│                                         │
│  ⚠️ הסיסמה החדשה תחליף את הסיסמה       │
│     הנוכחית לצמיתות                     │
│                                         │
│         [ביטול]  [שמור סיסמה]           │
└─────────────────────────────────────────┘
```

## פרטים טכניים

### מבנה ה-Edge Function
```typescript
// reset-user-password/index.ts
Deno.serve(async (req) => {
  // CORS handling
  // Auth verification - must be admin
  // Parse body: { userId, newPassword }
  // Validate password (min 6 chars)
  // Update auth.users via admin API
  // Update user_credentials table
  // Return success/error
});
```

### אבטחה
- רק מנהלים יכולים לשנות סיסמאות
- בדיקת token בכל קריאה
- לא ניתן לשנות את הסיסמה של עצמך (למניעת טעויות)
- הסיסמה נשמרת גם ב-user_credentials לצפייה עתידית

### יצירת סיסמה אקראית
```typescript
function generateRandomPassword(): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  let password = '';
  for (let i = 0; i < 8; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}
```

## קבצים שישתנו

| קובץ | שינוי |
|------|-------|
| `supabase/functions/reset-user-password/index.ts` | יצירה חדשה |
| `src/hooks/useUsers.ts` | הוספת useResetUserPassword |
| `src/components/admin/ResetPasswordDialog.tsx` | יצירה חדשה |
| `src/pages/admin/UserManagementPage.tsx` | הוספת דיאלוג וקריאות |
| `src/components/admin/MobileUserCard.tsx` | הוספת אופציה לתפריט |
