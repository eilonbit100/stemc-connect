

## שיפור מקס - יותר תקשורתי ומעודד שיח קבוצתי

### המצב הנוכחי

מקס מציג הודעות בבועה אבל:
1. **הודעות הברכה** - קצרות ולא ממש מעודדות שיח קבוצתי
2. **הבועה** - מוצגת לזמן קצר (5 שניות) ונעלמת
3. **אין הודעות ספונטניות** - מקס לא יוזם שיחה לעודד שיתוף פעולה

### השינויים המוצעים

#### 1. הודעות ברכה מעודדות שיח קבוצתי (`src/lib/maxGreetings.ts`)

הוספת הודעות חדשות שמעודדות שיח קבוצתי:

| סוג | לפני | אחרי |
|-----|------|------|
| ברכה ראשונה | "בוא נתחיל! בחר נושא מהרשימה" | "זכור - אתם קבוצה! כשתקועים, דברו ביניכם 💬" |
| ברכה חוזרת | "מוכן להמשיך ללמוד?" | "מה דעתכם לעבוד יחד על המשימות היום? 🤝" |
| כניסה לנושא | "אני כאן אם תצטרך רמז" | "עבדו יחד עם הקבוצה - יחד מפצחים כל שאלה! 💪" |

#### 2. הודעות עידוד ספונטניות חדשות (`src/lib/maxGreetings.ts`)

הוספת פונקציות חדשות:

```typescript
// הודעות עידוד לשיח קבוצתי
export function getGroupEncouragementMessage(): MaxGreeting {
  const messages = [
    { message: "היי, חשבתם לשתף את הקבוצה בשאלה הזו? 🤔", mood: "wink" },
    { message: "יש לכם חברים מדהימים בקבוצה - נסו לעבוד יחד! 👥", mood: "excited" },
    { message: "טיפ שלי: דברו עם הקבוצה, ביחד אתם חזקים יותר! 💪", mood: "cool" },
    { message: "הצ'אט הקבוצתי פתוח - שווה להציץ! 💬", mood: "wink" },
    { message: "למידה היא ספורט קבוצתי! מי עוד עובד על זה? 🏆", mood: "laughing" },
  ];
  const idx = Math.floor(Math.random() * messages.length);
  return { 
    message: messages[idx].message, 
    mood: messages[idx].mood as MaxGreetingMood 
  };
}

// הודעות אקטיביות יותר
export function getProactiveMessages(): MaxGreeting[] {
  return [
    { message: "פסס... יש עוד תלמידים מהקבוצה שלכם שעובדים עכשיו! 👀", mood: "surprised" },
    { message: "ידעתם? קבוצות שעובדות יחד מצליחות יותר! 🌟", mood: "cool" },
  ];
}
```

#### 3. Hook חדש להודעות ספונטניות (`src/hooks/useMaxGreetings.ts`)

הוספת hook שמציג הודעות עידוד באופן אקראי:

```typescript
export function useMaxGroupEncouragement() {
  const { showBubble, setMood } = useMax();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // הצג הודעת עידוד לשיח קבוצתי אחרי 2 דקות של פעילות
    timerRef.current = setTimeout(() => {
      const encouragement = getGroupEncouragementMessage();
      if (encouragement.mood) setMood(encouragement.mood as MaxMood);
      showBubble(encouragement.message);
    }, 120000); // 2 דקות

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [showBubble, setMood]);
}
```

#### 4. הארכת זמן תצוגת הבועה (`src/contexts/MaxContext.tsx`)

שינוי מ-5 שניות ל-8 שניות:

```typescript
const showBubble = useCallback((message: string) => {
  setBubbleMessage(message);
  // הארכה מ-5 ל-8 שניות כדי שהמשתמש יספיק לקרוא
  setTimeout(() => {
    setBubbleMessage(null);
  }, 8000);
}, []);
```

#### 5. עיצוב בועה משודרג (`src/components/max/MaxAvatar.tsx`)

בועה יותר בולטת שמעודדת לחיצה:

```typescript
// הוספת אנימציית pulse לבועה
<motion.div
  initial={{ opacity: 0, scale: 0.8, x: -20 }}
  animate={{ 
    opacity: 1, 
    scale: [1, 1.02, 1], 
    x: 0 
  }}
  transition={{ 
    scale: { duration: 2, repeat: Infinity },
    ...
  }}
  className="relative max-w-[300px] bg-gradient-to-br from-primary/10 via-card to-card/95 
             shadow-xl rounded-2xl rounded-tl-sm p-4 border-2 border-primary/30
             backdrop-blur-sm cursor-pointer hover:border-primary/50"
>
```

### קבצים לעדכון

| קובץ | שינוי |
|------|-------|
| `src/lib/maxGreetings.ts` | הודעות ברכה חדשות + פונקציות עידוד |
| `src/hooks/useMaxGreetings.ts` | hook להודעות ספונטניות |
| `src/contexts/MaxContext.tsx` | הארכת זמן תצוגת הבועה |
| `src/components/max/MaxAvatar.tsx` | עיצוב בועה משודרג |
| `src/pages/student/TaskGroupPage.tsx` | הפעלת hook העידוד |

### דוגמאות להודעות החדשות

**ברכה ראשונה:**
> "אני כאן כדי לעזור לך לפתור בעיות ולחשוב נכון 💡"
> → "זכור - אתם קבוצה! כשתקועים, דברו ביניכם 💬"

**אחרי 2 דקות בנושא:**
> "היי, חשבתם לשתף את הקבוצה בשאלה הזו? 🤔"

**כניסה לנושא חדש:**
> "נושא מעניין! 📖 עבדו יחד עם הקבוצה - יחד מפצחים כל שאלה! 💪"

### תוצאה צפויה

- מקס מופיע יותר תקשורתי ואקטיבי
- הודעות מעודדות שיתוף פעולה בקבוצה
- הבועה נשארת יותר זמן (8 שניות)
- עיצוב בולט יותר שמזמין אינטראקציה
- תזכורות ספונטניות לשימוש בצ'אט הקבוצתי

