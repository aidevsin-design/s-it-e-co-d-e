"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Type } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { cn } from "@/lib/utils";

/**
 * انتخابگر فونت سایت: همهٔ خانواده‌های موجود در public/fonts را نشان می‌دهد و
 * انتخاب کاربر را روی کل سایت اعمال می‌کند.
 */
export function FontSwitcher({ className }: { className?: string }) {
  const { font, fonts, setFont, lang, t } = useStore();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={cn("s-font-switch", className)}>
      <button
        type="button"
        className={cn("s-action-btn", open && "is-active")}
        onClick={() => setOpen((value) => !value)}
        aria-label={t("header.font")}
        title={t("header.font")}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Type size={19} aria-hidden="true" />
      </button>

      {open && (
        <div className="s-font-popover" role="dialog" aria-label={t("header.font")}>
          <div className="s-font-popover-head">
            <strong>{t("header.font")}</strong>
            <span>{lang === "fa" ? font.label : font.labelEn}</span>
          </div>
          <ul className="s-font-list">
            {fonts.map((item) => {
              const active = item.id === font.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={cn("s-font-option", active && "is-active")}
                    style={{ fontFamily: item.family || undefined }}
                    onClick={() => {
                      setFont(item.id);
                      setOpen(false);
                    }}
                    aria-pressed={active}
                  >
                    <span className="s-font-option-name">
                      {lang === "fa" ? item.label : item.labelEn}
                    </span>
                    {active && <Check size={15} aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <Link href="/typography" className="s-font-more" onClick={() => setOpen(false)}>
            {t("footer.linkFonts")}
          </Link>
        </div>
      )}
    </div>
  );
}
