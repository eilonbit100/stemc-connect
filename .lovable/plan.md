

## החלפת תמונת "excited" של מקס

### מה ישתנה

החלפת התמונה עם שני האגודלים (`excited.png`) לגרסה החדשה (`excited-new.png`).

### שינויים

| קובץ | שינוי |
|------|-------|
| `src/components/max/MaxAvatar.tsx` | שינוי ה-import משורה 9 מ-`excited.png` ל-`excited-new.png` |

### קוד לעדכון

```typescript
// שורה 9 - לפני:
import maxExcited from '@/assets/max-moods/excited.png';

// אחרי:
import maxExcited from '@/assets/max-moods/excited-new.png';
```

### תוצאה

מצב הרוח "excited" של מקס (שמופעל אחרי שהוא עונה בהצלחה) יציג את התמונה החדשה במקום התמונה עם שני האגודלים.

