"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { cn } from "@/lib/utils";

const TONE_ICON = {
  success: CircleCheck,
  info: Info,
  error: CircleAlert,
} as const;

export function Toasts() {
  const { toasts, dismissToast, t } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="s-toasts" role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((item) => {
        const ToneIcon = TONE_ICON[item.tone];
        return (
          <div key={item.id} className={cn("s-toast", `s-toast--${item.tone}`)}>
            <ToneIcon size={18} strokeWidth={2} aria-hidden="true" />
            <span className="s-toast-message">{item.message}</span>
            <button
              type="button"
              className="s-toast-close"
              onClick={() => dismissToast(item.id)}
              aria-label={t("common.close")}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
