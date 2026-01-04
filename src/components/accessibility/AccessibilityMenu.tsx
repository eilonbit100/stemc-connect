import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Type,
  Contrast,
  Link2,
  BookOpen,
  Pause,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { AccessibilitySettings } from "@/hooks/useAccessibility";

interface AccessibilityMenuProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AccessibilitySettings;
  onUpdateSetting: <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => void;
  onReset: () => void;
}

const FONT_SIZES: { value: AccessibilitySettings["fontSize"]; label: string }[] = [
  { value: "normal", label: "רגיל" },
  { value: "large", label: "גדול" },
  { value: "xlarge", label: "גדול מאוד" },
];

export function AccessibilityMenu({
  isOpen,
  onClose,
  settings,
  onUpdateSetting,
  onReset,
}: AccessibilityMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on escape
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    // Delay to prevent immediate close
    const timeout = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 100);

    return () => {
      clearTimeout(timeout);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const menu = (
    <div
      ref={menuRef}
      className={cn(
        "fixed bottom-36 left-4 z-[2147483646] w-72 rounded-xl border border-border bg-card p-4 shadow-lg",
        "animate-in slide-in-from-bottom-4 fade-in duration-200"
      )}
      role="dialog"
      aria-label="תפריט נגישות"
      dir="rtl"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">נגישות</h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="h-8 w-8"
          aria-label="סגור תפריט נגישות"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Font Size */}
      <div className="mb-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
          <Type className="h-4 w-4" />
          <span>גודל טקסט</span>
        </div>
        <div className="flex gap-2">
          {FONT_SIZES.map(({ value, label }) => (
            <Button
              key={value}
              variant={settings.fontSize === value ? "default" : "outline"}
              size="sm"
              onClick={() => onUpdateSetting("fontSize", value)}
              className="flex-1"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {/* Toggle Options */}
      <div className="space-y-3">
        {/* High Contrast */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-foreground">
            <Contrast className="h-4 w-4" />
            <span>ניגודיות גבוהה</span>
          </div>
          <Switch
            checked={settings.highContrast}
            onCheckedChange={(checked) => onUpdateSetting("highContrast", checked)}
            aria-label="ניגודיות גבוהה"
          />
        </div>

        {/* Highlight Links */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-foreground">
            <Link2 className="h-4 w-4" />
            <span>הדגשת קישורים</span>
          </div>
          <Switch
            checked={settings.highlightLinks}
            onCheckedChange={(checked) => onUpdateSetting("highlightLinks", checked)}
            aria-label="הדגשת קישורים"
          />
        </div>

        {/* Dyslexia Mode */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-foreground">
            <BookOpen className="h-4 w-4" />
            <span>מצב דיסלקציה</span>
          </div>
          <Switch
            checked={settings.dyslexiaMode}
            onCheckedChange={(checked) => onUpdateSetting("dyslexiaMode", checked)}
            aria-label="מצב דיסלקציה"
          />
        </div>

        {/* Pause Animations */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-foreground">
            <Pause className="h-4 w-4" />
            <span>עצירת אנימציות</span>
          </div>
          <Switch
            checked={settings.pauseAnimations}
            onCheckedChange={(checked) => onUpdateSetting("pauseAnimations", checked)}
            aria-label="עצירת אנימציות"
          />
        </div>
      </div>

      {/* Reset Button */}
      <div className="mt-4 border-t border-border pt-4">
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="w-full"
        >
          <RotateCcw className="ml-2 h-4 w-4" />
          איפוס הגדרות
        </Button>
      </div>
    </div>
  );

  return createPortal(menu, document.body);
}
