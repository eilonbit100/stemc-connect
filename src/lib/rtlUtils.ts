/**
 * RTL Utilities for Hebrew text with emojis and punctuation
 * Ensures proper display of mixed content in RTL context
 */

// Regex to match emoji characters
const emojiRegex = /(\p{Emoji_Presentation}|\p{Extended_Pictographic})/gu;

/**
 * Wraps emoji characters in isolation spans to prevent RTL issues
 * This ensures emojis and punctuation marks display correctly in Hebrew text
 */
export function isolateEmojis(text: string): string {
  return text.replace(emojiRegex, '<bdi class="unicode-bidi-isolate">$1</bdi>');
}

/**
 * React-safe version that returns segments for mapping
 */
export function getTextSegments(text: string): Array<{ type: 'text' | 'emoji'; content: string }> {
  const segments: Array<{ type: 'text' | 'emoji'; content: string }> = [];
  let lastIndex = 0;
  
  const regex = /(\p{Emoji_Presentation}|\p{Extended_Pictographic})/gu;
  let match;
  
  while ((match = regex.exec(text)) !== null) {
    // Add text before emoji
    if (match.index > lastIndex) {
      segments.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }
    // Add emoji
    segments.push({ type: 'emoji', content: match[0] });
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < text.length) {
    segments.push({ type: 'text', content: text.slice(lastIndex) });
  }
  
  return segments;
}
