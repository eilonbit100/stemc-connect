

## דיוק התנהגות מקס - מלווה למידה קבוצתי

### סקירת השינויים הנדרשים

מקס צריך להשתנות מ"מלווה למידה אישי עם רמות רמז קבועות" ל"מלווה למידה קבוצתי דינמי".

### שינויים עיקריים

#### 1. עדכון System Prompt (Backend)

**קובץ:** `supabase/functions/max-hint/index.ts`

ה-Prompt החדש יכלול:

```text
אתה מקס, מלווה למידה קבוצתי. שם התלמיד: {student_name}

כללים קריטיים:
1. עוזר עד ~75% מהפתרון - אסור תשובה סופית או צעד אחרון!
2. רמזים דינמיים מותאמים אישית - אין רמות קבועות
3. מתקדם בהדרגה, לא חוזר על רמזים
4. מעודד שימוש בצ'אט הקבוצתי
5. מציע להיעזר בחבר קבוצה שחזק בנושא
6. פונה לתלמיד בשמו בצורה טבעית (לא בכל משפט)

גבול עזרה:
כשהקבוצה קרובה לפתרון, עצור והגד:
"נראה שיש לכם כבר את רוב המידע הדרוש. שווה להשלים את זה יחד ולהתייעץ בצ'אט הקבוצתי."

סגנון: רגוע, מעודד, לא שיפוטי, גובה עיניים.
סיים בשאלה אחת שמקדמת לצעד הבא.

JSON: {"message":"תגובה מלאה","should_stop":false/true}
```

#### 2. הוספת מידע קבוצתי לבקשה

**קובץ:** `src/hooks/useMaxChat.ts`

הוספת פרמטרים חדשים לבקשה:
- `student_name` - שם התלמיד הנוכחי
- `group_members` - שמות חברי הקבוצה (אופציונלי)
- `interaction_count` - מספר האינטראקציות עד כה

```typescript
// שליפת שם התלמיד מ-useAuth
const { profile } = useAuth();
const studentName = profile?.full_name || 'תלמיד';

// שליחה ל-Edge Function
body: {
  question_text: cleanQuestionText,
  topic_name: options.topicName,
  student_answer: studentAnswer,
  student_name: studentName,
  interaction_count: messages.length,
  conversation_history: conversationHistory,
}
```

#### 3. הסרת רמות רמז קבועות

**קבצים:** 
- `src/contexts/MaxContext.tsx` - הסרת `hintLevel`, `incrementHintLevel`
- `src/hooks/useMaxChat.ts` - הסרת שימוש ב-`hint_level`
- `src/components/max/MaxHintButton.tsx` - עדכון טקסט הכפתור
- `src/components/max/MaxChatPanel.tsx` - הסרת מחוון רמות הרמז

#### 4. הוספת מנגנון "עצירה"

**קובץ:** `supabase/functions/max-hint/index.ts`

כאשר `should_stop: true` בתגובה, מקס מראה הודעה סופית ומציע לעבור לצ'אט הקבוצתי.

#### 5. עדכון UI

**קובץ:** `src/components/max/MaxChatPanel.tsx`

- הסרת מחוון "רמת רמז: 1/2/3"
- עדכון הודעת הפתיחה לרוח קבוצתית
- הוספת כפתור מהיר "פתח צ'אט קבוצתי"

**קובץ:** `src/components/max/MaxHintButton.tsx`

- שינוי טקסט מ-"רמז 1/3" ל-"בקש עזרה ממקס"

---

## פירוט טכני

### שינויים ב-Edge Function

```typescript
interface MaxHintRequest {
  question_text: string;
  topic_name: string;
  student_answer: string;
  student_name: string;           // חדש
  interaction_count: number;       // חדש
  conversation_history?: Array<{ role: string; content: string }>;
}

interface MaxHintResponse {
  message: string;                 // תגובה מלאה (כולל חיזוק ורמז)
  should_stop: boolean;            // האם הגיע הזמן לעצור
  suggest_group_chat: boolean;     // האם להציע צ'אט קבוצתי
  language: string;
}
```

### System Prompt מעודכן (מקוצר לחיסכון)

```text
אתה מקס, מלווה למידה קבוצתי. התלמיד: {name}

כללים:
- עזור עד 75% בלבד, אסור תשובה סופית!
- רמזים דינמיים, לא חוזר על עצמך
- עודד צ'אט קבוצתי והיעזרות בחברים
- פנה בשם באופן טבעי
- סגנון רגוע ומעודד

כשקרובים לפתרון: {"message":"נראה שיש לכם רוב המידע. שווה להשלים יחד בצ'אט הקבוצתי.","should_stop":true}

JSON: {"message":"...","should_stop":false}
```

### שינויים ב-Context

הסרת:
- `hintLevel` state
- `incrementHintLevel` function
- `resetHintLevel` function

### שינויים ב-MaxChatPanel

- הסרת אזור "רמת רמז: 1 2 3"
- שינוי כפתורי "קבל רמז" / "עוד רמז" לכפתור אחד "בקש עזרה"
- הוספת כפתור "עבור לצ'אט קבוצתי" כשמקס מציע

---

## קבצים לעדכון

| קובץ | שינוי |
|------|-------|
| `supabase/functions/max-hint/index.ts` | Prompt חדש, מבנה JSON חדש, הסרת hint_level |
| `src/contexts/MaxContext.tsx` | הסרת hintLevel ופונקציות קשורות |
| `src/hooks/useMaxChat.ts` | הוספת student_name, הסרת hint_level |
| `src/components/max/MaxHintButton.tsx` | עדכון טקסט, הסרת מחוון רמות |
| `src/components/max/MaxChatPanel.tsx` | הסרת UI של רמות, הוספת קישור לצ'אט קבוצתי |

---

## סיכום ההבדלים

| לפני | אחרי |
|------|------|
| רמות 1-2-3 קבועות | רמזים דינמיים |
| מלווה אישי | מלווה קבוצתי |
| נותן רמזים עד הסוף | עוצר ב-75% |
| לא מזכיר קבוצה | מעודד צ'אט קבוצתי |
| "תלמיד" גנרי | פנייה בשם |

