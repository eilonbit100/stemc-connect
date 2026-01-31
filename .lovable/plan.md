

# פישוט מצבי הרוח של מקס - 4 מצבים בלבד

## סקירה

להחליף את כל 9 מצבי הרוח הקיימים ב-4 מצבים חדשים בלבד, לפי התמונות שהועלו.

## מצבי הרוח החדשים

| מצב | תיאור | תמונה |
|-----|-------|-------|
| default | חיוך עדין, ברירת מחדל | התמונה העגולה הראשונה |
| sleepy | מפהק/עייף | התמונה עם ה-Zzz |
| excited | שמח ומתלהב, קורץ עם אגודל | התמונה עם הקריצה והאגודל |
| cool | מגניב עם משקפי שמש | התמונה עם המשקפיים |

## מצבים שיוסרו

- gentle (ימוזג עם default)
- laughing
- wink
- thinking
- sad
- surprised

## שינויים

| פעולה | קובץ | תיאור |
|-------|------|-------|
| יצירה | `src/assets/max-moods/default.png` | תמונת ברירת מחדל חדשה |
| עדכון | `src/assets/max-moods/sleepy.png` | תמונת מפהק חדשה |
| עדכון | `src/assets/max-moods/excited.png` | תמונת קורץ עם אגודל |
| עדכון | `src/assets/max-moods/cool.png` | תמונת משקפי שמש |
| מחיקה | `src/assets/max-moods/gentle.png` | הסרה |
| מחיקה | `src/assets/max-moods/excited-new.png` | הסרה |
| מחיקה | `src/assets/max-moods/laughing.png` | הסרה |
| מחיקה | `src/assets/max-moods/wink.png` | הסרה |
| מחיקה | `src/assets/max-moods/thinking-new.png` | הסרה |
| מחיקה | `src/assets/max-moods/sad.png` | הסרה |
| מחיקה | `src/assets/max-moods/surprised.png` | הסרה |
| עדכון | `src/contexts/MaxContext.tsx` | שינוי type ל-4 מצבים |
| עדכון | `src/components/max/MaxAvatar.tsx` | עדכון imports ומיפוי |
| עדכון | `src/components/max/MaxChatPanel.tsx` | עדכון imports ומיפוי |
| עדכון | `src/hooks/useMaxChat.ts` | עדכון לוגיקת מצבים |
| עדכון | `src/lib/maxGreetings.ts` | עדכון מצבים בהודעות |

## פרטים טכניים

### עדכון MaxMood Type
```typescript
// לפני
export type MaxMood = 'default' | 'laughing' | 'excited' | 'cool' | 'wink' | 
               'thinking' | 'sad' | 'surprised' | 'gentle' | 'sleepy';

// אחרי
export type MaxMood = 'default' | 'excited' | 'cool' | 'sleepy';
```

### מיפוי מצבים ישנים לחדשים
- thinking → default (חשיבה = רגוע)
- sad → sleepy (עצוב = עייף)
- gentle → default
- wink → excited
- laughing → excited
- surprised → excited

### לוגיקת useMaxChat
- טעינה (thinking) → default
- תשובה מוצלחת → excited
- הצעה לעצירה → cool
- שגיאה (sad) → sleepy

## תוצאה צפויה

מקס יוצג עם 4 מצבי רוח פשוטים ועקביים, בהתבסס על התמונות האיכותיות שהועלו.

