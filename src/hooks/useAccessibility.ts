import { useState, useEffect, useCallback } from "react";

export interface AccessibilitySettings {
  fontSize: "normal" | "large" | "xlarge";
  highContrast: boolean;
  highlightLinks: boolean;
  dyslexiaMode: boolean;
  pauseAnimations: boolean;
}

const DEFAULT_SETTINGS: AccessibilitySettings = {
  fontSize: "normal",
  highContrast: false,
  highlightLinks: false,
  dyslexiaMode: false,
  pauseAnimations: false,
};

const STORAGE_KEY = "accessibility-settings";

export function useAccessibility() {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Apply settings to DOM
  useEffect(() => {
    const root = document.documentElement;

    // Font size
    root.classList.remove("a11y-font-large", "a11y-font-xlarge");
    if (settings.fontSize === "large") {
      root.classList.add("a11y-font-large");
    } else if (settings.fontSize === "xlarge") {
      root.classList.add("a11y-font-xlarge");
    }

    // High contrast
    root.classList.toggle("a11y-high-contrast", settings.highContrast);

    // Highlight links
    root.classList.toggle("a11y-highlight-links", settings.highlightLinks);

    // Dyslexia mode
    root.classList.toggle("a11y-dyslexia", settings.dyslexiaMode);

    // Pause animations
    root.classList.toggle("a11y-pause-animations", settings.pauseAnimations);

    // Save to localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const updateSetting = useCallback(<K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  return {
    settings,
    updateSetting,
    resetSettings,
    isMenuOpen,
    toggleMenu,
    closeMenu,
  };
}
