

## תיקון: הסתרת כפתור נגישות בשיחה עם מקס

### הבעיה

כפתור הנגישות מסתיר את חלק התחתון של פאנל השיחה עם מקס:

- הקוד הנוכחי בודק רק אם ה-GroupChat פתוח (`isChatOpen`)
- אבל לא בודק אם פאנל מקס פתוח (`isPanelOpen`)
- לכן כפתור הנגישות נשאר על המסך ומפריע

### פתרון

עדכון `AccessibilityFloatingButton.tsx` להסתיר את הכפתור גם כשפאנל מקס פתוח:

```typescript
// לפני - בודק רק GroupChat
import { useChatState } from '@/contexts/ChatContext';
const { isChatOpen } = useChatState();
if (isChatOpen) return null;

// אחרי - בודק גם את פאנל מקס
import { useChatState } from '@/contexts/ChatContext';
import { useMax } from '@/contexts/MaxContext';

const { isChatOpen } = useChatState();
const { isPanelOpen: isMaxPanelOpen } = useMax();

if (isChatOpen || isMaxPanelOpen) return null;
```

### קובץ לעדכון

| קובץ | שינוי |
|------|-------|
| `src/components/accessibility/AccessibilityFloatingButton.tsx` | הוספת בדיקה ל-isPanelOpen ממקס |

### תוצאה צפויה

- כשמשתמש פותח את השיחה עם מקס - כפתור הנגישות נעלם
- כשסוגר את השיחה - כפתור הנגישות חוזר
- אותו דבר כמו שכבר קורה עם ה-GroupChat

