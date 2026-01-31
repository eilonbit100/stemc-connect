
# החלפת תמונות מקס ל-9 מצבי רוח מהתמונות שהועלו

## סקירה

החלפת כל תמונות האווטאר של מקס ב-9 מצבי רוח בדיוק מהתמונות שהמשתמש העלה, בלי ליצור תמונות חדשות. התמונה הבודדת תהיה ברירת המחדל.

## מיפוי 9 מצבי הרוח מהתמונות

| מצב רוח | מקור | תיאור |
|---------|------|-------|
| **default** | תמונה בודדת (Gemini) | חיוך עדין וידידותי |
| **happy** | תמונה 1, שמאל עליון | צוחק עם שני אגודלים למעלה |
| **excited** | תמונה 1, אמצע עליון | מצביע עם טלפון ואגודל |
| **proud** | תמונה 1, ימין עליון | קורץ עם סימן שלום |
| **thinking** | תמונה 1, שמאל תחתון | מגרד ראש, חושב |
| **cool** | תמונה 1, ימין תחתון | משקפי שמש עם אגודל |
| **sad** | תמונה 2, שמאל עליון | פנים עצובות/מודאגות (חדש!) |
| **confused** | תמונה 2, ימין עליון | פנים מופתעות/מזועזעות |
| **sleepy** | תמונה 2, ימין תחתון | מפהק עם Zzz |

## שינויים נדרשים

### 1. תמונות - חיתוך והעתקה

חיתוך 9 תמונות מהקבצים שהועלו:

| קובץ יעד | מקור |
|----------|------|
| src/assets/max-moods/default.png | Gemini_Generated_Image (התמונה הבודדת) |
| src/assets/max-moods/happy.png | תמונה 1, שמאל עליון |
| src/assets/max-moods/excited.png | תמונה 1, אמצע עליון |
| src/assets/max-moods/proud.png | תמונה 1, ימין עליון |
| src/assets/max-moods/thinking.png | תמונה 1, שמאל תחתון |
| src/assets/max-moods/cool.png | תמונה 1, ימין תחתון |
| src/assets/max-moods/sad.png | תמונה 2, שמאל עליון (קובץ חדש!) |
| src/assets/max-moods/confused.png | תמונה 2, ימין עליון |
| src/assets/max-moods/sleepy.png | תמונה 2, ימין תחתון |

### 2. קוד - הוספת מצב רוח "sad"

**src/contexts/MaxContext.tsx:**
```typescript
export type MaxMood = 'default' | 'excited' | 'cool' | 'sleepy' | 'thinking' | 'happy' | 'confused' | 'proud' | 'sad';
```

**src/components/max/MaxAvatar.tsx:**
```typescript
import maxSad from '@/assets/max-moods/sad.png';

const moodImages: Record<MaxMood, string> = {
  // ...existing moods...
  sad: maxSad,
};
```

### 3. שימוש במצב "sad" בלוגיקה

**src/hooks/useMaxChat.ts:**
- להחליף `sleepy` ב-`sad` לשגיאות (sleepy ישמש רק לעייפות)
- `sad` ישמש כשמשהו לא עובד או יש שגיאה

## סיכום

| פעולה | פירוט |
|-------|-------|
| תמונות | חיתוך 8 מהקבצים + העתקת התמונה הבודדת |
| קובץ חדש | src/assets/max-moods/sad.png |
| עדכון קוד | MaxContext, MaxAvatar, useMaxChat |
