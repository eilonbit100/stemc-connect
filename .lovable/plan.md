

## עיצוב פאנל מקס ב-Dark Mode

### המצב הנוכחי

פאנל השיחה של מקס משתמש בצבעים רגילים של האפליקציה:
- `bg-card` - רקע לבן
- `bg-muted/30` - כותרת אפורה בהירה
- `border-border` - גבולות רגילים
- `text-foreground` / `text-muted-foreground` - טקסט כהה

### השינויים המוצעים

עדכון הפאנל לעיצוב כהה קבוע (תמיד dark) ללא תלות ב-theme של האפליקציה:

| אלמנט | לפני | אחרי |
|-------|------|------|
| פאנל ראשי | `bg-card` | `bg-slate-900` |
| כותרת | `bg-muted/30` | `bg-slate-800` |
| גבולות | `border-border` | `border-slate-700` |
| טקסט כותרת | `text-foreground` | `text-white` |
| טקסט משני | `text-muted-foreground` | `text-slate-400` |
| הודעת מקס | `bg-muted` | `bg-slate-800` |
| קונטקסט שאלה | `bg-primary/5` | `bg-slate-800/50` |
| שטח כפתורים | `bg-muted/20` | `bg-slate-800/30` |
| שדה קלט | default | `bg-slate-800 border-slate-700 text-white` |

### קובץ לעדכון

`src/components/max/MaxChatPanel.tsx`

### שינויי קוד עיקריים

```typescript
// פאנל ראשי - שורה 124
className="... bg-slate-900 border-r border-slate-700 ..."

// כותרת - שורה 127
className="... bg-slate-800 border-b border-slate-700"

// טקסט כותרת - שורה 133
className="font-bold text-white"

// טקסט משני - שורה 134
className="text-xs text-slate-400"

// קונטקסט שאלה - שורה 160
className="p-3 bg-slate-800/50 border-b border-slate-700"

// הודעת מקס - שורה 204
className="bg-slate-800 text-slate-100 rounded-tl-sm"

// אזור כפתורים - שורה 252
className="... bg-slate-800/30 border-t border-slate-700"

// אזור קלט - שורה 277
className="p-4 border-t border-slate-700"

// שדה הקלט - שורה 279-287
className="flex-1 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
```

### תוצאה צפויה

- פאנל מקס יופיע תמיד בעיצוב כהה
- ייראה מודרני ונעים לעיניים
- יבלוט מהרקע הבהיר של האפליקציה
- הודעות יהיו קריאות עם ניגודיות טובה

