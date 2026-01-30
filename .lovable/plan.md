

## שיפור מעבר מצבי רוח של מקס - אנימציה חלקה

### הבעיה הנוכחית

האנימציה הנוכחית בשורות 124-132:

```typescript
<motion.img 
  key={currentMood}
  initial={{ scale: 0.8, opacity: 0 }}
  animate={{ scale: 1, opacity: 1 }}
  transition={{ duration: 0.2 }}
  src={avatarImage} 
/>
```

**מה לא עובד:**
- `key={currentMood}` - כשה-key משתנה, React מורידה את האלמנט הישן ויוצרת חדש
- Scale מ-0.8 ל-1 - גורם לאפקט "קפיצה"
- משך 0.2 שניות - מהיר מדי לתחושה חלקה
- אין `mode="wait"` ב-AnimatePresence - התמונות מתחלפות בלי לחכות לאנימציית יציאה

### הפתרון - Crossfade חלק

שימוש ב-AnimatePresence עם מעבר crossfade:

```typescript
<AnimatePresence mode="wait">
  <motion.img 
    key={currentMood}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ 
      duration: 0.4,
      ease: "easeInOut"
    }}
    src={avatarImage} 
    alt="מקס - מלווה הלמידה" 
    className="w-full h-full object-cover"
  />
</AnimatePresence>
```

**השינויים:**
| לפני | אחרי |
|------|------|
| Scale 0.8 → 1 | רק Opacity (ללא scale) |
| 0.2 שניות | 0.4 שניות |
| ללא exit animation | עם exit: opacity 0 |
| ללא AnimatePresence | עם AnimatePresence mode="wait" |

### קובץ לעדכון

| קובץ | שינוי |
|------|-------|
| `src/components/max/MaxAvatar.tsx` | עטיפת התמונה ב-AnimatePresence עם crossfade חלק |

### תוצאה צפויה

- מעבר חלק בין מצבי רוח - fade out/in במקום "קפיצה"
- זמן מעבר 0.4 שניות - מספיק איטי להרגיש חלק אבל לא איטי מדי
- ללא שינוי גודל - רק שקיפות, מה שנותן תחושה טבעית יותר

