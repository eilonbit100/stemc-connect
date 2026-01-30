

## תיקון אנימציית מעבר דפים של מקס

### הבעיה

כרגע, כשעוברים בין דפים, האווטר של מקס מתחיל אנימציה מחדש (סיבוב + כניסה מ-scale 0) כי ה-state `hasAnimatedIn` מתאפס. זה גורם לאפקט לא נעים.

### הפתרון

נשנה את ההתנהגות כך שרק בכניסה הראשונה לאפליקציה תהיה אנימציית כניסה מלאה. במעברי דפים, האווטר יופיע מיידית עם fade קצר.

### שינויים בקובץ `src/components/max/MaxAvatar.tsx`

#### 1. שימוש ב-Session Storage לזכור אם כבר הייתה כניסה

```typescript
// בדיקה אם זו הכניסה הראשונה לאפליקציה
const [hasAnimatedIn, setHasAnimatedIn] = useState(() => {
  // אם כבר נכנסנו פעם - דלג על האנימציה הארוכה
  return sessionStorage.getItem('max-has-entered') === 'true';
});
```

#### 2. עדכון אנימציית הכניסה

כניסה ראשונה - אנימציה מלאה עם סיבוב
מעבר דפים - fade-in מהיר בלבד

```typescript
// אנימציית כניסה - רק בפעם הראשונה
useEffect(() => {
  if (!hasAnimatedIn) {
    const timer = setTimeout(() => {
      setHasAnimatedIn(true);
      sessionStorage.setItem('max-has-entered', 'true');
    }, 300);
    return () => clearTimeout(timer);
  }
}, []);

// אנימציה לפי מצב
<motion.button
  initial={hasAnimatedIn 
    ? { opacity: 0 }  // מעבר דפים - רק fade
    : { scale: 0, rotate: -180, opacity: 0 }  // כניסה ראשונה - מלא
  }
  animate={{ 
    scale: 1, 
    rotate: 0, 
    opacity: 1 
  }}
  transition={hasAnimatedIn
    ? { duration: 0.15 }  // fade מהיר
    : { type: 'spring', damping: 12, stiffness: 200, delay: 0.2 }
  }
  ...
>
```

---

### סיכום השינויים

| לפני | אחרי |
|------|------|
| בכל מעבר דף - אנימציית סיבוב מלאה | כניסה ראשונה בלבד - אנימציה מלאה |
| אפקט "מוזר" שמקס חוזר | fade-in מהיר של 150ms במעברי דפים |
| state מתאפס בכל mount | זיכרון ב-sessionStorage |

---

### קובץ לעדכון

`src/components/max/MaxAvatar.tsx`

