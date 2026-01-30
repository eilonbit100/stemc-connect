

## חיתוך והטמעת 10 מצבי רוח של מקס

### ניתוח התמונות שהועלו

**תמונה 1** (5 מצבים חיוביים):
| מיקום | תיאור | שם קובץ | מתי ישמש |
|-------|--------|---------|-----------|
| שמאל עליון | צוחק, עיניים עצומות, 2 אגודלים | `laughing.png` | כשהתלמיד הצליח מאוד |
| אמצע עליון | מתרגש, מצביע, אגודל | `excited.png` | אחרי שמקס נותן תשובה |
| ימין עליון | קורץ עם טלפון ו-V | `wink.png` | ברכת שלום ראשונה |
| שמאל תחתון | מחייך עדין, מצביע על אוזן | `thinking.png` | כשמקס טוען/חושב |
| ימין תחתון | מגניב עם משקפיים ואגודל | `cool.png` | כשהתלמיד הגיע לתשובה (should_stop) |

**תמונה 2** (5 מצבים נוספים):
| מיקום | תיאור | שם קובץ | מתי ישמש |
|-------|--------|---------|-----------|
| שמאל עליון | עצוב, גבות מורמות | `sad.png` | כשיש שגיאה |
| אמצע עליון | כועס | `angry.png` | לא בשימוש (שמור לעתיד) |
| ימין עליון | מופתע, פה פתוח | `surprised.png` | כשהתלמיד אומר משהו מפתיע |
| שמאל תחתון | חיוך עדין ונעים | `gentle.png` | ברירת מחדל - מצב רגיל |
| ימין תחתון | ישנוני עם ZZZ | `sleepy.png` | כשאין פעילות זמן רב |

---

### השלבים לביצוע

#### שלב 1: חיתוך התמונות

אשתמש ב-Edge Function עם Canvas API כדי לחתוך את 10 התמונות מ-2 התמונות הגדולות.

כל תמונה גדולה היא בערך 1792x1024 פיקסלים (2 שורות, 3+2 עמודות).

קואורדינטות לחיתוך (משוער):
- שורה עליונה: 3 עיגולים
- שורה תחתונה: 2 עיגולים
- גודל כל עיגול: ~340x340 פיקסלים

#### שלב 2: העלאה לפרויקט

נשמור את 10 הקבצים החתוכים ב-`src/assets/max-moods/`:

```text
src/assets/max-moods/
├── laughing.png   (צוחק)
├── excited.png    (מתרגש) - קיים
├── wink.png       (קורץ)
├── thinking.png   (חושב) - קיים
├── cool.png       (מגניב)
├── sad.png        (עצוב)
├── angry.png      (כועס)
├── surprised.png  (מופתע)
├── gentle.png     (עדין - ברירת מחדל)
└── sleepy.png     (ישנוני)
```

#### שלב 3: עדכון MaxAvatar.tsx

```typescript
import maxAvatarDefault from '@/assets/max-avatar.png';
import maxLaughing from '@/assets/max-moods/laughing.png';
import maxExcited from '@/assets/max-moods/excited.png';
import maxCool from '@/assets/max-moods/cool.png';
import maxWink from '@/assets/max-moods/wink.png';
import maxThinking from '@/assets/max-moods/thinking.png';
import maxSad from '@/assets/max-moods/sad.png';
import maxSurprised from '@/assets/max-moods/surprised.png';
import maxGentle from '@/assets/max-moods/gentle.png';
import maxSleepy from '@/assets/max-moods/sleepy.png';

const moodImages: Record<MaxMood, string> = {
  default: maxGentle,      // ברירת מחדל - חיוך עדין
  gentle: maxGentle,       // עדין
  laughing: maxLaughing,   // צוחק
  excited: maxExcited,     // מתרגש
  cool: maxCool,           // מגניב עם משקפיים
  wink: maxWink,           // קורץ
  thinking: maxThinking,   // חושב
  sad: maxSad,             // עצוב
  surprised: maxSurprised, // מופתע
  sleepy: maxSleepy,       // ישנוני
};
```

#### שלב 4: לוגיקת מצבי רוח

**useMaxChat.ts** (כבר קיים, רק נוודא):
- `thinking` - כשמקס טוען
- `excited` - אחרי תשובה מוצלחת
- `cool` - כשהתלמיד הגיע לתשובה
- `sad` - כשיש שגיאה

**useMaxGreetings.ts** (כבר קיים, רק נוודא):
- `wink` - בברכת שלום ראשונה

**לוגיקה חדשה (אופציונלי לעתיד)**:
- `sleepy` - אחרי 5 דקות ללא פעילות
- `surprised` - כשהתלמיד אומר משהו לא צפוי
- `laughing` - כשהתלמיד מצליח מאוד

---

### קבצים לעדכון

| קובץ | שינוי |
|------|-------|
| `src/assets/max-moods/*.png` | הוספת 8 תמונות חדשות |
| `src/components/max/MaxAvatar.tsx` | ייבוא כל התמונות + מיפוי מלא |

---

### סיכום מיפוי מצבי רוח

| מצב רוח | תמונה | מתי מופעל |
|---------|--------|-----------|
| `default` / `gentle` | חיוך עדין | ברירת מחדל |
| `thinking` | מצביע על אוזן | בזמן טעינה |
| `excited` | מתרגש, מצביע | אחרי תשובה |
| `cool` | משקפיים ואגודל | should_stop=true |
| `wink` | קורץ עם טלפון | ברכת שלום |
| `sad` | עצוב | שגיאה |
| `laughing` | צוחק | הצלחה גדולה (עתידי) |
| `surprised` | מופתע | תשובה לא צפויה (עתידי) |
| `sleepy` | ישנוני | אין פעילות (עתידי) |

