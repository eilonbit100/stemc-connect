export function getTimeBasedGreeting(): string {
  const hour = new Date().getHours();
  
  if (hour >= 5 && hour < 12) {
    return 'בוקר טוב';
  } else if (hour >= 12 && hour < 17) {
    return 'צהריים טובים';
  } else if (hour >= 17 && hour < 21) {
    return 'ערב טוב';
  } else {
    return 'לילה טוב';
  }
}
