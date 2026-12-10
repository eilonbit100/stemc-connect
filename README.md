# StemC

האתר StemC – בית ספר קיסריה הוא מערכת לימודית דיגיטלית לתלמידים ולמורים:

תלמידים נכנסים עם משתמש אישי, רואים נושאי לימוד ומגישים משימות.

מורים ומנהלים נכנסים למערכת ניהול תוצרים, בודקים הגשות, כותבים הערות ונותנים ציונים.

לכל משתמש יש הרשאה מוגדרת (תלמיד / מורה / מנהל).

המערכת מחוברת ל־Supabase לניהול משתמשים, מסד נתונים והרשאות.

בשלב הראשון נבנה שלד מאובטח: התחברות, הרשאות, ניתוב לפי תפקיד ומסכים בסיסיים. מחוברת ל־Supabase לניהול משתמשים, מסד נתונים והרשאות.

בשלב הראשון נבנה שלד מאובטח: התחברות, הרשאות, ניתוב לפי תפקיד ומסכים בסיסיים.

🔹 שלב 1 – שלד מערכת + Authentication + הרשאות

📌 את הפרומפט הבא שולחים עכשיו ל-Lovable, בלי להוסיף כלום.

🟦 פרומפט שלב 1 (להדבקה ב-Lovable)

בנה אתר Web רספונסיבי (Mobile-First) בשם:
“StemC – בית ספר קיסריה”,
כולו בעברית (RTL), מחובר ל-Supabase.

מטרה בשלב זה

לבנות שלד מערכת עובד ומאובטח הכולל:

התחברות משתמשים

ניהול תפקידים

ניתוב לפי הרשאה

מסכים ריקים (Skeleton) להמשך פיתוח

אין לממש עדיין משימות, קבצים או תכנים לימודיים.

🔐 Authentication (חובה)

להשתמש ב-Supabase Auth עם:

Email + Password

לכל משתמש user_id קבוע (UUID).

אין להסתמך על שם משתמש כמפתח.

לאפשר:

איפוס סיסמה

החלפת סיסמה

🗄️ Database – משתמשים והרשאות

ליצור טבלת profiles עם:

user_id (FK ל-auth.users)

role – אחד מהבאים:

admin

teacher

student

is_active (boolean)

🔒 אבטחה (RLS – חובה)

להפעיל Row Level Security.

משתמש לא פעיל (is_active = false) לא יכול לגשת למערכת.

אין לאפשר גישה למסכים לפי UI בלבד – רק לפי הרשאות מה-DB.

🧭 ניתוב אחרי התחברות

משתמש עם role = student ← דף פלייליסט נושאים (ריק בשלב זה)

משתמש עם role = teacher או admin ← דף תוצרים / ניהול (ריק בשלב זה)

🏠 מסכים שיש לבנות (שלד בלבד)

דף פתיחה / התחברות

כותרת:
StemC – בית ספר קיסריה

שדות:

אימייל

סיסמה

כפתור התחברות

קישור “שכחתי סיסמה”

דף פלייליסט נושאים (Student)

כותרת בלבד

טקסט:
“שלב זה – מסך שלד, תוכן יתווסף בהמשך”

דף תוצרים / ניהול (Teacher / Admin)

כותרת בלבד

טקסט:
“שלב זה – מסך שלד, תוכן יתווסף בהמשך”

🎨 עיצוב בסיסי

תמיכה מלאה ב-RTL

עיצוב נקי, בהיר או כהה (לא קריטי בשלב זה)

מבנה רספונסיבי למובייל

✅ מה נחשב הצלחה לשלב 1

לאחר הבנייה, צריך להתקיים:

ניתן ליצור משתמשים ב-Supabase

התחברות עובדת

ניתוב נכון לפי role

משתמש תלמיד לא יכול להגיע לדף מורה

משתמש מורה לא יכול להגיע לדף תלמיד

RLS פעיל

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://stemc-connect.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/637f7f93-c43e-4d96-87b5-601275b7097a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
