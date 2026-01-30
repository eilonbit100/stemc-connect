

## תיקון תאימות תמונות מצבי הרוח של מקס

### הבעיה שזוהתה

לאחר בדיקה של הקוד, מצאתי שיש אי-עקביות בסטייל של תמונות מקס:
- **האווטר הראשי** (`MaxAvatar.tsx`) תוקן ומשתמש ב-`object-contain object-bottom`
- **פאנל הצ'אט** (`MaxChatPanel.tsx`) עדיין משתמש ב-`object-cover` ב-4 מקומות שונים

תמונות כמו `excited.png` (עם ידיים/אגודלים) עלולות להיחתך בפאנל הצ'אט.

### הפתרון

יישור כל תמונות מקס בפאנל הצ'אט לאותו סטייל כמו האווטר הראשי.

### קובץ לעדכון

| קובץ | שינוי | שורות |
|------|-------|-------|
| `src/components/max/MaxChatPanel.tsx` | שינוי מ-`object-cover` ל-`object-contain object-bottom` | 138, 182, 218, 247 |

### פרטים טכניים

**שורה 138 - אווטר בהדר:**
```tsx
// לפני
<img src={avatarImage} alt="מקס" className="w-full h-full object-cover" />

// אחרי  
<img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
```

**שורה 182 - אווטר במצב ריק:**
```tsx
// לפני
<img src={avatarImage} alt="מקס" className="w-full h-full object-cover" />

// אחרי
<img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
```

**שורה 218 - אווטר בהודעות:**
```tsx
// לפני
<img src={avatarImage} alt="מקס" className="w-full h-full object-cover" />

// אחרי
<img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
```

**שורה 247 - אווטר בזמן טעינה:**
```tsx
// לפני
<img src={avatarImage} alt="מקס" className="w-full h-full object-cover" />

// אחרי
<img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
```

### תוצאה צפויה

- כל תמונות מצבי הרוח של מקס יוצגו באופן עקבי בכל האפליקציה
- תמונות עם ידיים/אגודלים (כמו `excited.png`) לא ייחתכו
- מראה אחיד בין האווטר הראשי לבין האווטרים בפאנל הצ'אט

