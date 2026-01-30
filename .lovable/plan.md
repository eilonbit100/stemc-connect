
# שיפור בר החברים בצ'אט הקבוצתי

## מצב נוכחי

### הבעיות:
1. **הבר לא מציג את כל החברים כראוי** - כרגע הקוד נראה תקין אבל יש בעיית RLS שמונעת מתלמידים לראות פרופילים של תלמידים אחרים
2. **אין מידע על "נראה לאחרונה"** - אין שדה `last_seen` בטבלת profiles
3. **לחיצה על חבר מציגה רק tooltip פשוט** - צריך להציג מידע מפורט יותר

---

## שינויים נדרשים

### 1. שמירת "נראה לאחרונה" במסד הנתונים

**הוספת עמודה לטבלה:**
```sql
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;
```

**מדיניות RLS שמאפשרת לתלמידים לראות last_seen של חברי הקבוצה:**
```sql
-- מדיניות שמאפשרת לתלמידים לראות פרופילים של חברי הקבוצה שלהם
CREATE POLICY "Students can view group members basic info"
ON public.profiles FOR SELECT
TO authenticated
USING (
  class_id = (SELECT class_id FROM profiles WHERE user_id = auth.uid())
  AND group_number = (SELECT group_number FROM profiles WHERE user_id = auth.uid())
);
```

### 2. עדכון useOnlinePresence Hook

**שינויים:**
- שמירת `last_seen_at` כשמשתמש עוזב (presence leave)
- שמירת מפת פרטי presence עם online_at לכל משתמש
- החזרת פונקציה `getLastSeen(userId)` שמחזירה את הזמן האחרון שמשתמש היה מחובר

```typescript
// הוספת state למעקב אחרי זמני חיבור
const [presenceData, setPresenceData] = useState<Map<string, { online_at: string }>>(new Map());

// עדכון last_seen_at כשמשתמש עוזב
.on('presence', { event: 'leave' }, async ({ key }) => {
  // עדכון ב-DB
  await supabase
    .from('profiles')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('user_id', key);
});
```

### 3. עדכון useGroupMembers Hook

**הרחבת הנתונים שמוחזרים:**
```typescript
export interface GroupMember {
  user_id: string;
  full_name: string | null;
  last_seen_at: string | null; // הוספה
}

// הוספת last_seen_at לשאילתה
.select('user_id, full_name, last_seen_at')
```

### 4. שיפור UI של בר החברים

**שינויים ב-GroupChat.tsx:**
- החלפת Tooltip ב-Popover עבור לחיצה
- הצגת מידע מפורט: שם, סטטוס (מחובר/לא מחובר), ו"נראה לאחרונה"
- חיווי ויזואלי ברור יותר עם ring ירוק סביב אווטארים של מחוברים

```tsx
// במקום Tooltip - שימוש ב-Popover
<Popover>
  <PopoverTrigger asChild>
    <div className="relative cursor-pointer">
      <Avatar className={cn(
        "h-8 w-8 border-2 transition-all",
        member.isSelf ? "border-primary" : "border-transparent",
        isUserOnline(member.user_id) && "ring-2 ring-green-500 ring-offset-2"
      )}>
        <AvatarFallback>...</AvatarFallback>
      </Avatar>
      {isUserOnline(member.user_id) && (
        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
      )}
    </div>
  </PopoverTrigger>
  <PopoverContent className="w-56">
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Avatar>...</Avatar>
        <div>
          <p className="font-medium">{member.full_name}</p>
          {member.isSelf && <span className="text-xs text-muted-foreground">(את/ה)</span>}
        </div>
      </div>
      <div className="text-sm">
        {isUserOnline(member.user_id) ? (
          <span className="flex items-center gap-1 text-green-600">
            <Circle className="h-2 w-2 fill-current" /> מחובר/ת עכשיו
          </span>
        ) : (
          <span className="text-muted-foreground">
            נראה לאחרונה: {formatLastSeen(member.last_seen_at)}
          </span>
        )}
      </div>
    </div>
  </PopoverContent>
</Popover>
```

### 5. פונקציית עזר לפורמט "נראה לאחרונה"

```typescript
function formatLastSeen(dateStr: string | null): string {
  if (!dateStr) return 'לא זמין';
  
  const date = new Date(dateStr);
  const now = new Date();
  const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  
  if (diffMinutes < 1) return 'הרגע';
  if (diffMinutes < 60) return `לפני ${diffMinutes} דקות`;
  
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `לפני ${diffHours} שעות`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'אתמול';
  if (diffDays < 7) return `לפני ${diffDays} ימים`;
  
  return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
}
```

---

## קבצים שישתנו

| קובץ | סוג שינוי |
|------|----------|
| Database migration | יצירת עמודה `last_seen_at` + מדיניות RLS |
| `src/hooks/useOnlinePresence.ts` | הוספת עדכון last_seen_at כשמשתמש עוזב |
| `src/hooks/useGroupMembers.ts` | הוספת last_seen_at לשאילתה |
| `src/components/student/GroupChat.tsx` | שיפור UI עם Popover ו-ring ירוק |

---

## תוצאה צפויה

1. **תמיד יוצגו כל חברי הקבוצה** בבר העליון
2. **ring ירוק סביב אווטאר** למשתמשים מחוברים
3. **לחיצה על אווטאר** תפתח popover עם:
   - שם המשתמש
   - סטטוס חיבור (מחובר עכשיו / נראה לאחרונה)
   - זמן אחרון שנראה בפורמט ידידותי

---

## בדיקות קבלה

1. להתחבר עם שני תלמידים מאותה קבוצה
2. לפתוח את הצ'אט ולוודא ששני האווטארים מופיעים
3. לוודא שהמחובר מקבל ring ירוק
4. ללחוץ על אווטאר ולראות את ה-popover עם הפרטים
5. לנתק אחד התלמידים ולראות שה-ring נעלם וה-"נראה לאחרונה" מתעדכן
