// Max greeting messages based on context
import { getTimeBasedGreeting } from './greetings';

// Types for Max moods - must match MaxMood from MaxContext
export type MaxGreetingMood = 'default' | 'gentle' | 'laughing' | 'excited' | 'cool' | 'wink' | 'thinking' | 'sad' | 'surprised' | 'sleepy';

export interface MaxGreeting {
  message: string;
  delay?: number; // delay before showing in ms
  mood?: MaxGreetingMood; // mood to show with this message
}

// First time user enters the system - comprehensive onboarding
export function getFirstTimeGreeting(studentName: string): MaxGreeting[] {
  const greeting = getTimeBasedGreeting();
  return [
    { message: `${greeting}, ${studentName}! 👋`, delay: 500, mood: 'wink' },
    { message: `אני מקס, מלווה הלמידה האישי שלך!`, delay: 3000, mood: 'excited' },
    { message: `אני כאן כדי לעזור לך לפתור בעיות ולחשוב נכון 💡`, delay: 6000, mood: 'gentle' },
    { message: `לחץ עליי בכל שלב כדי לקבל רמזים ועזרה!`, delay: 9000, mood: 'wink' },
    { message: `בוא נתחיל! בחר נושא מהרשימה 🚀`, delay: 12000, mood: 'excited' },
  ];
}

// Returning user greeting - shorter and friendly
export function getReturningGreeting(studentName: string): MaxGreeting[] {
  const greeting = getTimeBasedGreeting();
  const greetings: Array<{ messages: string[]; moods: MaxGreetingMood[] }> = [
    { messages: [`${greeting}, ${studentName}! 😊`, `טוב לראות אותך שוב!`], moods: ['wink', 'gentle'] },
    { messages: [`היי ${studentName}! 👋`, `מוכן להמשיך ללמוד?`], moods: ['excited', 'gentle'] },
    { messages: [`${greeting}! 🌟`, `בוא נמשיך מאיפה שהפסקנו!`], moods: ['wink', 'excited'] },
    { messages: [`שלום ${studentName}! 😄`, `אני כאן אם תצטרך עזרה!`], moods: ['laughing', 'gentle'] },
  ];
  
  const randomIndex = Math.floor(Math.random() * greetings.length);
  const selected = greetings[randomIndex];
  return selected.messages.map((msg, i) => ({ 
    message: msg, 
    delay: i * 2000 + 500,
    mood: selected.moods[i]
  }));
}

// When entering a new question/task group
export function getQuestionContextGreeting(topicName: string, questionText?: string): MaxGreeting[] {
  const topicGreetings: Record<string, string[]> = {
    // Math topics
    'מתמטיקה': [
      `מתמטיקה! זה מרתק! 🧮`,
      `נחשוב יחד על הבעיה הזו...`,
    ],
    // Space topics
    'חלל': [
      `אוהו, חלל! 🚀`,
      `הנושאים האלה מרתקים אותי!`,
    ],
    // Science topics
    'מדעים': [
      `מדעים! כיף לחקור! 🔬`,
      `בוא נגלה יחד!`,
    ],
    // English/Languages
    'אנגלית': [
      `Let's practice English! 📚`,
      `I'm here to help you learn!`,
    ],
    'שפות': [
      `Let's work on languages! 🌍`,
      `Practice makes perfect!`,
    ],
  };
  
  // Find matching topic greeting
  let greetingMessages: string[] = [
    `נושא מעניין! 📖`,
    `אני כאן אם תצטרך רמז!`,
  ];
  
  for (const [key, messages] of Object.entries(topicGreetings)) {
    if (topicName.includes(key)) {
      greetingMessages = messages;
      break;
    }
  }
  
  return greetingMessages.map((msg, i) => ({ message: msg, delay: i * 1500 + 500 }));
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
