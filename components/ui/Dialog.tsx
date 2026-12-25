"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export type DialogVariant = "center" | "drawer-end" | "drawer-start" | "fullscreen";

type DialogProps = {
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
  label?: string;
  variant?: DialogVariant;
  className?: string;
  overlayClassName?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeOnBackdrop?: boolean;
  /** اگر true باشد، دیالوگ هنگام unmount فوکوس را به عنصر قبلی برنمی‌گرداند. */
  skipRestoreFocus?: boolean;
};

/**
 * پایه همه مودال‌ها و کشوها: پورتال به body، قفل اسکرول، تله فوکوس،
 * بستن با Escape/کلیک بیرون و بازگرداندن فوکوس به عنصر فراخوان.
 */
export function Dialog({
  onClose,
  children,
  labelledBy,
  label,
  variant = "center",
  className,
  overlayClassName,
  initialFocusRef,
  closeOnBackdrop = true,
  skipRestoreFocus = false,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTarget =
      initialFocusRef?.current ??
      panel?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
      panel ??
      null;
    // تأخیر کوتاه تا انیمیشن ورود شروع شود و عنصر قابل فوکوس باشد
    const focusTimer = window.setTimeout(() => {
      focusTarget?.focus({ preventScroll: true });
    }, 30);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const root = panelRef.current;
      if (!root) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true" && el.offsetParent !== null,
      );
      if (focusables.length === 0) {
        event.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || active === root || !root.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (!skipRestoreFocus && previousFocus && document.contains(previousFocus)) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [initialFocusRef, skipRestoreFocus]);

  const content = (
    <div
      className={cn("s-dialog-layer", `s-dialog-layer--${variant}`, overlayClassName)}
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cn("s-dialog-panel", `s-dialog-panel--${variant}`, className)}
      >
        {children}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}
