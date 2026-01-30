import { useEffect, useState, useContext } from "react";
import { createPortal } from "react-dom";
import { Accessibility } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AccessibilityMenu } from "./AccessibilityMenu";
import { useAccessibility } from "@/hooks/useAccessibility";
import { useChatState } from "@/contexts/ChatContext";
import { MaxContext } from "@/contexts/MaxContext";

export function AccessibilityFloatingButton() {
  const [mounted, setMounted] = useState(false);
  const { isChatOpen } = useChatState();
  
  // Use context directly to handle case when MaxProvider might not be available
  const maxContext = useContext(MaxContext);
  const isMaxPanelOpen = maxContext?.isPanelOpen ?? false;
  
  const { settings, updateSetting, resetSettings, isMenuOpen, toggleMenu, closeMenu } =
    useAccessibility();

  useEffect(() => {
    setMounted(true);
  }, []);

  const button = (
    <>
      <Button
        type="button"
        onClick={toggleMenu}
        size="icon"
        className="fixed bottom-20 left-4 z-[2147483647] h-14 w-14 rounded-full shadow-elegant pointer-events-auto"
        aria-label="פתח תפריט נגישות"
        aria-expanded={isMenuOpen}
        aria-haspopup="dialog"
        title="נגישות"
      >
        <Accessibility className="h-6 w-6" />
      </Button>

      <AccessibilityMenu
        isOpen={isMenuOpen}
        onClose={closeMenu}
        settings={settings}
        onUpdateSetting={updateSetting}
        onReset={resetSettings}
      />
    </>
  );

  // Hide when chat or Max panel is open to prevent overlap
  if (isChatOpen || isMaxPanelOpen) return null;

  return mounted ? createPortal(button, document.body) : null;
}
