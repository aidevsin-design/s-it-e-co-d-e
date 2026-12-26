"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Ban,
  Download,
  FileUp,
  KeyRound,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Save,
  ShieldAlert,
} from "lucide-react";
import type { DeliverableStatus, DeliverableType, DeliverableView } from "@/lib/types";
import { cn } from "@/lib/utils";

type Notice = { kind: "ok" | "err"; text: string };
type BusyState = { id: string; kind: "upload" | "attach" | "revoke" };
type ActionResponse = { ok?: boolean; error?: string; code?: string };
type FetchResult =
  | { ok: true; deliverables: DeliverableView[] }
  | { ok: false; error: string };

const TYPE_LABELS: Record<DeliverableType, string> = {
  file: "فایل دانلودی",
  license: "کلید لایسنس",
  service: "توضیح سرویس",
};

const STATUS_LABELS: Record<DeliverableStatus, string> = {
  pending: "در انتظار محتوا",
  available: "آماده تحویل",
  delivered: "تحویل‌شده",
  revoked: "لغوشده",
};

const STATUS_TONES: Record<DeliverableStatus, string> = {
  pending: "is-pending",
  available: "is-available",
  delivered: "is-delivered",
  revoked: "is-revoked",
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(date);
  } catch {
    return iso;
  }
}

async function readJson(response: Response): Promise<ActionResponse | null> {
  try {
    return (await response.json()) as ActionResponse;
  } catch {
    return null;
  }
}

function errorText(data: ActionResponse | null, fallback: string): string {
  return typeof data?.error === "string" && data.error ? data.error : fallback;
}

/**
 * پنل مدیریت تحویل‌های یک سفارش در جزئیات سفارش ادمین:
 * فهرست تحویل‌ها را از API می‌گیرد و امکان آپلود فایل، ثبت کلید لایسنس/توضیح سرویس و لغو تحویل را می‌دهد.
 */
export function AdminDeliverablesPanel({ orderId, orderStatus }: { orderId: string; orderStatus: string }) {
  const [deliverables, setDeliverables] = useState<DeliverableView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<BusyState | null>(null);
  const [licenseDrafts, setLicenseDrafts] = useState<Record<string, string>>({});
  const [serviceDrafts, setServiceDrafts] = useState<Record<string, string>>({});

  const fetchDeliverables = useCallback(async (): Promise<FetchResult> => {
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/deliverables`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await readJson(response)) as (ActionResponse & { deliverables?: DeliverableView[] }) | null;
      if (!response.ok || !data?.ok || !Array.isArray(data.deliverables)) {
        return { ok: false, error: errorText(data, "دریافت فهرست تحویل‌ها ناموفق بود.") };
      }
      return { ok: true, deliverables: data.deliverables };
    } catch {
      return { ok: false, error: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." };
    }
  }, [orderId]);

  const applyResult = useCallback((result: FetchResult) => {
    if (result.ok) {
      setDeliverables(result.deliverables);
      setLoadError(null);
    } else {
      setLoadError(result.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await fetchDeliverables();
      if (!cancelled) applyResult(result);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchDeliverables, applyResult]);

  async function reload() {
    setLoading(true);
    applyResult(await fetchDeliverables());
  }

  async function refreshSilently() {
    applyResult(await fetchDeliverables());
  }

  async function submitPatch(
    item: DeliverableView,
    body: Record<string, unknown>,
    kind: "attach" | "revoke",
    okText: string,
  ): Promise<boolean> {
    if (busy) return false;
    setBusy({ id: item.id, kind });
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/deliverables/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await readJson(response);
      if (!response.ok || !data?.ok) {
        setNotice({ kind: "err", text: errorText(data, "عملیات ناموفق بود.") });
        return false;
      }
      await refreshSilently();
      setNotice({ kind: "ok", text: okText });
      return true;
    } catch {
      setNotice({ kind: "err", text: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." });
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>, item: DeliverableView) {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setNotice({ kind: "err", text: "فایل معتبری انتخاب نشده است." });
      return;
    }
    setBusy({ id: item.id, kind: "upload" });
    setNotice(null);
    try {
      const body = new FormData();
      body.append("file", file, file.name);
      const response = await fetch(`/api/admin/deliverables/${encodeURIComponent(item.id)}/upload`, {
        method: "POST",
        credentials: "same-origin",
        body,
      });
      const data = await readJson(response);
      if (!response.ok || !data?.ok) {
        setNotice({ kind: "err", text: errorText(data, "آپلود فایل ناموفق بود.") });
        return;
      }
      formElement.reset();
      await refreshSilently();
      setNotice({ kind: "ok", text: `فایل «${file.name}» برای «${item.title}» ثبت شد.` });
    } catch {
      setNotice({ kind: "err", text: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." });
    } finally {
      setBusy(null);
    }
  }

  async function handleLicenseSave(event: FormEvent<HTMLFormElement>, item: DeliverableView) {
    event.preventDefault();
    const value = (licenseDrafts[item.id] ?? item.licenseKey ?? "").trim();
    if (!value) {
      setNotice({ kind: "err", text: "کلید لایسنس را وارد کنید." });
      return;
    }
    const saved = await submitPatch(item, { action: "attach", licenseKey: value }, "attach", "کلید لایسنس ذخیره شد.");
    if (saved) {
      setLicenseDrafts((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  }

  async function handleServiceSave(event: FormEvent<HTMLFormElement>, item: DeliverableView) {
    event.preventDefault();
    const value = (serviceDrafts[item.id] ?? item.serviceNote ?? "").trim();
    if (!value) {
      setNotice({ kind: "err", text: "توضیح سرویس را وارد کنید." });
      return;
    }
    const saved = await submitPatch(item, { action: "attach", serviceNote: value }, "attach", "توضیح سرویس ذخیره شد.");
    if (saved) {
      setServiceDrafts((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  }

  async function handleRevoke(item: DeliverableView) {
    if (busy) return;
    const confirmed = window.confirm(
      `تحویل «${item.title}» لغو شود؟ پس از لغو، مشتری دیگر به این مورد دسترسی ندارد و بازگردانی ممکن نیست.`,
    );
    if (!confirmed) return;
    await submitPatch(item, { action: "revoke" }, "revoke", `تحویل «${item.title}» لغو شد.`);
  }

  function handlePreviewDownload(item: DeliverableView) {
    if (!item.downloadUrl) return;
    const confirmed = window.confirm(
      `لینک دانلود «${item.title}» در پنجره جدید باز شود؟ با باز شدن این لینک، وضعیت مورد «تحویل‌شده» ثبت می‌شود و امکان جایگزینی فایل از بین می‌رود.`,
    );
    if (!confirmed) return;
    window.open(item.downloadUrl, "_blank", "noopener,noreferrer");
    setNotice({
      kind: "ok",
      text: "لینک در پنجره جدید باز شد. پس از پایان دانلود، دکمه «به‌روزرسانی» را بزنید تا وضعیت جدید نمایش داده شود.",
    });
  }

  const isEmpty = !loading && !loadError && deliverables.length === 0;

  return (
    <section className="ad-panel" aria-label="مدیریت تحویل و دانلود سفارش">
      <div className="ad-head">
        <div>
          <h3>تحویل و دانلود</h3>
          <p>
            محتوای هر قلم سفارش (فایل، کلید لایسنس یا توضیح سرویس) را اینجا آماده کنید. مشتری فقط محتوای آماده‌شده را
            در صفحه سفارش می‌بیند و مسیر خام فایل هرگز به او نمایش داده نمی‌شود.
          </p>
        </div>
        <button
          type="button"
          className="a-btn a-btn--ghost ap-row-btn"
          onClick={() => void reload()}
          disabled={loading}
        >
          <RefreshCw size={14} aria-hidden="true" />
          به‌روزرسانی
        </button>
      </div>

      {notice && (
        <div className={cn("a-status", notice.kind === "err" ? "is-err" : "is-ok")} role="status">
          {notice.text}
        </div>
      )}

      {loading ? (
        <p className="ad-loading">
          <Loader2 size={15} className="ad-spin" aria-hidden="true" />
          در حال دریافت فهرست تحویل‌ها…
        </p>
      ) : loadError ? (
        <p className="ad-error" role="alert">
          <ShieldAlert size={15} aria-hidden="true" />
          {loadError}
        </p>
      ) : isEmpty ? (
        <p className="ad-empty">
          {orderStatus === "paid"
            ? "برای این سفارش هنوز موردی برای تحویل ثبت نشده است."
            : "مورد تحویل پس از پرداخت موفق سفارش ساخته می‌شود. درگاه پرداخت هنوز فعال نیست؛ سفارش‌های «در انتظار پرداخت» فعلاً مورد تحویل ندارند."}
        </p>
      ) : (
        <ul className="ad-list">
          {deliverables.map((item) => {
            const itemBusy = busy?.id === item.id;
            const licenseValue = licenseDrafts[item.id] ?? item.licenseKey ?? "";
            const serviceValue = serviceDrafts[item.id] ?? item.serviceNote ?? "";
            const readOnly = item.status === "revoked" || item.status === "delivered";

            return (
              <li key={item.id} className={cn("ad-item", `is-${item.status}`)}>
                <div className="ad-item-head">
                  <div className="ad-item-title">
                    <strong>{item.title}</strong>
                    <span className="ad-type">{TYPE_LABELS[item.type]}</span>
                    {item.deliveredAt && <span className="ad-meta">تحویل: {formatDate(item.deliveredAt)}</span>}
                  </div>
                  <span className={cn("ad-status", STATUS_TONES[item.status])}>{STATUS_LABELS[item.status]}</span>
                </div>

                {item.type === "file" && (
                  <div className="ad-body">
                    {item.status === "revoked" ? (
                      <p className="ad-note">این مورد لغو شده و قابل ویرایش یا دانلود نیست.</p>
                    ) : (
                      <>
                        {!item.downloadUrl && <p className="ad-note">هنوز فایلی آپلود نشده است.</p>}
                        {item.status === "delivered" ? (
                          <p className="ad-note">این فایل قبلاً توسط مشتری دانلود شده است؛ امکان تغییر نیست.</p>
                        ) : (
                          <form className="ad-form ad-upload-form" onSubmit={(event) => void handleUpload(event, item)}>
                            <input
                              type="file"
                              name="file"
                              className="ad-file-input"
                              required
                              disabled={itemBusy}
                              aria-label={`انتخاب فایل برای ${item.title}`}
                            />
                            <button
                              type="submit"
                              className="a-btn a-btn--primary ap-row-btn"
                              disabled={itemBusy}
                            >
                              <FileUp size={14} aria-hidden="true" />
                              {busy?.id === item.id && busy.kind === "upload"
                                ? "در حال آپلود…"
                                : item.status === "available"
                                  ? "جایگزینی فایل"
                                  : "آپلود فایل"}
                            </button>
                          </form>
                        )}
                        {item.downloadUrl && item.status === "available" && (
                          <div className="ad-inline">
                            <button
                              type="button"
                              className="a-btn a-btn--ghost ap-row-btn"
                              onClick={() => handlePreviewDownload(item)}
                              disabled={itemBusy}
                            >
                              <Download size={14} aria-hidden="true" />
                              آزمایش لینک دانلود مشتری
                            </button>
                            <span className="ad-hint">لینک موقت است؛ باز کردن آن تحویل را «تحویل‌شده» ثبت می‌کند.</span>
                          </div>
                        )}
                        <p className="ad-hint">سقف حجم فایل ۲۵ مگابایت است؛ فایل خارج از پوشه عمومی ذخیره می‌شود.</p>
                      </>
                    )}
                  </div>
                )}

                {item.type === "license" && (
                  <div className="ad-body">
                    {item.status === "revoked" ? (
                      <p className="ad-note">این مورد لغو شده و قابل ویرایش نیست.</p>
                    ) : (
                      <form className="ad-form" onSubmit={(event) => void handleLicenseSave(event, item)}>
                        <label className="ad-label" htmlFor={`ad-license-${item.id}`}>
                          <KeyRound size={14} aria-hidden="true" />
                          کلید لایسنس
                        </label>
                        <div className="ad-inline">
                          <input
                            id={`ad-license-${item.id}`}
                            type="text"
                            className="a-input ad-input"
                            dir="ltr"
                            placeholder="KODRA-XXXX-XXXX-XXXX"
                            value={licenseValue}
                            onChange={(event) =>
                              setLicenseDrafts((prev) => ({ ...prev, [item.id]: event.target.value }))
                            }
                            disabled={itemBusy || readOnly}
                            required
                          />
                          {!readOnly && (
                            <button
                              type="submit"
                              className="a-btn a-btn--primary ap-row-btn"
                              disabled={itemBusy || !licenseValue.trim()}
                            >
                              <Save size={14} aria-hidden="true" />
                              {busy?.id === item.id && busy.kind === "attach" ? "در حال ذخیره…" : "ذخیره کلید"}
                            </button>
                          )}
                        </div>
                      </form>
                    )}
                    {item.status === "delivered" && <p className="ad-note">کلید قبلاً تحویل شده است؛ قابل تغییر نیست.</p>}
                    {item.licenseKey && item.status !== "delivered" && (
                      <p className="ad-hint">مشتری این کلید را در صفحه سفارش می‌بیند.</p>
                    )}
                  </div>
                )}

                {item.type === "service" && (
                  <div className="ad-body">
                    {item.status === "revoked" ? (
                      <p className="ad-note">این مورد لغو شده و قابل ویرایش نیست.</p>
                    ) : (
                      <form className="ad-form" onSubmit={(event) => void handleServiceSave(event, item)}>
                        <label className="ad-label" htmlFor={`ad-service-${item.id}`}>
                          <MessageSquareText size={14} aria-hidden="true" />
                          توضیح سرویس برای مشتری
                        </label>
                        <textarea
                          id={`ad-service-${item.id}`}
                          className="a-input ad-textarea"
                          placeholder="جزئیات فعال‌سازی یا راهنمای استفاده از سرویس…"
                          value={serviceValue}
                          onChange={(event) =>
                            setServiceDrafts((prev) => ({ ...prev, [item.id]: event.target.value }))
                          }
                          disabled={itemBusy || readOnly}
                          rows={3}
                          required
                        />
                        {!readOnly && (
                          <div className="ad-inline">
                            <button
                              type="submit"
                              className="a-btn a-btn--primary ap-row-btn"
                              disabled={itemBusy || !serviceValue.trim()}
                            >
                              <Save size={14} aria-hidden="true" />
                              {busy?.id === item.id && busy.kind === "attach" ? "در حال ذخیره…" : "ذخیره توضیح"}
                            </button>
                          </div>
                        )}
                      </form>
                    )}
                    {item.status === "delivered" && <p className="ad-note">این سرویس قبلاً تحویل شده است؛ قابل تغییر نیست.</p>}
                    {item.serviceNote && item.status !== "delivered" && (
                      <p className="ad-hint">مشتری این توضیح را در صفحه سفارش می‌بیند.</p>
                    )}
                  </div>
                )}

                {item.status !== "revoked" && (
                  <div className="ad-item-actions">
                    <button
                      type="button"
                      className="a-btn a-btn--ghost ap-row-btn ad-revoke-btn"
                      onClick={() => void handleRevoke(item)}
                      disabled={itemBusy}
                    >
                      <Ban size={14} aria-hidden="true" />
                      {busy?.id === item.id && busy.kind === "revoke" ? "در حال لغو…" : "لغو تحویل"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
