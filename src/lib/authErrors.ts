export function isInvalidSessionError(message?: string): boolean {
  if (!message) return false;

  // Keep both English + Hebrew fragments because errors can come from the auth service,
  // backend functions, or our own localized toasts.
  const lower = message.toLowerCase();

  return (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('unauthorized') ||
    lower.includes('user_not_found') ||
    lower.includes('sub claim') ||
    lower.includes('non-2xx status code') || // Edge function errors
    message.includes('טוקן') ||
    message.includes('התחבר') ||
    message.includes('להתחבר מחדש')
  );
}
