
## שדרוג אווטר מקס עם 10 מצבי רוח

### מה נעשה

#### 1. הוספת 10 תמונות מצבי רוח לפרויקט

נעתיק את התמונות שהעלית ל-`src/assets/max-moods/`:

| מספר | שם קובץ | מצב רוח | מתי יופיע |
|------|---------|---------|-----------|
| 1 | `laughing.png` | צוחק (עיניים עצומות, אגודלים למעלה) | כשמקס מרוצה מאוד |
| 2 | `excited.png` | מתרגש (פה פתוח, מצביע) | כשמקס נותן רמז |
| 3 | `cool.png` | מגניב (משקפיים, אגודל) | כשהתלמיד הצליח |
| 4 | `wink.png` | קורץ (V + טלפון) | ברכת שלום |
| 5 | `thinking.png` | חושב (מצביע על אוזן) | כשמקס טוען |
| 6 | `sad.png` | עצוב | כשיש שגיאה |
| 7 | `angry.png` | כועס | לא בשימוש (אופציונלי) |
| 8 | `surprised.png` | מופתע | כשמשהו לא צפוי |
| 9 | `gentle.png` | עדין/מעודד | ברירת מחדל - מצב רגיל |
| 10 | `sleepy.png` | ישנוני | כשאין פעילות זמן רב |

#### 2. הסרת הנקודה הירוקה

נסיר את שורה 112 מ-`MaxAvatar.tsx`:
```typescript
// להסיר את השורה הזו:
<div className="absolute bottom-1 right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
```

#### 3. הוספת מצב רוח ל-Context

נוסיף ל-`MaxContext.tsx`:
```typescript
type MaxMood = 'default' | 'laughing' | 'excited' | 'cool' | 'wink' | 
               'thinking' | 'sad' | 'surprised' | 'gentle' | 'sleepy';

// בתוך MaxContextValue:
currentMood: MaxMood;
setMood: (mood: MaxMood) => void;
```

#### 4. עדכון MaxAvatar לשימוש במצבי רוח

```typescript
// ייבוא כל התמונות
import maxDefault from '@/assets/max-avatar.png';
import maxLaughing from '@/assets/max-moods/laughing.png';
import maxExcited from '@/assets/max-moods/excited.png';
// ... וכו'

const moodImages: Record<MaxMood, string> = {
  default: maxDefault,
  laughing: maxLaughing,
  excited: maxExcited,
  // ...
};

// בתוך הקומפוננטה:
const { currentMood } = useMax();
const avatarImage = moodImages[currentMood] || maxDefault;
```

#### 5. לוגיקת החלפת מצבי רוח

נעדכן את `useMaxChat.ts` להחליף מצב רוח לפי הקונטקסט:

- **בטעינה**: `thinking`
- **לאחר תשובה מוצלחת**: `excited` → חזרה ל-`default` אחרי 3 שניות
- **כש-should_stop=true**: `cool` → חזרה ל-`default`
- **כשיש שגיאה**: `sad` → חזרה ל-`default`
- **ברכת שלום ראשונה**: `wink` → חזרה ל-`default`

---

## קבצים לעדכון

| קובץ | שינוי |
|------|-------|
| `src/assets/max-moods/` | העתקת 10 תמונות חדשות |
| `src/contexts/MaxContext.tsx` | הוספת `currentMood` ו-`setMood` |
| `src/components/max/MaxAvatar.tsx` | הסרת נקודה ירוקה + שימוש במצב רוח |
| `src/hooks/useMaxChat.ts` | החלפת מצב רוח לפי הקשר |
| `src/hooks/useMaxGreetings.ts` | מצב `wink` בברכה ראשונה |

---

## לוגיקת מעבר בין מצבים

```text
ברירת מחדל: default (gentle)
     ↓
[טעינה] → thinking
     ↓
[תשובה הגיעה] → excited (3 שניות) → default
     ↓
[should_stop=true] → cool (3 שניות) → default
     ↓
[שגיאה] → sad (3 שניות) → default
```
