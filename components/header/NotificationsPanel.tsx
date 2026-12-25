"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Icon } from "@/lib/icons";
import { cn, pick } from "@/lib/utils";

export function NotificationsPanel({ open }: { open: boolean }) {
  const { t, lang, notifications, unreadCount, markAllNotificationsRead, markNotificationRead, user, config } = useStore();

  if (!config.elements.notifications || !user) return null;

  return (
    <div className={cn("s-notif-panel", open && "is-open")} role="dialog" aria-label={t("notifications.title")} aria-hidden={!open}>
      <div className="s-notif-head">
        <h3 className="s-notif-title">{t("notifications.title")}</h3>
        <div className="s-notif-head-meta">
          {unreadCount > 0 && <span className="s-notif-count">{t("notifications.unreadCount", { count: unreadCount })}</span>}
          {unreadCount > 0 && (
            <button type="button" className="s-notif-mark" onClick={markAllNotificationsRead}>
              {t("notifications.markAll")}
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="s-notif-empty">
          <div className="s-notif-empty-icon" aria-hidden="true">
            <Bell size={22} />
          </div>
          <p style={{ margin: 0, fontWeight: 700, color: "var(--s-ink)" }}>{t("notifications.empty")}</p>
          <p style={{ margin: "6px 0 0" }}>{t("notifications.emptyHint")}</p>
        </div>
      ) : (
        <ul className="s-notif-list">
          {notifications.map((n) => (
            <li key={n.id}>
              <Link
                href={n.href || "#"}
                className={cn("s-notif-item", n.unread && "is-unread")}
                onClick={() => markNotificationRead(n.id)}
              >
                <span className={cn("s-notif-icon", `tone-${n.tone}`)} aria-hidden="true">
                  <Icon name={n.icon} size={17} />
                </span>
                <span className="s-notif-body">
                  <span className="s-notif-row">
                    <span className="s-notif-item-title">{pick(n.title, lang)}</span>
                    <span className="s-notif-time">{pick(n.time, lang)}</span>
                  </span>
                  <span className="s-notif-text">{pick(n.body, lang)}</span>
                </span>
                {n.unread && <span className="s-notif-dot" aria-label={t("notifications.new")} />}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {notifications.length > 0 && (
        <div className="s-notif-foot">
          <Link className="s-notif-foot-link" href="/account/notifications">
            {t("notifications.open")}
          </Link>
        </div>
      )}
    </div>
  );
}
