// Max greeting messages based on context
import { getTimeBasedGreeting } from './greetings';

// Types for Max moods - must match MaxMood from MaxContext (4 moods only)
export type MaxGreetingMood = 'default' | 'excited' | 'cool' | 'sleepy';

export interface MaxGreeting {
  message: string;
  delay?: number; // delay before showing in ms
  mood?: MaxGreetingMood; // mood to show with this message
}

// First time user enters the system - comprehensive onboarding with group encouragement
export function getFirstTimeGreeting(studentName: string): MaxGreeting[] {
  const greeting = getTimeBasedGreeting();
  return [
    { message: `${greeting}, ${studentName}! 👋`, delay: 500, mood: 'excited' },
    { message: `אני מקס, מלווה הלמידה האישי שלך!`, delay: 3000, mood: 'excited' },
    { message: `אני כאן כדי לעזור לך לפתור בעיות ולחשוב נכון 💡`, delay: 6000, mood: 'default' },
    { message: `לחץ עליי בכל שלב כדי לקבל רמזים ועזרה!`, delay: 9000, mood: 'excited' },
    { message: `זכור - אתם קבוצה! כשתקועים, דברו ביניכם 💬`, delay: 12000, mood: 'cool' },
    { message: `בוא נתחיל! בחר נושא מהרשימה 🚀`, delay: 15000, mood: 'excited' },
  ];
}

// Returning user greeting - shorter and friendly with group emphasis (12 variations)
export function getReturningGreeting(studentName: string): MaxGreeting[] {
  const greeting = getTimeBasedGreeting();
  const greetings: Array<{ messages: string[]; moods: MaxGreetingMood[] }> = [
    // Original 4
    { messages: [`${greeting}, ${studentName}! 😊`, `מה דעתכם לעבוד יחד על המשימות היום? 🤝`], moods: ['excited', 'excited'] },
    { messages: [`היי ${studentName}! 👋`, `הקבוצה שלכם מחכה - בואו נתקדם יחד!`], moods: ['excited', 'cool'] },
    { messages: [`${greeting}! 🌟`, `יחד אתם חזקים יותר - תזכרו להשתמש בצ'אט הקבוצתי!`], moods: ['excited', 'default'] },
    { messages: [`שלום ${studentName}! 😄`, `יש חברים בקבוצה שיכולים לעזור - שתפו!`], moods: ['excited', 'excited'] },
    // New 8
    { messages: [`היוש ${studentName}! 🎉`, `מוכנים לגלות דברים מגניבים היום?`], moods: ['excited', 'cool'] },
    { messages: [`${greeting}, אלוף! ⭐`, `איזה כיף שחזרת - הקבוצה התגעגעה!`], moods: ['excited', 'excited'] },
    { messages: [`מה קורה ${studentName}? 😎`, `יש לי תחושה שהיום תגלו משהו מדהים!`], moods: ['cool', 'excited'] },
    { messages: [`אהלן! 🌈`, `החברים מחכים לכם - בואו נפצח ביחד כמה שאלות!`], moods: ['excited', 'excited'] },
    { messages: [`${greeting} ומזל טוב שבאת! 🎈`, `יום חדש = הזדמנות חדשה ללמוד!`], moods: ['excited', 'default'] },
    { messages: [`וואו, ${studentName}! 🚀`, `מוכנים להמריא לעוד הרפתקה לימודית?`], moods: ['excited', 'cool'] },
    { messages: [`היי חבר! 💫`, `יחד עם הקבוצה אין שאלה שלא תפתרו!`], moods: ['excited', 'excited'] },
    { messages: [`${greeting} ${studentName}! 🏆`, `בואו נהפוך את היום הזה למדהים!`], moods: ['cool', 'excited'] },
  ];
  
  const randomIndex = Math.floor(Math.random() * greetings.length);
  const selected = greetings[randomIndex];
  return selected.messages.map((msg, i) => ({ 
    message: msg, 
    delay: i * 2500 + 500,
    mood: selected.moods[i]
  }));
}

// When entering a new question/task group - with group collaboration encouragement (12+ topics)
export function getQuestionContextGreeting(topicName: string, questionText?: string): MaxGreeting[] {
  const topicGreetings: Record<string, Array<{ msg: string; mood: MaxGreetingMood }>> = {
    // Math topics
    'מתמטיקה': [
      { msg: `מתמטיקה! זה מרתק! 🧮`, mood: 'excited' },
      { msg: `עבדו יחד עם הקבוצה - יחד מפצחים כל שאלה! 💪`, mood: 'cool' },
    ],
    // Space topics
    'חלל': [
      { msg: `אוהו, חלל! 🚀`, mood: 'excited' },
      { msg: `שתפו את הקבוצה בגילויים שלכם! 👥`, mood: 'excited' },
    ],
    // Science topics
    'מדעים': [
      { msg: `מדעים! כיף לחקור! 🔬`, mood: 'excited' },
      { msg: `חוקרים טובים עובדים בקבוצות - מה אומרים החברים? 🤔`, mood: 'default' },
    ],
    // English/Languages
    'אנגלית': [
      { msg: `Let's practice English! 📚`, mood: 'cool' },
      { msg: `Practice together - it's more fun! 🎉`, mood: 'excited' },
    ],
    'שפות': [
      { msg: `Let's work on languages! 🌍`, mood: 'excited' },
      { msg: `Learning with friends is better! 👥`, mood: 'default' },
    ],
    // New topics
    'היסטוריה': [
      { msg: `היסטוריה! מסע בזמן! ⏳`, mood: 'excited' },
      { msg: `מי מוכן לגלות סיפורים מהעבר? 📜`, mood: 'excited' },
    ],
    'גיאוגרפיה': [
      { msg: `גיאוגרפיה! נטייל בעולם! 🌍`, mood: 'excited' },
      { msg: `תנו לקבוצה לעזור בניווט! 🧭`, mood: 'cool' },
    ],
    'ביולוגיה': [
      { msg: `ביולוגיה! עולם הטבע מחכה! 🌿`, mood: 'excited' },
      { msg: `חקרו יחד את פלאי החיים! 🦋`, mood: 'default' },
    ],
    'טכנולוגיה': [
      { msg: `טכנולוגיה! העתיד כאן! 🤖`, mood: 'cool' },
      { msg: `בואו נבנה משהו מגניב יחד! 🛠️`, mood: 'excited' },
    ],
    'אומנות': [
      { msg: `אומנות! הדמיון שלכם הוא הגבול! 🎨`, mood: 'excited' },
      { msg: `יצירתיות משותפת = קסם! ✨`, mood: 'excited' },
    ],
    'מוזיקה': [
      { msg: `מוזיקה! בואו ניצור הרמוניה! 🎵`, mood: 'excited' },
      { msg: `עבדו יחד כמו תזמורת! 🎻`, mood: 'default' },
    ],
    'ספורט': [
      { msg: `ספורט! קבוצה = כוח! ⚽`, mood: 'excited' },
      { msg: `עבודת צוות מנצחת! 🥇`, mood: 'cool' },
    ],
    'פיזיקה': [
      { msg: `פיזיקה! חוקי הטבע מסביבנו! ⚡`, mood: 'excited' },
      { msg: `נסו להסביר לקבוצה מה גיליתם! 🔍`, mood: 'default' },
    ],
    'כימיה': [
      { msg: `כימיה! יסודות ותגובות! ⚗️`, mood: 'excited' },
      { msg: `חקרו יחד כמו מדענים אמיתיים! 🧪`, mood: 'cool' },
    ],
  };
  
  // Find matching topic greeting
  let greetingMessages: Array<{ msg: string; mood: MaxGreetingMood }> = [
    { msg: `נושא מעניין! 📖`, mood: 'excited' },
    { msg: `עבדו יחד עם הקבוצה - יחד מפצחים כל שאלה! 💪`, mood: 'cool' },
  ];
  
  for (const [key, messages] of Object.entries(topicGreetings)) {
    if (topicName.includes(key)) {
      greetingMessages = messages;
      break;
    }
  }
  
  return greetingMessages.map((item, i) => ({ 
    message: item.msg, 
    delay: i * 2000 + 500,
    mood: item.mood
  }));
}

// Group encouragement messages - spontaneous reminders to use group chat (20 messages)
export function getGroupEncouragementMessage(): MaxGreeting {
  const messages: Array<{ message: string; mood: MaxGreetingMood }> = [
    // Original 8
    { message: "היי, חשבתם לשתף את הקבוצה בשאלה הזו? 🤔", mood: "excited" },
    { message: "יש לכם חברים מדהימים בקבוצה - נסו לעבוד יחד! 👥", mood: "excited" },
    { message: "טיפ שלי: דברו עם הקבוצה, ביחד אתם חזקים יותר! 💪", mood: "cool" },
    { message: "הצ'אט הקבוצתי פתוח - שווה להציץ! 💬", mood: "excited" },
    { message: "למידה היא ספורט קבוצתי! מי עוד עובד על זה? 🏆", mood: "excited" },
    { message: "פסס... יש עוד תלמידים מהקבוצה שלכם שעובדים עכשיו! 👀", mood: "excited" },
    { message: "ידעתם? קבוצות שעובדות יחד מצליחות יותר! 🌟", mood: "cool" },
    { message: "תקועים? החברים בקבוצה יכולים לעזור! 🤝", mood: "default" },
    // New 12
    { message: "הי, נסו לשאול מה החברים חושבים! 💭", mood: "default" },
    { message: "שני ראשים (או יותר!) טובים מאחד! 🧠🧠", mood: "excited" },
    { message: "פתחו את הצ'אט הקבוצתי - אולי מישהו כבר פתר! 🔓", mood: "excited" },
    { message: "עבודת צוות = כוח על! 💥", mood: "cool" },
    { message: "אל תשכחו - אתם לא לבד פה! הקבוצה איתכם! 🤗", mood: "default" },
    { message: "מה אם תשאלו את אחד החברים מה הוא חושב? 🎤", mood: "excited" },
    { message: "ביחד אתם יכולים לפצח כל דבר! 🔐➡️🔓", mood: "excited" },
    { message: "הידעתם? לפעמים חבר רואה משהו שאנחנו מפספסים! 👁️", mood: "excited" },
    { message: "נסו לחלוק את הרעיון עם הקבוצה - אולי הם יוסיפו משהו! ➕", mood: "default" },
    { message: "שיתוף פעולה זה הכוח הסודי שלכם! 🦸", mood: "cool" },
    { message: "כשעובדים ביחד, הלמידה הופכת להרבה יותר כיפית! 🎢", mood: "excited" },
    { message: "הקבוצה שלכם מחכה לשמוע מכם! 📣", mood: "excited" },
  ];
  const idx = Math.floor(Math.random() * messages.length);
  return { 
    message: messages[idx].message, 
    mood: messages[idx].mood
  };
}

// Encouragement messages when student is working (20 messages)
export function getEncouragementMessage(): string {
  const messages = [
    // Original 6
    `אתה מתקדם יפה! 💪`,
    `המשך כך! 🌟`,
    `נראה שאתה על הדרך הנכונה!`,
    `מעולה שאתה מנסה! 👏`,
    `כל ניסיון מקרב אותך לתשובה!`,
    `אני רואה שאתה חושב טוב!`,
    // New 14
    `וואו, איזו חשיבה! 🧠`,
    `זה בדיוק הכיוון! 🎯`,
    `אתם עושים עבודה מדהימה! ✨`,
    `כל שאלה שאתם שואלים מקרבת אתכם לתשובה!`,
    `אהבתי את הגישה שלכם! 🙌`,
    `ממש רואה התקדמות פה!`,
    `עוד קצת ואתם שם! 🏃`,
    `החשיבה שלכם מרשימה! 💡`,
    `זה מה שאני קורא לזה "לחשוב כמו מדען"! 🔬`,
    `אתם לא מוותרים - וזה מה שעושה אלופים! 🏆`,
    `הדרך הכי טובה ללמוד היא לנסות - ואתם עושים בדיוק את זה!`,
    `רואה שאתם משקיעים - כל הכבוד! 👊`,
    `התשובה כבר קרובה, אני מרגיש את זה! 🌈`,
    `איזה כיף לראות אתכם עובדים יחד! 🤝`,
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}

// Local storage key for tracking first visit
const FIRST_VISIT_KEY = 'max_first_visit_shown';
const QUESTION_VISITS_KEY = 'max_question_visits';

export function isFirstVisit(): boolean {
  return !localStorage.getItem(FIRST_VISIT_KEY);
}

export function markFirstVisitComplete(): void {
  localStorage.setItem(FIRST_VISIT_KEY, new Date().toISOString());
}

export function isFirstQuestionVisit(questionId: string): boolean {
  const visits = JSON.parse(localStorage.getItem(QUESTION_VISITS_KEY) || '{}');
  return !visits[questionId];
}

export function markQuestionVisited(questionId: string): void {
  const visits = JSON.parse(localStorage.getItem(QUESTION_VISITS_KEY) || '{}');
  visits[questionId] = new Date().toISOString();
  localStorage.setItem(QUESTION_VISITS_KEY, JSON.stringify(visits));
}
