

## הרחבת מסנן קללות לאנגלית וספרדית

### מצב נוכחי

הקוד הקיים ב-`supabase/functions/moderate-chat/index.ts` כולל שני שכבות הגנה:

1. **AI Moderation (ראשי)**: משתמש ב-Gemini AI לבדוק הודעות
2. **Fallback Filter (גיבוי)**: רשימת מילים חסומות כשה-AI לא זמין

רשימת המילים הנוכחית כוללת:
- **עברית**: כוס, זין, זונה, שרמוטה, בן זונה, וכו'
- **אנגלית בסיסית**: fuck, shit, bitch, ass, dick, pussy, whore, slut, bastard, idiot, stupid, retard, moron, dumb

### מה חסר

1. **אנגלית מורחבת**: וריאציות נפוצות, קיצורים, טקסט ספאם
2. **ספרדית**: מילים פוגעניות בספרדית
3. **וריאציות טקסט**: החלפות אותיות (a→@, e→3, i→1)

---

## הפתרון המוצע

### הרחבת רשימת המילים החסומות

```typescript
const BLOCKED_WORDS = [
  // Hebrew (עברית)
  'כוס', 'זין', 'זונה', 'שרמוטה', 'מזדיין', 'חרא', 'תחתך', 'בן זונה', 'בת זונה',
  'אמאשך', 'מניאק', 'דפוק', 'מפגר', 'אידיוט', 'טמבל', 'חמור', 'מטומטם',
  'זיין', 'תזדיין', 'כוסית', 'זונות', 'מזדיינת',
  
  // English - Common profanity
  'fuck', 'fucking', 'fucked', 'fucker', 'fck', 'fuk', 'f*ck',
  'shit', 'shitting', 'bullshit', 'sh1t', 'sht',
  'bitch', 'bitches', 'b1tch',
  'ass', 'asshole', 'a$$', '@ss',
  'dick', 'dickhead', 'd1ck',
  'pussy', 'puss',
  'whore', 'slut', 'skank',
  'bastard', 'cunt', 'c*nt',
  'damn', 'dammit', 'goddamn',
  'crap', 'piss',
  
  // English - Slurs & offensive terms
  'idiot', 'stupid', 'retard', 'retarded', 'moron', 'dumb', 'dumbass',
  'loser', 'pathetic', 'worthless',
  'faggot', 'fag', 'gay' (כהעלבה),
  'nigger', 'nigga', 'n1gga',
  'kike', 'spic', 'chink', 'wetback',
  
  // English - Harassment
  'kill yourself', 'kys', 'die', 'suicide',
  'hate you', 'ugly', 'fat', 'fatty',
  
  // Spanish - Profanity (ספרדית)
  'puta', 'puto', 'hijo de puta', 'hijueputa',
  'mierda', 'cagada', 'coño',
  'verga', 'polla', 'chingar', 'chingada',
  'pendejo', 'pendeja', 'cabron', 'cabrón',
  'joder', 'jodido', 'jodida',
  'culo', 'cagar',
  'marica', 'maricón', 'maricon',
  'gilipollas', 'imbécil', 'imbecil',
  'estúpido', 'estupido', 'idiota',
  'zorra', 'perra',
  'maldito', 'maldita',
  'carajo', 'cojones',
  'chinga tu madre', 'ctm',
  'concha', 'conchatumadre',
  'boludo', 'pelotudo',
  'culero', 'culera',
  'mamón', 'mamon',
  'pinche', 'güey', 'guey'
];
```

### פונקציית נרמול טקסט

כדי לתפוס וריאציות כמו `f*ck`, `sh1t`, `@ss`:

```typescript
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[3€]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[5\$]/g, 's')
    .replace(/[7]/g, 't')
    .replace(/[*]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
```

### עדכון לוגיקת הבדיקה

```typescript
// Fallback: basic word filter when AI is unavailable
const normalizedMessage = normalizeText(message);
const foundBlockedWord = BLOCKED_WORDS.find(word => {
  const normalizedWord = normalizeText(word);
  // Check for exact word match or as part of the message
  const regex = new RegExp(`(^|\\s|[^a-zא-ת])${normalizedWord}([^a-zא-ת]|\\s|$)`, 'i');
  return regex.test(normalizedMessage) || normalizedMessage.includes(normalizedWord);
});
```

---

## פרטים טכניים

### קובץ לעדכון
`supabase/functions/moderate-chat/index.ts`

### שינויים נדרשים

1. **הרחבת מערך `BLOCKED_WORDS`** (שורות 10-15):
   - הוספת מילים באנגלית מורחבת
   - הוספת מילים בספרדית
   - הוספת וריאציות נפוצות

2. **הוספת פונקציית `normalizeText`** (לפני שורה 17):
   - נרמול אותיות לתפיסת החלפות (a→@, e→3, וכו')

3. **עדכון לוגיקת הבדיקה** (שורות 138-149 ו-165-173):
   - שימוש בנרמול לפני בדיקה
   - שימוש ב-regex לתפיסה מדויקת יותר

### הערה על ה-AI

ה-AI Moderation (Gemini) כבר אמור לתפוס קללות בכל שפה, כי ההוראה שלו היא גנרית:
> "קללות או שפה פוגענית"

אבל רשימת ה-Fallback חשובה למקרים שה-AI לא זמין או נכשל.

---

## בדיקות מומלצות

לאחר יישום:
1. שלח הודעות עם מילים מהרשימה בכל שפה
2. בדוק וריאציות כמו `f*ck`, `sh1t`, `@ss`
3. וודא שמילים לגיטימיות לא נחסמות בטעות (למשל "class" מכילה "ass")

