// Max greeting messages based on context
import { getTimeBasedGreeting } from './greetings';

// Types for Max moods - must match MaxMood from MaxContext
export type MaxGreetingMood = 'default' | 'gentle' | 'laughing' | 'excited' | 'cool' | 'wink' | 'thinking' | 'sad' | 'surprised' | 'sleepy';

export interface MaxGreeting {
  message: string;
  delay?: number; // delay before showing in ms
  mood?: MaxGreetingMood; // mood to show with this message
}

// First time user enters the system - comprehensive onboarding with group encouragement
export function getFirstTimeGreeting(studentName: string): MaxGreeting[] {
  const greeting = getTimeBasedGreeting();
  return [
    { message: `${greeting}, ${studentName}! 👋`, delay: 500, mood: 'wink' },
    { message: `אני מקס, מלווה הלמידה האישי שלך!`, delay: 3000, mood: 'excited' },
    { message: `אני כאן כדי לעזור לך לפתור בעיות ולחשוב נכון 💡`, delay: 6000, mood: 'gentle' },
    { message: `לחץ עליי בכל שלב כדי לקבל רמזים ועזרה!`, delay: 9000, mood: 'wink' },
    { message: `זכור - אתם קבוצה! כשתקועים, דברו ביניכם 💬`, delay: 12000, mood: 'cool' },
    { message: `בוא נתחיל! בחר נושא מהרשימה 🚀`, delay: 15000, mood: 'excited' },
  ];
}

// Returning user greeting - shorter and friendly with group emphasis
export function getReturningGreeting(studentName: string): MaxGreeting[] {
  const greeting = getTimeBasedGreeting();
  const greetings: Array<{ messages: string[]; moods: MaxGreetingMood[] }> = [
    { messages: [`${greeting}, ${studentName}! 😊`, `מה דעתכם לעבוד יחד על המשימות היום? 🤝`], moods: ['wink', 'excited'] },
    { messages: [`היי ${studentName}! 👋`, `הקבוצה שלכם מחכה - בואו נתקדם יחד!`], moods: ['excited', 'cool'] },
    { messages: [`${greeting}! 🌟`, `יחד אתם חזקים יותר - תזכרו להשתמש בצ'אט הקבוצתי!`], moods: ['wink', 'gentle'] },
    { messages: [`שלום ${studentName}! 😄`, `יש חברים בקבוצה שיכולים לעזור - שתפו!`], moods: ['laughing', 'wink'] },
  ];
  
  const randomIndex = Math.floor(Math.random() * greetings.length);
  const selected = greetings[randomIndex];
  return selected.messages.map((msg, i) => ({ 
    message: msg, 
    delay: i * 2500 + 500,
    mood: selected.moods[i]
  }));
}

// When entering a new question/task group - with group collaboration encouragement
export function getQuestionContextGreeting(topicName: string, questionText?: string): MaxGreeting[] {
  const topicGreetings: Record<string, Array<{ msg: string; mood: MaxGreetingMood }>> = {
    // Math topics
    'מתמטיקה': [
      { msg: `מתמטיקה! זה מרתק! 🧮`, mood: 'excited' },
      { msg: `עבדו יחד עם הקבוצה - יחד מפצחים כל שאלה! 💪`, mood: 'cool' },
    ],
    // Space topics
    'חלל': [
      { msg: `אוהו, חלל! 🚀`, mood: 'surprised' },
      { msg: `שתפו את הקבוצה בגילויים שלכם! 👥`, mood: 'wink' },
    ],
    // Science topics
    'מדעים': [
      { msg: `מדעים! כיף לחקור! 🔬`, mood: 'excited' },
      { msg: `חוקרים טובים עובדים בקבוצות - מה אומרים החברים? 🤔`, mood: 'thinking' },
    ],
    // English/Languages
    'אנגלית': [
      { msg: `Let's practice English! 📚`, mood: 'cool' },
      { msg: `Practice together - it's more fun! 🎉`, mood: 'excited' },
    ],
    'שפות': [
      { msg: `Let's work on languages! 🌍`, mood: 'wink' },
      { msg: `Learning with friends is better! 👥`, mood: 'gentle' },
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

// Group encouragement messages - spontaneous reminders to use group chat
export function getGroupEncouragementMessage(): MaxGreeting {
  const messages: Array<{ message: string; mood: MaxGreetingMood }> = [
    { message: "היי, חשבתם לשתף את הקבוצה בשאלה הזו? 🤔", mood: "wink" },
    { message: "יש לכם חברים מדהימים בקבוצה - נסו לעבוד יחד! 👥", mood: "excited" },
    { message: "טיפ שלי: דברו עם הקבוצה, ביחד אתם חזקים יותר! 💪", mood: "cool" },
    { message: "הצ'אט הקבוצתי פתוח - שווה להציץ! 💬", mood: "wink" },
    { message: "למידה היא ספורט קבוצתי! מי עוד עובד על זה? 🏆", mood: "laughing" },
    { message: "פסס... יש עוד תלמידים מהקבוצה שלכם שעובדים עכשיו! 👀", mood: "surprised" },
    { message: "ידעתם? קבוצות שעובדות יחד מצליחות יותר! 🌟", mood: "cool" },
    { message: "תקועים? החברים בקבוצה יכולים לעזור! 🤝", mood: "gentle" },
  ];
  const idx = Math.floor(Math.random() * messages.length);
  return { 
    message: messages[idx].message, 
    mood: messages[idx].mood
  };
}

// Encouragement messages when student is working
export function getEncouragementMessage(): string {
  const messages = [
    `אתה מתקדם יפה! 💪`,
    `המשך כך! 🌟`,
    `נראה שאתה על הדרך הנכונה!`,
    `מעולה שאתה מנסה! 👏`,
    `כל ניסיון מקרב אותך לתשובה!`,
    `אני רואה שאתה חושב טוב!`,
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
