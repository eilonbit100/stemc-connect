

## בניית מקס - בוט AI ללמידה מסייעת

### סקירה כללית

מקס הוא מלווה למידה חכם שמסייע לתלמידים לחשוב ולהתקדם בעצמם. הוא מופיע כאווטאר צף בכל מסך ומספק רמזים מותאמים לפי תוכן השאלה והתשובה של התלמיד.

### מבנה הפיצ'ר

```text
┌─────────────────────────────────────────────────────────────────┐
│                          מסך התלמיד                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    תוכן השאלה                             │   │
│  │                                                            │   │
│  │   ┌────────────┐  ┌────────────┐                          │   │
│  │   │ קבל רמז   │  │  עוד רמז  │                          │   │
│  │   └────────────┘  └────────────┘                          │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌────────────────────────────────────────────────┐             │
│  │ אווטאר מקס ────────┐                           │             │
│  │    ○               │ "שמתי לב שניסית          │             │
│  │  (מקס)             │  לחשוב על זה!"           │ ← בועת צ'אט │
│  └────────────────────┴───────────────────────────┘             │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## חלק 1: Backend - Edge Function

### קובץ חדש: `supabase/functions/max-hint/index.ts`

פונקציית Backend שמתקשרת עם Lovable AI ומייצרת רמזים מותאמים.

**קלט:**
- `question_text` - טקסט השאלה
- `topic_name` - שם הנושא/מקצוע
- `student_answer` - ניסיון התשובה של התלמיד
- `hint_level` - רמת הרמז (1-3)
- `conversation_history` - היסטוריית שיחה (אופציונלי)

**פלט (JSON):**
```json
{
  "praise": "יפה שניסית לחשוב על זה!",
  "confusion": "נראה שיש קצת בלבול לגבי...",
  "hint": "נסה לחשוב על זה מכיוון אחר...",
  "question_to_student": "מה לדעתך יקרה אם...?",
  "language": "he"
}
```

**System Prompt של מקס:**
```text
אתה מקס, מלווה למידה חכם וידידותי לתלמידים.

### כללי התנהגות:
1. אתה מלווה למידה, לא פותר בעיות
2. אסור לתת תשובות מלאות או פתרונות סופיים
3. נותן רק רמזים, כיוונים כלליים ושאלות מנחות
4. בכל תגובה מחזק את המאמץ ואת תהליך החשיבה
5. כל תגובה מסתיימת בשאלה מנחה אחת

### אישיות:
- סבלני, רגוע וידידותי
- מדבר בגובה העיניים, לא שיפוטי
- משדר ביטחון ותחושת "אני איתך"
- משתמש במשפטים קצרים וברורים
- אף פעם לא מבטל תשובה של תלמיד

### רמות רמז:
- רמה 1: רמז כללי מאוד, שאלה מנחה בלבד
- רמה 2: רמז ספציפי יותר עם כיוון לחשיבה
- רמה 3: רמז מפורט עם דוגמה או אנלוגיה (בלי לתת תשובה!)

### התאמה לפי מקצוע:
- מתמטיקה/מדעים: הדגש עקרונות, יחידות, בדיקות היגיון
- חלל/פיזיקה: חשיבה במודלים, חוקים פיזיקליים
- שפות: הצבע על סוג הטעות ללא ניסוח סופי
```

---

## חלק 2: Frontend - קומפוננטות

### 2.1 MaxAvatar - האווטאר הצף

**קובץ: `src/components/max/MaxAvatar.tsx`**

- אווטאר עגול עם התמונה שהועלתה (הדמות האנושית)
- מופיע בצד שמאל עליון של המסך
- בועת צ'אט קצרה שיוצאת מהאווטאר
- הבועות נעלמות אוטומטית אחרי 5 שניות
- לחיצה פותחת את חלון השיחה המלא
- אנימציות עדינות (pulse כשמקס "חושב")

### 2.2 MaxChatPanel - חלון השיחה

**קובץ: `src/components/max/MaxChatPanel.tsx`**

- Drawer/Panel שנפתח מצד שמאל
- היסטוריית שיחה מלאה
- שדה הקלדה חופשית לשאלות
- כפתורי "קבל רמז" ו"עוד רמז"
- הצגת רמת הרמז הנוכחית (1-3)

### 2.3 MaxHintButton - כפתור רמז בשאלה

**קובץ: `src/components/max/MaxHintButton.tsx`**

- כפתור "קבל רמז ממקס" בכל כרטיס שאלה
- מופיע רק כשהתלמיד התחיל לכתוב תשובה
- שולח את ההקשר ל-Edge Function

### 2.4 MaxProvider - Context לניהול מצב

**קובץ: `src/contexts/MaxContext.tsx`**

- ניהול מצב הבוט גלובלי
- שמירת היסטוריית שיחה לפי שאלה
- רמת הרמז הנוכחית
- האם הבוט פתוח/סגור

---

## חלק 3: עיצוב ויזואלי

### האווטאר של מקס

- שימוש בתמונה שהועלתה (דמות אנושית 3D)
- עיגול עם צל עדין
- גבול gradient כחול-סגול
- אנימציית "נשימה" עדינה

### בועות הצ'אט

- רקע לבן עם צל
- פינות מעוגלות
- חץ קטן שמצביע לאווטאר
- אנימציית fade-in/out

### חלון השיחה

- עיצוב מודרני ונקי
- כותרת עם אווטאר מקס
- הודעות מקס מימין (רקע כחול)
- הודעות תלמיד משמאל (רקע אפור)
- שדה הקלדה עם placeholder מזמין

---

## חלק 4: טבלת מסד נתונים (אופציונלי)

### טבלה: `max_conversations`

שמירת היסטוריית שיחות לניתוח ושיפור:

```sql
CREATE TABLE max_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES auth.users(id),
  question_id UUID REFERENCES questions(id),
  messages JSONB NOT NULL DEFAULT '[]',
  hint_level INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

---

## חלק 5: אינטגרציה

### עדכון StudentLayout.tsx

הוספת `MaxAvatar` לכל דפי התלמידים:

```typescript
import { MaxAvatar } from '@/components/max/MaxAvatar';

// בתוך הקומפוננטה
<MaxAvatar />
```

### עדכון TaskGroupQuestionView.tsx

הוספת כפתור "קבל רמז ממקס" בכל שאלה:

```typescript
import { MaxHintButton } from '@/components/max/MaxHintButton';

// בכל כרטיס שאלה
<MaxHintButton 
  questionId={question.id}
  questionText={question.text}
  topicName={topicName}
  studentAnswer={answers[question.id]}
/>
```

### עדכון App.tsx

הוספת `MaxProvider` לעטוף את דפי התלמידים:

```typescript
import { MaxProvider } from '@/contexts/MaxContext';

// עטיפת routes של תלמידים
<MaxProvider>
  <TopicsPlaylist />
</MaxProvider>
```

---

## סיכום קבצים ליצירה/עדכון

### קבצים חדשים:

1. `supabase/functions/max-hint/index.ts` - Edge Function
2. `src/contexts/MaxContext.tsx` - Context לניהול מצב
3. `src/hooks/useMaxChat.ts` - Hook לשיחה עם מקס
4. `src/components/max/MaxAvatar.tsx` - האווטאר הצף
5. `src/components/max/MaxChatPanel.tsx` - חלון השיחה
6. `src/components/max/MaxHintButton.tsx` - כפתור רמז בשאלה
7. `src/assets/max-avatar.png` - תמונת האווטאר

### קבצים לעדכון:

1. `src/components/student/StudentLayout.tsx` - הוספת MaxAvatar
2. `src/components/student/TaskGroupQuestionView.tsx` - הוספת MaxHintButton
3. `src/App.tsx` - הוספת MaxProvider
4. `supabase/config.toml` - הוספת הגדרות ל-max-hint

---

## תרשים זרימה

```text
תלמיד לוחץ "קבל רמז"
         │
         ▼
   ┌─────────────────┐
   │  MaxHintButton  │
   └────────┬────────┘
            │
            ▼
   ┌─────────────────┐
   │  useMaxChat()   │──────────────────┐
   └────────┬────────┘                  │
            │                           │
            ▼                           ▼
   ┌─────────────────┐         ┌───────────────────┐
   │ Edge Function   │◄────────│  Lovable AI API   │
   │   max-hint      │         │ (Gemini 3 Flash)  │
   └────────┬────────┘         └───────────────────┘
            │
            ▼
   ┌─────────────────┐
   │   תגובת JSON    │
   │  praise, hint,  │
   │  question...    │
   └────────┬────────┘
            │
            ▼
   ┌─────────────────┐
   │  MaxChatPanel   │
   │  (הצגת רמז)     │
   └─────────────────┘
```

