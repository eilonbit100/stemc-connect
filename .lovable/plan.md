
# הוספת מצבי רוח נוספים למקס עם תאימות לעיגול הצף

## סקירה

הוספת 4 מצבי רוח חדשים למקס (thinking, happy, confused, proud) תוך שמירה על תאימות מלאה לעיגול הצף. סה"כ יהיו 8 מצבי רוח.

## מצבי רוח

| מצב רוח | תיאור | שימוש |
|---------|-------|-------|
| default | ברירת מחדל - חיוך עדין | מצב רגיל |
| excited | מתרגש - קורץ עם אגודל | תשובה מוצלחת |
| cool | מגניב עם משקפיים | כשעוצר עזרה |
| sleepy | ישנוני/עייף | שגיאות, לא זמין |
| **thinking** (חדש) | חושב - יד על הסנטר | בזמן עיבוד שאלה |
| **happy** (חדש) | שמח מאוד - חיוך גדול | תגובה חיובית |
| **confused** (חדש) | מבולבל - מגרד ראש | צריך הבהרה |
| **proud** (חדש) | גאה - אגודלים למעלה | משימה הושלמה |

## הנחיות לתמונות

על פי הסגנון הקיים בפרויקט, התמונות צריכות להיות:
- **סגנון**: 3D Pixar
- **קומפוזיציה**: הדמות ממלאה את רוב הפריים
- **יחס**: 1:1 (ריבוע) - מומלץ 512x512 או 1024x1024 פיקסלים
- **מיקום**: הפנים באמצע התמונה
- **מחוות**: ידיים/אצבעות בתוך גבולות המסגרת (לא חתוכות)
- **רקע**: שקוף או צבע אחיד בהיר
- **CSS**: משתמשים ב-`object-cover object-center` להצגה

## שינויים

| פעולה | קובץ/תיקייה | תיאור |
|-------|-------------|-------|
| יצירת תמונות | `src/assets/max-moods/` | 4 תמונות חדשות (thinking.png, happy.png, confused.png, proud.png) |
| עדכון | `src/contexts/MaxContext.tsx` | הרחבת הטיפוס MaxMood |
| עדכון | `src/components/max/MaxAvatar.tsx` | הוספת מיפוי לתמונות החדשות |
| עדכון | `src/components/max/MaxChatPanel.tsx` | עדכון מיפוי התמונות |
| עדכון | `src/hooks/useMaxChat.ts` | שימוש במצבי רוח חדשים בהתאם לסיטואציה |

## פרטים טכניים

### 1. עדכון MaxMood Type

```typescript
// src/contexts/MaxContext.tsx
export type MaxMood = 
  | 'default' 
  | 'excited' 
  | 'cool' 
  | 'sleepy'
  | 'thinking'   // חדש
  | 'happy'      // חדש
  | 'confused'   // חדש
  | 'proud';     // חדש
```

### 2. מיפוי תמונות חדש

```typescript
// src/components/max/MaxAvatar.tsx & MaxChatPanel.tsx
import maxThinking from '@/assets/max-moods/thinking.png';
import maxHappy from '@/assets/max-moods/happy.png';
import maxConfused from '@/assets/max-moods/confused.png';
import maxProud from '@/assets/max-moods/proud.png';

const moodImages: Record<MaxMood, string> = {
  default: maxDefault,
  excited: maxExcited,
  cool: maxCool,
  sleepy: maxSleepy,
  thinking: maxThinking,
  happy: maxHappy,
  confused: maxConfused,
  proud: maxProud,
};
```

### 3. שימוש במצבי רוח בקוד

```typescript
// src/hooks/useMaxChat.ts - דוגמאות לשימוש

// בזמן טעינה - חושב
setMood('thinking');

// תשובה מוצלחת - שמח
setMood('happy');
setTimeout(() => setMood('default'), 3000);

// משימה הושלמה - גאה
if (data.should_stop) {
  setMood('proud');
}

// צריך הבהרה - מבולבל
if (data.suggest_group_chat) {
  setMood('confused');
}
```

## תמונות נדרשות

יש להעלות 4 קבצי PNG לתיקייה `src/assets/max-moods/`:

1. **thinking.png** - מקס חושב (יד על הסנטר, מבט מהורהר)
2. **happy.png** - מקס שמח מאוד (חיוך רחב, עיניים מחייכות)
3. **confused.png** - מקס מבולבל (מגרד ראש, מבט תוהה)
4. **proud.png** - מקס גאה (אגודלים למעלה, חיוך גאה)

## תזכורת חשובה

לאחר אישור התוכנית, יש להעלות את התמונות לתיקייה `src/assets/max-moods/` לפני ביצוע שינויי הקוד.
