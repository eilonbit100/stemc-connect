
## שדרוג ויזואלי להצגת משימות שהוגשו ומשימות עם ציון

### סקירה

המטרה היא לשפר את הויזואליות כדי שיהיה נוח יותר לראות:
1. **משימות שהוגשו לבדיקה** - הבחנה ברורה יותר בין סטטוסים
2. **משימות עם ציון** - הצגה בולטת ושונה כשהמשימה קיבלה ציון

### מצב נוכחי

**TaskItem.tsx (תצוגת משימות רגילות):**
- Badge עם צבע רקע קל וטקסט
- כל הסטטוסים נראים דומים מדי

**TaskGroupQuestionView.tsx (תצוגת שאלות):**
- Badge קטן בפינה
- ציון מוצג כ-Badge נפרד ירוק קטן

---

## שינויים מוצעים

### 1. TaskItem.tsx - שדרוג הסטטוסים

```text
┌──────────────────────────────────────────────────────────┐
│ 📋 משימה 1                    [⏳ ממתין לבדיקה]    ←   │
│    תיאור המשימה...                                       │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ 📋 משימה 2 ✅                  [ציון: 95]   [✅ אושר]  ← │  ← גבול ירוק
│    תיאור המשימה...                                       │
└──────────────────────────────────────────────────────────┘
```

**שינויים:**
- **pending_review**: צבע כתום/צהוב בולט יותר עם אייקון שעון מסתובב
- **approved עם ציון**: גבול ירוק לכל הכרטיס + Badge ציון בולט
- **returned**: צבע אדום-כתום עם אייקון חץ מסתובב

### 2. TaskGroupQuestionView.tsx - שדרוג שאלות

**שאלה שהוגשה לבדיקה:**
```text
┌─────────────────────────────────────────────────┐
│  ⏳  משימה 1                 [⏳ ממתין לבדיקה]  │  ← רקע כתום קל
│      ────────────────────────────────────────── │
│      תוכן השאלה...                              │
│      תשובה: ...                                 │
│      📁 קבצים: file.pdf                        │
└─────────────────────────────────────────────────┘
```

**שאלה עם ציון:**
```text
┌─────────────────────────────────────────────────┐
│  ✅  משימה 2                      [✅ אושר]    │  ← גבול ירוק
│      ─────────────────────────────────────────  │
│                    ⭐ ציון: 95 ⭐                │  ← תצוגה בולטת
│      ────────────────────────────────────────── │
│      תוכן השאלה...                              │
│      הערות המורה: מצוין!                        │
└─────────────────────────────────────────────────┘
```

### 3. TaskGroupCard.tsx - שדרוג כרטיס קבוצת משימות

הוספת אינדיקציה ויזואלית כשכל השאלות בקבוצה הושלמו ואושרו:
- גבול ירוק
- Badge "הושלם" ירוק בולט

---

## פרטים טכניים

### קובץ 1: TaskItem.tsx

**שינויים:**

1. **עדכון statusConfig** - צבעים בולטים יותר:
```typescript
const statusConfig = {
  not_submitted: {
    label: 'לא הוגש',
    icon: '❗',
    className: 'bg-destructive/20 text-destructive border-destructive/30',
    cardClassName: '',
  },
  draft: {
    label: 'בטיוטה',
    icon: '📝',
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300',
    cardClassName: '',
  },
  pending_review: {
    label: 'ממתין לבדיקה',
    icon: '⏳',
    className: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-300',
    cardClassName: 'border-amber-300/50 dark:border-amber-700/50',
  },
  returned: {
    label: 'הוחזר לתיקון',
    icon: '🔁',
    className: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-300',
    cardClassName: 'border-orange-300/50 dark:border-orange-700/50',
  },
  approved: {
    label: 'אושר',
    icon: '✅',
    className: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-400',
    cardClassName: 'border-green-400/50 dark:border-green-600/50 bg-green-50/50 dark:bg-green-900/10',
  },
};
```

2. **הוספת props חדשים** לתמיכה בציון:
```typescript
interface TaskItemProps {
  title: string;
  description?: string | null;
  status: TaskStatus;
  grade?: number | null; // חדש
  onClick?: () => void;
}
```

3. **תצוגת ציון בולטת** כש-grade קיים:
```typescript
{status === 'approved' && grade !== null && grade !== undefined && (
  <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-green-500 text-white font-bold text-sm">
    <Star className="h-4 w-4" />
    {grade}
  </div>
)}
```

### קובץ 2: TaskGroupQuestionView.tsx

**שינויים:**

1. **עדכון statusConfig** - צבעים בולטים יותר:
```typescript
const statusConfig = {
  draft: { 
    label: 'טיוטה', 
    icon: <Save className="h-3 w-3" />, 
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
    cardClassName: '',
  },
  submitted: { 
    label: 'נשלח לבדיקה', 
    icon: <Clock className="h-3 w-3" />, 
    className: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    cardClassName: 'border-amber-300 dark:border-amber-700',
  },
  waiting_review: { 
    label: 'ממתין לבדיקה', 
    icon: <Clock className="h-3 w-3" />, 
    className: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    cardClassName: 'border-amber-300 dark:border-amber-700',
  },
  returned: { 
    label: 'הוחזר לתיקון', 
    icon: <RotateCcw className="h-3 w-3" />, 
    className: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    cardClassName: 'border-orange-300 dark:border-orange-700',
  },
  approved: { 
    label: 'אושר', 
    icon: <CheckCircle2 className="h-3 w-3" />, 
    className: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
    cardClassName: 'border-green-400 dark:border-green-600 bg-green-50/30 dark:bg-green-900/10',
  },
};
```

2. **Card עם סטייל דינמי** לפי סטטוס:
```typescript
<Card 
  key={question.id} 
  className={cn(
    "animate-slide-up",
    statusInfo?.cardClassName
  )}
>
```

3. **תצוגת ציון משודרגת** - יותר בולטת:
```typescript
{existingAnswer?.grade !== null && existingAnswer?.grade !== undefined && (
  <div className="flex items-center justify-center gap-2 p-3 bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-lg border border-green-300 dark:border-green-700">
    <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
    <span className="text-lg font-bold text-green-700 dark:text-green-300">
      ציון: {existingAnswer.grade}
    </span>
    <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
  </div>
)}
```

### קובץ 3: TaskGroupCard.tsx

**שינויים:**

1. **הוספת אינדיקציה להשלמה מלאה**:
```typescript
// בתוך הקומפוננטה
const isFullyComplete = progress?.submitted === progress?.total && progress?.total > 0;

// בתצוגה - גבול ירוק כשהכל הושלם
<button
  className={cn(
    "...",
    isFullyComplete && !isDisabled && "border-green-400 dark:border-green-600"
  )}
>
```

2. **Badge "הושלם" ירוק** כשכל השאלות נשלחו:
```typescript
{isFullyComplete && !isDisabled && (
  <div className="absolute -top-2 -left-2 px-2 py-0.5 bg-green-500 text-white text-xs font-bold rounded-full">
    ✓ הושלם
  </div>
)}
```

---

## סיכום ויזואלי

| סטטוס | צבע נוכחי | צבע חדש | שינוי נוסף |
|-------|----------|--------|-----------|
| לא הוגש | אדום קל | אדום | ללא שינוי |
| טיוטה | אפור | אפור-כחלחל | ללא שינוי |
| ממתין לבדיקה | אפור | **כתום/צהוב** | גבול כתום לכרטיס |
| הוחזר לתיקון | אפור | **כתום** | גבול כתום לכרטיס |
| אושר | ירוק קל | **ירוק בולט** | גבול ירוק + רקע ירוק קל |
| עם ציון | Badge קטן | **תצוגה מרכזית בולטת** | כוכבים + gradient |

---

## קבצים לעדכון

1. `src/components/student/TaskItem.tsx` - שדרוג סטטוסים + תמיכה בציון
2. `src/components/student/TaskGroupQuestionView.tsx` - שדרוג סטטוסים + תצוגת ציון בולטת
3. `src/components/student/TaskGroupCard.tsx` - אינדיקציית השלמה מלאה
4. `src/hooks/useTasks.ts` - הוספת מידע על ציון (אופציונלי)
