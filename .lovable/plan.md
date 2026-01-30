

## סקירת הבעיה

נמצא באג קריטי שגורם לתשובות תלמידים להימחק לאחר זמן מה. הבעיה מתרחשת בשל הלוגיקה הבאה:

### שורש הבעיה

כאשר תלמידים נמצאים בקבוצה, מדיניות ה-RLS (Row Level Security) מאפשרת להם לראות את התשובות של חברי הקבוצה שלהם. הקוד טוען את כל התשובות של חברי הקבוצה ומאתחל את שדה הטקסט המקומי (`answers` state) מכל התשובות **בלי לסנן לפי המשתמש הנוכחי**.

**תרחיש לדוגמה:**
1. תלמיד א' כותב תשובה "התשובה שלי"
2. ה-query מתרענן (למשל אחרי שמירה אוטומטית)
3. הנתונים שחוזרים מכילים: `[{תלמיד_א: "התשובה שלי"}, {תלמיד_ב: ""}]`
4. הלולאה מעדכנת: `answers[questionId] = "התשובה שלי"`, ואז `answers[questionId] = ""`
5. **תוצאה:** התשובה של תלמיד א' הוחלפה במחרוזת ריקה

### קבצים מעורבים
- `src/components/student/TaskGroupQuestionView.tsx` - שורות 100-107
- `src/hooks/useAnswers.ts` - הפונקציה `useTaskGroupAnswers`

---

## הפתרון המוצע

### 1. סינון התשובות לפי המשתמש הנוכחי

עדכון ה-`useEffect` ב-`TaskGroupQuestionView.tsx` כך שיאתחל את ה-state רק מהתשובות של המשתמש הנוכחי:

```text
// לפני:
useEffect(() => {
  const initialAnswers: Record<string, string> = {};
  existingAnswers.forEach(answer => {
    initialAnswers[answer.question_id] = answer.student_note || '';
  });
  setAnswers(initialAnswers);
}, [existingAnswers]);

// אחרי:
useEffect(() => {
  const initialAnswers: Record<string, string> = {};
  existingAnswers
    .filter(answer => answer.student_id === user?.id)
    .forEach(answer => {
      initialAnswers[answer.question_id] = answer.student_note || '';
    });
  setAnswers(initialAnswers);
}, [existingAnswers, user?.id]);
```

### 2. עדכון הפונקציה `getExistingAnswer`

גם הפונקציה `getExistingAnswer` צריכה להחזיר רק את התשובה של המשתמש הנוכחי:

```text
// לפני:
const getExistingAnswer = (questionId: string): AnswerWithFiles | undefined => {
  return existingAnswers.find(a => a.question_id === questionId);
};

// אחרי:
const getExistingAnswer = (questionId: string): AnswerWithFiles | undefined => {
  return existingAnswers.find(
    a => a.question_id === questionId && a.student_id === user?.id
  );
};
```

### 3. הוספת גישה ל-user בקומפוננטה

יש להוסיף את ה-hook `useAuth` לקומפוננטה:

```text
import { useAuth } from '@/hooks/useAuth';

// בתוך הקומפוננטה:
const { user } = useAuth();
```

### 4. בדיקה דומה ב-`SubmissionForm.tsx` (אם רלוונטי)

יש לבדוק אם אותה בעיה קיימת גם ב-`SubmissionForm.tsx`. מעיון בקוד נראה שהוא משתמש ב-`useTaskAnswers` שמסנן לפי `student_id = user.id` ישירות ב-query, כך שהבעיה לא אמורה להתקיים שם.

---

## פרטים טכניים

### שינויים בקבצים

**קובץ: `src/components/student/TaskGroupQuestionView.tsx`**

1. **הוספת import:**
   ```typescript
   import { useAuth } from '@/hooks/useAuth';
   ```

2. **הוספת hook בתוך הקומפוננטה (אחרי שורה 87):**
   ```typescript
   const { user } = useAuth();
   ```

3. **עדכון ה-useEffect (שורות 101-107):**
   - סינון התשובות לפי `student_id === user?.id`
   - הוספת `user?.id` ל-dependency array

4. **עדכון `getExistingAnswer` (שורות 109-111):**
   - הוספת תנאי `student_id === user?.id` לחיפוש

### מדוע לא לשנות את ה-hook `useTaskGroupAnswers`?

ה-hook מחזיר את כל תשובות חברי הקבוצה בכוונה - זה נדרש עבור:
- חישוב התקדמות הקבוצה
- הצגת סטטיסטיקות צוותיות
- תכונות עתידיות של שיתוף פעולה

הפתרון הנכון הוא לסנן **בשכבת ה-UI** את מה שמוצג/עורך, לא להגביל את הנתונים שזמינים.

---

## בדיקות מומלצות

לאחר יישום התיקון:
1. תלמיד כותב תשובה ומחכה 3 שניות (זמן auto-save)
2. רענון הדף - התשובה צריכה להישמר
3. פתיחה מדפדפן אחר עם תלמיד מאותה קבוצה
4. וידוא שתשובות לא מתערבבות בין חברי קבוצה

