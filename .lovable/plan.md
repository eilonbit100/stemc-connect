

# שיתוף תשובות ברמת הקבוצה - כאשר חבר אחד שולח, כולם מקבלים

## סקירה

כרגע כל תלמיד יוצר תשובה נפרדת משלו. הדרישה: כאשר חבר קבוצה אחד שולח תשובה, התשובה תירשם **לכל חברי הקבוצה** כמוגשת.

## מצב נוכחי לעומת דרוש

| היבט | מצב נוכחי | מצב דרוש |
|------|-----------|----------|
| שמירת תשובה | כל תלמיד שומר לעצמו | כל תלמיד שומר לעצמו (ללא שינוי) |
| **שליחת תשובה** | נשלח רק עבור התלמיד ששלח | **נשלח עבור כל חברי הקבוצה** |
| הצגת תוכן | רואים תשובות של חברי קבוצה | ללא שינוי |
| התקדמות | מבוססת על תשובות קבוצה | ללא שינוי (כבר עובד) |

## הפתרון

### גישה: Database Trigger

כאשר תשובה עוברת לסטטוס `submitted`, trigger בדאטאבייס יעבור על כל חברי הקבוצה ויעדכן/יצור להם תשובות זהות עם אותו תוכן וסטטוס.

### יתרונות הגישה
- אטומיות - כל העדכונים מתבצעים בטרנזקציה אחת
- אין צורך בשינויים מרובים ב-Frontend
- עובד גם אם התלמיד משתמש במכשירים שונים
- עקביות מובטחת

## שינויים

| פעולה | סוג | תיאור |
|-------|-----|-------|
| יצירת פונקציה | Database | `sync_answer_to_group_members()` - מסנכרנת תשובה לכל חברי הקבוצה |
| יצירת Trigger | Database | מופעל כאשר `status` משתנה ל-`submitted` |
| עדכון | `useAnswers.ts` | invalidate קוארי לאחר submit כדי לרענן UI |

## פרטים טכניים

### 1. פונקציית סנכרון (Database Function)

```sql
CREATE OR REPLACE FUNCTION sync_answer_to_group_members()
RETURNS TRIGGER AS $$
DECLARE
  member_id uuid;
  submitter_class_id uuid;
  submitter_group_number integer;
BEGIN
  -- Only trigger when status changes to 'submitted'
  IF NEW.status = 'submitted' AND (OLD.status IS NULL OR OLD.status != 'submitted') THEN
    
    -- Get the submitter's class and group
    SELECT class_id, group_number 
    INTO submitter_class_id, submitter_group_number
    FROM profiles 
    WHERE user_id = NEW.student_id;
    
    -- Only proceed if the submitter is in a group
    IF submitter_group_number IS NOT NULL AND submitter_class_id IS NOT NULL THEN
      
      -- Loop through all group members (excluding the submitter)
      FOR member_id IN 
        SELECT user_id 
        FROM profiles 
        WHERE class_id = submitter_class_id 
          AND group_number = submitter_group_number 
          AND is_active = true 
          AND user_id != NEW.student_id
      LOOP
        -- Insert or update answer for this group member
        INSERT INTO answers (
          student_id,
          question_id,
          task_id,
          task_group_id,
          student_note,
          status,
          submitted_at
        ) VALUES (
          member_id,
          NEW.question_id,
          NEW.task_id,
          NEW.task_group_id,
          NEW.student_note,
          'submitted',
          NEW.submitted_at
        )
        ON CONFLICT (student_id, question_id) 
        DO UPDATE SET
          student_note = EXCLUDED.student_note,
          status = 'submitted',
          submitted_at = EXCLUDED.submitted_at,
          updated_at = now()
        WHERE answers.status IN ('draft', 'returned');
        -- Don't overwrite if already submitted/approved
        
      END LOOP;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 2. יצירת Trigger

```sql
CREATE TRIGGER sync_answer_to_group_trigger
  AFTER UPDATE OF status ON answers
  FOR EACH ROW
  WHEN (NEW.status = 'submitted' AND OLD.status != 'submitted')
  EXECUTE FUNCTION sync_answer_to_group_members();

-- Also trigger on INSERT with submitted status
CREATE TRIGGER sync_answer_to_group_on_insert_trigger
  AFTER INSERT ON answers
  FOR EACH ROW
  WHEN (NEW.status = 'submitted')
  EXECUTE FUNCTION sync_answer_to_group_members();
```

### 3. הוספת UNIQUE CONSTRAINT (אם לא קיים)

```sql
-- Ensure unique combination of student_id and question_id
ALTER TABLE answers 
ADD CONSTRAINT answers_student_question_unique 
UNIQUE (student_id, question_id);
```

### 4. עדכון Frontend (אופציונלי - לשיפור UX)

הוספת הודעה ל-UI שמסבירה שהתשובה נשלחה עבור כל הקבוצה:

```typescript
// בקובץ TaskGroupQuestionView.tsx ו-SubmissionForm.tsx
toast.success('התשובה נשלחה בהצלחה', { 
  description: 'התשובה נשמרה עבור כל חברי הקבוצה' 
});
```

## זרימת העבודה

```text
תלמיד A לוחץ "שלח"
         ↓
    answers.status = 'submitted'
         ↓
    Trigger מופעל
         ↓
    ┌────────────────────────────────────┐
    │ לכל חבר בקבוצה (B, C, D...):       │
    │   • אם אין תשובה - יוצר חדשה       │
    │   • אם יש טיוטה - מעדכן לsubmitted │
    │   • אם כבר submitted - לא נוגע    │
    └────────────────────────────────────┘
         ↓
    כל חברי הקבוצה רואים את השאלה כ"נשלחה"
```

## שיקולים חשובים

1. **לא לדרוס תשובות שכבר נשלחו/אושרו** - אם חבר קבוצה כבר שלח תשובה או שהתשובה שלו אושרה, לא נדרוס
2. **העתקת קבצים** - הקבצים שהועלו יהיו משויכים לתשובה המקורית. חברי הקבוצה יראו אותם דרך ה-RLS הקיים
3. **רטרואקטיביות** - הפתרון יחול רק על שליחות חדשות, לא על תשובות שכבר נשלחו בעבר

## תוצאה צפויה

- כאשר דני אברהם ישלח תשובה, היא תיווצר/תתעדכן אוטומטית גם עבור אגמון לוי ושאר חברי הקבוצה
- כל חברי הקבוצה יראו את אותו תוכן ואותו סטטוס
- ספירת ההתקדמות תראה "1/3 הושלמו" לכל חברי הקבוצה

