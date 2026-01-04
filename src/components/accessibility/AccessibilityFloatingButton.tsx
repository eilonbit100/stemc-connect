import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Accessibility } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

const USERWAY_SELECTORS = [
  "#userwayAccessibilityIcon",
  "div.userway",
  ".userway_p5",
  ".userway_p6",
  ".userway_buttons_wrapper",
].join(",");

function positionUserWay(el: HTMLElement) {
  // Put it above the chat button (chat is bottom-4 with h-14)
  el.style.left = "20px";
  el.style.right = "auto";
  el.style.bottom = "100px";
  el.style.zIndex = "2147483647";
}

export function AccessibilityFloatingButton() {
  const [mounted, setMounted] = useState(false);

  const findUserWayElement = useMemo(() => {
    return () => document.querySelector(USERWAY_SELECTORS) as HTMLElement | null;
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  // If UserWay is present but off-screen, keep trying to position it.
  useEffect(() => {
    if (!mounted) return;

    const intervalId = window.setInterval(() => {
      const el = findUserWayElement();
      if (el) positionUserWay(el);
    }, 1200);

    return () => window.clearInterval(intervalId);
  }, [findUserWayElement, mounted]);

  const handlePress = () => {
    console.log("[AccessibilityFloatingButton] pressed");

    toast.message("נגישות", {
      description: "מנסה לפתוח את תפריט הנגישות…",
      duration: 1500,
    });

    const el = findUserWayElement();
    if (el) {
      positionUserWay(el);
      el.click();
      return;
    }

    toast.error("תפריט הנגישות לא נטען", {
      description:
        "ייתכן שחוסם פרסומות/הגדרות אבטחה חוסמים את UserWay, או שה-Account ID לא תקין.",
      duration: 6000,
    });
  };

  const button = (
    <Button
      type="button"
      onPointerDown={handlePress}
      onClick={handlePress}
      size="icon"
      className="fixed bottom-20 left-4 z-[2147483647] h-14 w-14 rounded-full shadow-elegant pointer-events-auto"
      aria-label="נגישות"
      title="נגישות"
    >
      <Accessibility className="h-6 w-6" />
    </Button>
  );

  return mounted ? createPortal(button, document.body) : null;
}
