

## מערכת התראות לאדמינים כשנגמרים טוקנים (בלי שגיאה לתלמידים)

### מה יקרה

1. **תלמידים** - לא יראו הודעת שגיאה! במקום זה מקס יגיד משהו חביב כמו "אופס, אני צריך מנוחה קצרה 😴"
2. **מנהלים** - יקבלו התראה במערכת ההתראות הקיימת שצריך להוסיף קרדיטים

### איך זה יעבוד

| מצב | תלמידים רואים | מנהלים מקבלים |
|-----|---------------|----------------|
| שגיאה 429 (Rate Limit) | "מקס עסוק מאוד עכשיו, נסו שוב בעוד דקה 😅" | התראה: "מקס הגיע למגבלת קריאות" |
| שגיאה 402 (Payment) | "מקס לקח הפסקה קצרה 😴 נסו שוב מאוחר יותר" | התראה: "נגמרו הקרדיטים! צריך להוסיף טוקנים" |

### קבצים לעדכון

| קובץ | שינוי |
|------|-------|
| `supabase/functions/max-hint/index.ts` | שינוי התגובה ב-429/402 + שליחת התראה לאדמינים |
| `src/hooks/useMaxChat.ts` | טיפול בשגיאות עם הודעות ידידותיות לילדים |

### פרטים טכניים

#### שינויים ב-Edge Function

כשמתקבלת שגיאה 429 או 402:
1. שולחים התראה לכל האדמינים בטבלת `notifications`
2. מחזירים תשובה ידידותית לתלמיד (לא שגיאה!)

```typescript
// במקום להחזיר שגיאה - מחזירים תשובה ידידותית
if (response.status === 429 || response.status === 402) {
  // שליחת התראה לאדמינים
  await notifyAdmins(response.status);
  
  // תשובה ידידותית לתלמיד
  return new Response(JSON.stringify({
    message: response.status === 429 
      ? "אופס, יש לי הרבה עבודה עכשיו! 😅 נסו שוב בעוד כמה דקות, או דברו עם החברים בקבוצה!"
      : "אני לוקח הפסקה קצרה 😴 בינתיים, למה לא לנסות לחפש בגוגל יחד?",
    should_stop: false,
    suggest_group_chat: true,
    language: "he"
  }), { status: 200, headers: corsHeaders });
}
```

#### פונקציית שליחת התראה לאדמינים

```typescript
async function notifyAdmins(errorType: number) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // מציאת כל האדמינים
  const { data: admins } = await supabase
    .from('profiles')
    .select('user_id')
    .eq('role', 'admin');
  
  if (!admins?.length) return;
  
  const title = errorType === 429 
    ? "⚠️ מקס הגיע למגבלת קריאות"
    : "🚨 נגמרו הקרדיטים של מקס!";
    
  const message = errorType === 429
    ? "יש הרבה פניות למקס. התלמידים מקבלים הודעה ידידותית."
    : "צריך להוסיף טוקנים! התלמידים מקבלים הודעה ידידותית בינתיים.";
  
  // שליחת התראה לכל אדמין
  const notifications = admins.map(admin => ({
    user_id: admin.user_id,
    type: 'ai_limit',
    title,
    message,
  }));
  
  await supabase.from('notifications').insert(notifications);
}
```

#### שינויים ב-Frontend (useMaxChat.ts)

טיפול בתגובות עם `suggest_group_chat: true`:

```typescript
// אם מקס מציע צ'אט קבוצתי (גם במצב שגיאה)
if (data.suggest_group_chat) {
  setMood('sleepy'); // מצב רוח "עייף"
  // לא מציגים toast.error - הודעת מקס מספיקה
}
```

### תוצאה צפויה

- **תלמידים**: חווית משתמש רציפה, מקס נשאר "חי" ומעודד אותם לעבוד עם הקבוצה
- **מנהלים**: מקבלים התראה בזמן אמת כדי לטפל בבעיה לפני שהיא מורגשת
- **המערכת**: ממשיכה לעבוד בצורה חלקה בלי שהילדים יודעים שיש בעיה

