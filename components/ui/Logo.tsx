"use client";

import { useStore } from "@/components/providers/StoreContext";
import { cn, pick } from "@/lib/utils";

type LogoProps = {
  className?: string;
  showTagline?: boolean;
  tone?: "auto" | "light";
  markOnly?: boolean;
};

/**
 * نشان کدرا: یک کاشی برند با براکت‌های کد و نقطه اکسنت.
 * نام و شعار برند از پنل ادمین خوانده می‌شود.
 */
export function Logo({ className, showTagline = true, tone = "auto", markOnly = false }: LogoProps) {
  const { config, lang } = useStore();
  const brand = pick(config.general.brandName, lang);
  const tagline = pick(config.general.brandTagline, lang);

  return (
    <span className={cn("s-logo", tone === "light" && "s-logo--light", className)}>
      <span className="s-logo-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="40" height="40" fill="none">
          <rect x="1" y="1" width="38" height="38" rx="12" className="s-logo-mark-bg" />
          <path
            d="M15.5 13.2 9.6 20l5.9 6.8"
            className="s-logo-mark-stroke"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24.5 13.2 30.4 20l-5.9 6.8"
            className="s-logo-mark-stroke"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="2.7" className="s-logo-mark-dot" />
        </svg>
      </span>
      {!markOnly && (
        <span className="s-logo-copy">
          <span className="s-logo-name">{brand}</span>
          {showTagline && <span className="s-logo-tagline">{tagline}</span>}
        </span>
      )}
    </span>
  );
}
