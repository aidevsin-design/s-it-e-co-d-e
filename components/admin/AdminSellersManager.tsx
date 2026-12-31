"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  ExternalLink,
  Globe,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react";
import type {
  AdminSellerApplication,
  SellerApplicationStatus,
} from "@/lib/repositories/sellers";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | SellerApplicationStatus;
type Notice = { kind: "ok" | "err"; text: string };

const STATUS_ORDER: SellerApplicationStatus[] = ["pending", "approved", "rejected"];

const STATUS_LABELS: Record<SellerApplicationStatus, string> = {
  pending: "در انتظار بررسی",
  approved: "تأییدشده",
  rejected: "ردشده",
};

const STATUS_TONES: Record<SellerApplicationStatus, string> = {
  pending: "pg-badge--warn",
  approved: "pg-badge--ok",
  rejected: "pg-badge--danger",
};

type ListResponse = {
  ok?: boolean;
  applications?: AdminSellerApplication[];
  error?: string;
};

type ActionResponse = {
  ok?: boolean;
  application?: AdminSellerApplication;
  error?: string;
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(date);
  } catch {
    return value;
  }
}

export function AdminSellersManager({
  initialApplications,
}: {
  initialApplications: AdminSellerApplication[];
}) {
  const [applications, setApplications] = useState<AdminSellerApplication[]>(initialApplications);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      all: applications.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const item of applications) result[item.status] += 1;
    return result;
  }, [applications]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return applications.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!query) return true;
      return [
        item.storeName,
        item.description,
        item.applicant.name.fa,
        item.applicant.name.en,
        item.applicant.email,
        item.applicant.phone,
        item.phone ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [applications, search, statusFilter]);

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/seller-applications?status=all", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as ListResponse | null;
      if (!response.ok || !data?.ok || !Array.isArray(data.applications)) {
        setNotice({ kind: "err", text: data?.error || "به‌روزرسانی درخواست‌ها ناموفق بود." });
        return;
      }
      setApplications(data.applications);
      setNotice({ kind: "ok", text: "فهرست درخواست‌های فروشندگی به‌روزرسانی شد." });
    } catch {
      setNotice({ kind: "err", text: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleReview(item: AdminSellerApplication, action: "approve" | "reject") {
    if (busyId) return;
    const label = action === "approve" ? "تأیید" : "رد";
    const confirmed = window.confirm(
      `درخواست فروشندگی «${item.storeName}» ${label} شود؟${
        action === "approve"
          ? " با تأیید، نقش فروشنده به حساب کاربر اضافه و پروفایل او منتشر می‌شود."
          : ""
      }`,
    );
    if (!confirmed) return;

    setBusyId(item.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/seller-applications/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: notes[item.id] ?? "" }),
      });
      const data = (await response.json().catch(() => null)) as ActionResponse | null;
      if (!response.ok || !data?.ok || !data.application) {
        setNotice({ kind: "err", text: data?.error || `${label} درخواست ناموفق بود.` });
        return;
      }
      const saved = data.application;
      setApplications((prev) =>
        prev.map((row) =>
          row.id === saved.id ? { ...row, ...saved, applicant: row.applicant } : row,
        ),
      );
      setNotes((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      setNotice({
        kind: "ok",
        text:
          action === "approve"
            ? `درخواست «${item.storeName}» تأیید شد و نقش فروشنده فعال گردید.`
            : `درخواست «${item.storeName}» رد شد.`,
      });
    } catch {
      setNotice({ kind: "err", text: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="a-shell a-products-shell">
      <div className="a-main ap-main">
        <header className="a-top">
          <div>
            <p className="a-eyebrow">مدیریت فروشگاه</p>
            <h1 className="a-title">درخواست‌های فروشندگی</h1>
            <p className="a-sub">
              درخواست‌های ثبت‌شدهٔ کاربران را بررسی کنید. با تأیید درخواست، نقش فروشنده به حساب کاربر
              اضافه می‌شود و پروفایل فروشگاه او با نام ثبت‌شده در فهرست عمومی فروشندگان منتشر می‌شود؛
              رد درخواست نقش تغییری ایجاد نمی‌کند.
            </p>
          </div>
          <div className="a-top-actions">
            <button
              type="button"
              className="a-btn a-btn--ghost"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
            >
              <RefreshCw size={16} aria-hidden="true" />
              {refreshing ? "در حال به‌روزرسانی..." : "به‌روزرسانی فهرست"}
            </button>
          </div>
        </header>

        {notice && (
          <div className={cn("a-status", notice.kind === "err" ? "is-err" : "is-ok")} role="status">
            {notice.text}
          </div>
        )}

        <section className="a-card">
          <div className="ap-toolbar">
            <div className="ap-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="جستجو با نام فروشگاه، نام متقاضی، ایمیل یا توضیحات…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="جستجوی درخواست‌های فروشندگی"
              />
            </div>
            <div className="ap-status-tabs" role="tablist" aria-label="فیلتر وضعیت درخواست">
              {(["all", ...STATUS_ORDER] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  className={cn("ap-status-tab", statusFilter === status && "is-active")}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "all" ? "همه" : STATUS_LABELS[status]}
                  <span>{(counts[status] ?? 0).toLocaleString("fa-IR")}</span>
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="ap-empty">
              <p>
                {applications.length === 0
                  ? "هنوز هیچ درخواست فروشندگی ثبت نشده است."
                  : "درخواستی با این فیلترها پیدا نشد."}
              </p>
            </div>
          ) : (
            <div className="sa-list">
              {filtered.map((item) => {
                const busy = busyId === item.id;
                const isPending = item.status === "pending";
                return (
                  <article key={item.id} className="sa-card">
                    <div className="sa-card-head">
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="pg-card-icon" aria-hidden="true">
                          <Store size={18} />
                        </span>
                        <div>
                          <strong>{item.storeName}</strong>
                          <div className="sa-meta">
                            <span>{item.applicant.name.fa}</span>
                            <span dir="ltr" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <Mail size={12} aria-hidden="true" /> {item.applicant.email}
                            </span>
                            {(item.phone || item.applicant.phone) && (
                              <span dir="ltr" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                <Phone size={12} aria-hidden="true" /> {item.phone || item.applicant.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span className={cn("pg-badge", STATUS_TONES[item.status])}>
                          {item.status === "approved" && <BadgeCheck size={12} aria-hidden="true" />}
                          {STATUS_LABELS[item.status]}
                        </span>
                        <span className="ao-date" style={{ fontSize: "0.74rem", color: "var(--s-muted)" }}>
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="sa-note">{item.description}</div>

                    {(item.website || item.phone) && (
                      <div className="sa-meta">
                        {item.website && (
                          <a
                            href={item.website}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="pg-link"
                            dir="ltr"
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.76rem" }}
                          >
                            <Globe size={12} aria-hidden="true" />
                            {item.website}
                            <ExternalLink size={11} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}

                    {item.status !== "pending" && (item.reviewNote || item.reviewedAt) && (
                      <div className="sa-meta">
                        {item.reviewedAt && <span>بررسی‌شده در {formatDate(item.reviewedAt)}</span>}
                        {item.reviewNote && <span>یادداشت: {item.reviewNote}</span>}
                      </div>
                    )}

                    {isPending && (
                      <div className="sa-actions">
                        <input
                          type="text"
                          value={notes[item.id] ?? ""}
                          onChange={(event) =>
                            setNotes((prev) => ({ ...prev, [item.id]: event.target.value }))
                          }
                          placeholder="یادداشت بررسی (اختیاری، حداکثر ۵۰۰ کاراکتر)"
                          maxLength={500}
                          disabled={busy}
                          aria-label={`یادداشت بررسی برای ${item.storeName}`}
                          style={{ flex: "1 1 220px" }}
                        />
                        <button
                          type="button"
                          className="a-btn a-btn--primary"
                          onClick={() => void handleReview(item, "approve")}
                          disabled={busy || Boolean(busyId)}
                        >
                          <Check size={15} aria-hidden="true" />
                          {busy ? "در حال ثبت..." : "تأیید و انتشار"}
                        </button>
                        <button
                          type="button"
                          className="a-btn a-btn--ghost"
                          onClick={() => void handleReview(item, "reject")}
                          disabled={busy || Boolean(busyId)}
                        >
                          <X size={15} aria-hidden="true" />
                          رد درخواست
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
