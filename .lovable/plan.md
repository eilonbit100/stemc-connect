
# תיקון שגיאת 401 ביצירת משתמש חדש

## הבעיה

כאשר מנהל מנסה ליצור משתמש חדש, המערכת מחזירה שגיאת 401 כי:
1. משתמשים נמחקו מהמערכת
2. ה-session של המשתמש המחובר עדיין שמור בדפדפן אבל מפנה למשתמש שנמחק
3. ה-JWT לא תקף יותר

## פתרון

הוספת טיפול בשגיאות 401 ב-CreateUserDialog להתנתק אוטומטית כשה-session לא תקף.

## שינויים נדרשים

### 1. עדכון CreateUserDialog.tsx

הוספת טיפול בשגיאת 401 שגורם להתנתקות אוטומטית:

```typescript
onError: (error: Error) => {
  const message = error.message || 'שגיאה ביצירת המשתמש';
  
  // Handle 401 - session is invalid, sign out
  if (message.includes('401') || message.includes('Unauthorized') || 
      message.includes('טוקן') || message.includes('להתחבר מחדש')) {
    toast.error('הסשן פג תוקף', {
      description: 'אתה מתנתק ותצטרך להתחבר מחדש',
    });
    // Sign out after a short delay
    setTimeout(async () => {
      await supabase.auth.signOut();
      window.location.href = '/auth';
    }, 1500);
    return;
  }
  // ... rest of error handling
}
```

### 2. הוספת import עבור supabase

הוספת import ל-supabase client אם לא קיים (כבר קיים בקובץ).

## הסבר טכני

כאשר:
- משתמש מחובר עם JWT
- המשתמש נמחק מ-auth.users (על ידי מנהל אחר)
- ה-JWT עדיין קיים ב-localStorage

התוצאה:
- כל קריאה ל-edge function עם ה-JWT הזה תיכשל
- ה-edge function מחזיר 401 כי המשתמש לא קיים
- צריך להתנתק ולהתחבר מחדש

## פעולות נוספות אפשריות

1. הוספת interval שבודק את תקינות ה-session כל כמה דקות
2. הוספת טיפול דומה בכל edge function שמשתמש ב-Authorization header
