import { useEffect, useState } from 'react';

export type ThemeColor = 'default' | 'pink' | 'green' | 'purple' | 'orange';

const THEME_STORAGE_KEY = 'student-theme-color';

export function useTheme() {
  const [theme, setTheme] = useState<ThemeColor>('default');

  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as ThemeColor | null;
    if (savedTheme) {
      setTheme(savedTheme);
      applyTheme(savedTheme);
    }
  }, []);

  const applyTheme = (newTheme: ThemeColor) => {
    const root = document.documentElement;
    // Remove all theme classes
    root.classList.remove('theme-pink', 'theme-green', 'theme-purple', 'theme-orange');
    // Add new theme class if not default
    if (newTheme !== 'default') {
      root.classList.add(`theme-${newTheme}`);
    }
  };

  const changeTheme = (newTheme: ThemeColor) => {
    setTheme(newTheme);
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    applyTheme(newTheme);
  };

  return { theme, changeTheme };
}
