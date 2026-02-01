
# תכנית: הוספת אפשרות "איפוס שאלות" לכיתת דמה כנס

## סקירה כללית
נוסיף למנהלים אפשרות לאפס את כל התשובות של קבוצה בכיתת "דמה כנס". האפשרות תופיע בתפריט שלוש הנקודות של כל תלמיד בכיתה זו, ותאפס את התשובות של כל חברי הקבוצה שלו.

זה יאפשר הדגמה נקייה של המערכת לקבוצות שונות בכנס.

## מה נמחק באיפוס
- כל התשובות (answers) של כל חברי הקבוצה באותה כיתה
- כל הקבצים המצורפים (answer_files) של אותן תשובות
- הקבצים ב-Storage של Supabase

## שלבי הביצוע

### שלב 1: יצירת Edge Function
יצירת פונקציה `reset-group-answers`:

```text
supabase/functions/reset-group-answers/index.ts
```

הפונקציה תכלול:
- אימות שהמשתמש הקורא הוא מנהל (admin)
- קבלת classId ו-groupNumber
- מציאת כל המשתמשים בקבוצה
- מחיקת קבצים מ-Storage
- מחיקת רשומות answer_files
- מחיקת רשומות answers
- החזרת מספר הרשומות שנמחקו

### שלב 2: הוספת Hook ב-useUsers.ts
הוספת mutation חדש:

```typescript
export function useResetGroupAnswers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ classId, groupNumber }) => {
      // קריאה ל-edge function
    },
    onSuccess: (data) => {
      toast.success(`נמחקו ${data.deletedCount} תשובות בהצלחה`);
    },
    onError: (error) => {
      toast.error('שגיאה באיפוס השאלות');
    }
  });
}
```

### שלב 3: יצירת דיאלוג אישור
יצירת קומפוננטה `ResetGroupAnswersDialog`:

```text
src/components/admin/ResetGroupAnswersDialog.tsx
```

הדיאלוג יכלול:
- אזהרה ברורה שהפעולה בלתי הפיכה
- מידע על מספר הקבוצה והכיתה
- כפתורי אישור וביטול

### שלב 4: עדכון UserManagementPage.tsx
הוספת אופציה לתפריט **רק לתלמידים בכיתת "דמה כנס"**:

```typescript
{isDemoClass && student.group_number && (
  <DropdownMenuItem onClick={() => openResetDialog(student)}>
    <RotateCcw className="h-4 w-4 ml-2" />
    איפוס שאלות הקבוצה
  </DropdownMenuItem>
)}
```

### שלב 5: עדכון MobileUserCard.tsx
הוספת אותה אפשרות לתפריט המובייל:
- הוספת prop חדש `onResetGroupAnswers`
- הוספת אופציה לתפריט כאשר זה כיתת דמה

## עיצוב הדיאלוג

```text
┌─────────────────────────────────────────┐
│      ⚠️ איפוס שאלות קבוצה {מספר}       │
│─────────────────────────────────────────│
│                                         │
│  פעולה זו תמחק את כל התשובות של         │
│  קבוצה 501 בכיתת "דמה כנס":            │
│                                         │
│  • כל התשובות שהוגשו                    │
│  • כל הקבצים המצורפים                   │
│  • טיוטות שלא הוגשו                     │
│                                         │
│  ⚠️ הפעולה בלתי הפיכה!                  │
│                                         │
│         [ביטול]  [אפס שאלות]            │
└─────────────────────────────────────────┘
```

## פרטים טכניים

### מבנה ה-Edge Function
```typescript
Deno.serve(async (req) => {
  // CORS handling
  // Auth verification - must be admin
  // Parse body: { classId, groupNumber }
  
  // Find all students in the group
  const { data: students } = await supabaseAdmin
    .from('profiles')
    .select('user_id')
    .eq('class_id', classId)
    .eq('group_number', groupNumber);
  
  const studentIds = students.map(s => s.user_id);
  
  // Get answer IDs to delete
  const { data: answers } = await supabaseAdmin
    .from('answers')
    .select('id')
    .in('student_id', studentIds);
  
  // Get files to delete from storage
  const { data: files } = await supabaseAdmin
    .from('answer_files')
    .select('file_url')
    .in('answer_id', answers.map(a => a.id));
  
  // Delete files from storage
  await supabaseAdmin.storage
    .from('submissions')
    .remove(files.map(f => f.file_url));
  
  // Delete answer_files
  await supabaseAdmin
    .from('answer_files')
    .delete()
    .in('answer_id', answers.map(a => a.id));
  
  // Delete answers
  await supabaseAdmin
    .from('answers')
    .delete()
    .in('student_id', studentIds);
  
  return { deletedCount: answers.length };
});
```

### אבטחה
- רק מנהלים יכולים לבצע איפוס
- בדיקת token בכל קריאה
- האפשרות מוצגת רק בכיתת "דמה כנס"
- דיאלוג אישור מונע טעויות

### זיהוי כיתת "דמה כנס"
```typescript
const DEMO_CLASS_NAME = 'דמה כנס';
const isDemoClass = className === DEMO_CLASS_NAME;
```

## קבצים שישתנו

| קובץ | שינוי |
|------|-------|
| `supabase/functions/reset-group-answers/index.ts` | יצירה חדשה |
| `src/hooks/useUsers.ts` | הוספת useResetGroupAnswers |
| `src/components/admin/ResetGroupAnswersDialog.tsx` | יצירה חדשה |
| `src/pages/admin/UserManagementPage.tsx` | הוספת דיאלוג ואופציה בתפריט |
| `src/components/admin/MobileUserCard.tsx` | הוספת אופציה לתפריט מובייל |
