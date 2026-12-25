"use client";

import { useMemo, useState } from "react";
import { Copy, Eye, Plus, RefreshCcw, Save, Trash2 } from "lucide-react";
import { SiteHeader } from "@/components/header/SiteHeader";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { normalizeHeaderConfig } from "@/lib/normalize";
import { cloneDefaultConfig } from "@/lib/default-config";
import type { BadgeTone, HeaderConfig, Lang, NavItem } from "@/lib/types";
import { cn, uid } from "@/lib/utils";

type Tab = "general" | "topbar" | "nav" | "appearance" | "elements";

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: "general", label: "برند و نوار بالا", hint: "نام برند، تماس، لینک‌های سریع" },
  { id: "nav", label: "منوی اصلی", hint: "آیتم‌ها، مگا منو، لینک‌ها" },
  { id: "appearance", label: "ظاهر و رنگ", hint: "رنگ‌ها، شعاع، حالت" },
  { id: "elements", label: "المان‌ها و رفتار", hint: "نمایش/مخفی، چسبنده، موبایل" },
];

function cloneConfig(config: HeaderConfig): HeaderConfig {
  return structuredClone(config);
}

export function AdminApp({ initialConfig }: { initialConfig: HeaderConfig }) {
  const [config, setConfig] = useState<HeaderConfig>(() => cloneConfig(initialConfig));
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialConfig));
  const [tab, setTab] = useState<Tab>("general");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [previewLang, setPreviewLang] = useState<Lang>("fa");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("light");
  const [previewUser, setPreviewUser] = useState<"guest" | "buyer" | "vip" | "admin">("guest");

  const dirty = JSON.stringify(config) !== savedSnapshot;

  function update(mutator: (draft: HeaderConfig) => void) {
    setConfig((prev) => {
      const next = cloneConfig(prev);
      mutator(next);
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/header-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = (await res.json()) as HeaderConfig | { ok?: false; error?: string };
      if (!res.ok) {
        const msg = (data as { error?: string }).error || "ذخیره ناموفق بود.";
        throw new Error(msg);
      }
      const normalized = normalizeHeaderConfig(data);
      setConfig(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
      setStatus({ kind: "ok", text: "تنظیمات ذخیره شد. هدر فروشگاه به‌روزرسانی می‌شود." });
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : "خطا در ذخیره تنظیمات." });
    } finally {
      setSaving(false);
    }
  }

  function resetDefaults() {
    if (!confirm("همه تنظیمات به حالت پیش‌فرض برگردد؟")) return;
    setConfig(cloneDefaultConfig());
    setStatus({ kind: "ok", text: "پیش‌فرض‌ها اعمال شد. برای انتشار، ذخیره کنید." });
  }

  function copyJson() {
    navigator.clipboard.writeText(JSON.stringify(config, null, 2)).then(
      () => setStatus({ kind: "ok", text: "JSON تنظیمات کپی شد." }),
      () => setStatus({ kind: "err", text: "کپی نشد." }),
    );
  }

  const previewConfig = useMemo(() => normalizeHeaderConfig(config), [config]);

  return (
    <div className="a-shell">
      <aside className="a-side">
        <div className="a-side-brand">
          <div className="a-side-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 7 4.5 12 8 17" /><path d="m16 7 3.5 5-3.5 5" /><path d="m13 6-2 12" />
            </svg>
          </div>
          <div>
            <strong>پنل مدیریت کُدرا</strong>
            <span>کنترل کامل هدر فروشگاه</span>
          </div>
        </div>

        <nav className="a-nav" aria-label="بخش‌های پنل">
          {TABS.map((item) => (
            <button key={item.id} type="button" className={cn("a-nav-item", tab === item.id && "is-active")} onClick={() => setTab(item.id)}>
              <span className="a-nav-label">{item.label}</span>
              <span className="a-nav-hint">{item.hint}</span>
            </button>
          ))}
        </nav>

        <div className="a-side-foot">
          <a className="a-side-link" href="/" target="_blank" rel="noopener noreferrer">
            <Eye size={15} aria-hidden="true" /> مشاهده سایت
          </a>
        </div>
      </aside>

      <div className="a-main">
        <header className="a-top">
          <div>
            <p className="a-eyebrow">مدیریت هدر</p>
            <h1 className="a-title">{TABS.find((x) => x.id === tab)?.label}</h1>
            <p className="a-sub">تغییرات را ویرایش کنید، پیش‌نمایش بگیرید و در پایان ذخیره کنید.</p>
          </div>
          <div className="a-top-actions">
            <button type="button" className="a-btn a-btn--ghost" onClick={copyJson}><Copy size={15} /> کپی JSON</button>
            <button type="button" className="a-btn a-btn--ghost" onClick={resetDefaults}><RefreshCcw size={15} /> بازگشت پیش‌فرض</button>
            <button type="button" className="a-btn a-btn--primary" onClick={save} disabled={saving || !dirty}>
              <Save size={15} /> {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </button>
          </div>
        </header>

        {status && <div className={cn("a-status", status.kind === "err" ? "is-err" : "is-ok")}>{status.text}</div>}

        <div className="a-workspace">
          <div className="a-editor">
            {tab === "general" && <GeneralTab config={config} update={update} />}
            {tab === "nav" && <NavTab config={config} update={update} />}
            {tab === "appearance" && <AppearanceTab config={config} update={update} />}
            {tab === "elements" && <ElementsTab config={config} update={update} />}
          </div>

          <div className="a-preview">
            <div className="a-preview-head">
              <div>
                <strong>پیش‌نمایش زنده</strong>
                <span>رفتار واقعی هدر با همین تنظیمات</span>
              </div>
              <div className="a-preview-controls">
                <select value={previewLang} onChange={(e) => setPreviewLang(e.target.value as Lang)} aria-label="زبان پیش‌نمایش">
                  <option value="fa">فارسی</option>
                  <option value="en">English</option>
                </select>
                <select value={previewTheme} onChange={(e) => setPreviewTheme(e.target.value as "light" | "dark")} aria-label="تم پیش‌نمایش">
                  <option value="light">روز</option>
                  <option value="dark">شب</option>
                </select>
                <select value={previewUser} onChange={(e) => setPreviewUser(e.target.value as typeof previewUser)} aria-label="کاربر پیش‌نمایش">
                  <option value="guest">مهمان</option>
                  <option value="buyer">خریدار</option>
                  <option value="vip">فروشنده VIP</option>
                  <option value="admin">مدیر</option>
                </select>
              </div>
            </div>
            <div className="a-preview-canvas">
              <StoreProvider
                key={`${previewLang}-${previewTheme}-${previewUser}-${savedSnapshot}`}
                initialConfig={previewConfig}
                previewState={{ config: previewConfig, userKey: previewUser, theme: previewTheme, lang: previewLang }}
              >
                <div className="a-preview-frame">
                  <SiteHeader />
                  <div className="a-preview-body">
                    <div className="a-preview-hero">
                      <span className="a-preview-pill">پیش‌نمایش هدر</span>
                      <h2>محصول آماده بخر، سریع‌تر رشد کن.</h2>
                      <p>این ناحیه فقط برای دیدن فاصله، چسبندگی و منوی هدر در حالت واقعی است.</p>
                      <div className="a-preview-hero-actions">
                        <span className="a-preview-btn-primary">مشاهده محصولات</span>
                        <span className="a-preview-btn-ghost">مشاهده ربات‌ها</span>
                      </div>
                    </div>
                    <div className="a-preview-cards">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="a-preview-card">
                          <div className="a-preview-card-media" />
                          <div className="a-preview-card-line" />
                          <div className="a-preview-card-line short" />
                        </div>
                      ))}
                    </div>
                    <div style={{ height: 420 }} />
                  </div>
                </div>
              </StoreProvider>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Tabs                                    */
/* -------------------------------------------------------------------------- */

type TabProps = { config: HeaderConfig; update: (mutator: (draft: HeaderConfig) => void) => void };

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="a-card">
      <div className="a-card-head">
        <h2>{title}</h2>
        {desc && <p>{desc}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="a-field">
      <span className="a-label">{label}</span>
      {children}
      {hint && <span className="a-hint">{hint}</span>}
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="a-toggle">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} className={cn("a-switch", checked && "is-on")} onClick={() => onChange(!checked)}>
        <span className="a-switch-thumb" />
      </button>
    </label>
  );
}

function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("a-input", props.className)} />;
}

function GeneralTab({ config, update }: TabProps) {
  const t = config.topBar;
  return (
    <>
      <Section title="هویت برند" desc="نام و شعار در لوگو و جاهای مختلف هدر استفاده می‌شود.">
        <div className="a-grid-2">
          <Field label="نام برند (فارسی)"><TextInput value={config.general.brandName.fa} onChange={(e) => update((d) => { d.general.brandName.fa = e.target.value; })} /></Field>
          <Field label="نام برند (انگلیسی)"><TextInput dir="ltr" value={config.general.brandName.en} onChange={(e) => update((d) => { d.general.brandName.en = e.target.value; })} /></Field>
          <Field label="شعار (فارسی)"><TextInput value={config.general.brandTagline.fa} onChange={(e) => update((d) => { d.general.brandTagline.fa = e.target.value; })} /></Field>
          <Field label="شعار (انگلیسی)"><TextInput dir="ltr" value={config.general.brandTagline.en} onChange={(e) => update((d) => { d.general.brandTagline.en = e.target.value; })} /></Field>
        </div>
      </Section>

      <Section title="نوار بالا (Top Bar)" desc="اطلاعات تماس و لینک‌های سریع بالای هدر.">
        <div className="a-stack">
          <Toggle label="نمایش نوار بالا" checked={t.visible} onChange={(v) => update((d) => { d.topBar.visible = v; })} />
          <Toggle label="مخفی در موبایل" checked={t.hideOnMobile} onChange={(v) => update((d) => { d.topBar.hideOnMobile = v; })} />
        </div>
        <div className="a-grid-2" style={{ marginTop: 16 }}>
          <Field label="شماره تماس"><TextInput dir="ltr" value={t.phone.value} onChange={(e) => update((d) => { d.topBar.phone.value = e.target.value; })} /></Field>
          <Field label="لینک تماس (tel)"><TextInput dir="ltr" value={t.phone.href} onChange={(e) => update((d) => { d.topBar.phone.href = e.target.value; })} /></Field>
          <Field label="ایمیل"><TextInput dir="ltr" value={t.email.value} onChange={(e) => update((d) => { d.topBar.email.value = e.target.value; })} /></Field>
          <Field label="لینک ایمیل (mailto)"><TextInput dir="ltr" value={t.email.href} onChange={(e) => update((d) => { d.topBar.email.href = e.target.value; })} /></Field>
          <Field label="متن کنار تماس (فارسی)"><TextInput value={t.note.text.fa} onChange={(e) => update((d) => { d.topBar.note.text.fa = e.target.value; })} /></Field>
          <Field label="متن کنار تماس (انگلیسی)"><TextInput dir="ltr" value={t.note.text.en} onChange={(e) => update((d) => { d.topBar.note.text.en = e.target.value; })} /></Field>
        </div>
        <div className="a-stack" style={{ marginTop: 16 }}>
          <Toggle label="نمایش تلفن" checked={t.phone.visible} onChange={(v) => update((d) => { d.topBar.phone.visible = v; })} />
          <Toggle label="نمایش ایمیل" checked={t.email.visible} onChange={(v) => update((d) => { d.topBar.email.visible = v; })} />
          <Toggle label="نمایش متن/ساعت" checked={t.note.visible} onChange={(v) => update((d) => { d.topBar.note.visible = v; })} />
        </div>
      </Section>

      <Section title="لینک‌های سریع نوار بالا" desc="این لینک‌ها در نوار بالا و منوی موبایل نمایش داده می‌شوند.">
        <div className="a-list">
          {t.links.map((link, index) => (
            <div className="a-list-row" key={link.id}>
              <div className="a-list-main">
                <div className="a-grid-3">
                  <Field label="عنوان (فارسی)"><TextInput value={link.label.fa} onChange={(e) => update((d) => { d.topBar.links[index].label.fa = e.target.value; })} /></Field>
                  <Field label="عنوان (EN)"><TextInput dir="ltr" value={link.label.en} onChange={(e) => update((d) => { d.topBar.links[index].label.en = e.target.value; })} /></Field>
                  <Field label="لینک"><TextInput dir="ltr" value={link.href} onChange={(e) => update((d) => { d.topBar.links[index].href = e.target.value; })} /></Field>
                </div>
              </div>
              <div className="a-list-side">
                <label className="a-mini-check"><input type="checkbox" checked={link.visible} onChange={(e) => update((d) => { d.topBar.links[index].visible = e.target.checked; })} /> نمایش</label>
                <button type="button" className="a-icon-btn danger" aria-label="حذف" onClick={() => update((d) => { d.topBar.links.splice(index, 1); })}><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="a-btn a-btn--ghost"
          style={{ marginTop: 14 }}
          onClick={() =>
            update((d) => {
              d.topBar.links.push({ id: uid("tb"), label: { fa: "لینک جدید", en: "New link" }, href: "#", icon: "Link2", visible: true });
            })
          }
        >
          <Plus size={15} /> افزودن لینک
        </button>
      </Section>
    </>
  );
}

function NavTab({ config, update }: TabProps) {
  const items = config.nav.items;
  function move(index: number, dir: -1 | 1) {
    update((d) => {
      const arr = d.nav.items;
      const j = index + dir;
      if (j < 0 || j >= arr.length) return;
      const [it] = arr.splice(index, 1);
      arr.splice(j, 0, it);
    });
  }
  return (
    <>
      <Section title="آیتم‌های منوی اصلی" desc="ترتیب، نمایش، نوع (لینک/مگا/دراپ‌داون) و لینک هر آیتم را مدیریت کنید.">
        <div className="a-list">
          {items.map((item, index) => (
            <div className="a-list-row" key={item.id}>
              <div className="a-list-main">
                <div className="a-grid-3">
                  <Field label="عنوان (فارسی)"><TextInput value={item.label.fa} onChange={(e) => update((d) => { d.nav.items[index].label.fa = e.target.value; })} /></Field>
                  <Field label="عنوان (EN)"><TextInput dir="ltr" value={item.label.en} onChange={(e) => update((d) => { d.nav.items[index].label.en = e.target.value; })} /></Field>
                  <Field label="لینک"><TextInput dir="ltr" value={item.href} onChange={(e) => update((d) => { d.nav.items[index].href = e.target.value; })} /></Field>
                </div>
                <div className="a-grid-3" style={{ marginTop: 10 }}>
                  <Field label="نوع">
                    <select className="a-input" value={item.type} onChange={(e) => update((d) => { d.nav.items[index].type = e.target.value as NavItem["type"]; })}>
                      <option value="link">لینک ساده</option>
                      <option value="dropdown">دراپ‌داون</option>
                      <option value="mega">مگا منو</option>
                    </select>
                  </Field>
                  <Field label="برچسب (اختیاری - فارسی)"><TextInput value={item.badge?.text.fa ?? ""} onChange={(e) => update((d) => {
                    const v = e.target.value;
                    const it = d.nav.items[index];
                    if (!v && !it.badge?.text.en) { it.badge = null; return; }
                    it.badge = { text: { fa: v, en: it.badge?.text.en ?? "" }, tone: it.badge?.tone ?? "brand" };
                  })} /></Field>
                  <Field label="رنگ برچسب">
                    <select className="a-input" value={item.badge?.tone ?? "brand"} onChange={(e) => update((d) => {
                      const it = d.nav.items[index];
                      if (!it.badge) it.badge = { text: { fa: "", en: "" }, tone: "brand" };
                      it.badge.tone = e.target.value as BadgeTone;
                    })}>
                      <option value="brand">برند</option>
                      <option value="accent">اکسنت</option>
                      <option value="danger">قرمز</option>
                      <option value="neutral">خنثی</option>
                      <option value="vip">VIP</option>
                    </select>
                  </Field>
                </div>
                {item.type !== "link" && (
                  <p className="a-inline-note">این آیتم {item.columns.length} ستون/گروه و {item.columns.reduce((n, c) => n + c.links.length, 0)} لینک دارد. برای ویرایش عمیق ساختار مگا منو، از فایل JSON استفاده کنید (دکمه «کپی JSON»).</p>
                )}
              </div>
              <div className="a-list-side a-list-side--col">
                <label className="a-mini-check"><input type="checkbox" checked={item.visible} onChange={(e) => update((d) => { d.nav.items[index].visible = e.target.checked; })} /> نمایش</label>
                <div className="a-row-actions">
                  <button type="button" className="a-icon-btn" aria-label="بالا" onClick={() => move(index, -1)}>↑</button>
                  <button type="button" className="a-icon-btn" aria-label="پایین" onClick={() => move(index, 1)}>↓</button>
                  <button type="button" className="a-icon-btn danger" aria-label="حذف" onClick={() => update((d) => { d.nav.items.splice(index, 1); })}><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="a-btn a-btn--ghost"
          style={{ marginTop: 14 }}
          onClick={() =>
            update((d) => {
              d.nav.items.push({
                id: uid("nav"),
                label: { fa: "آیتم جدید", en: "New item" },
                href: "/new",
                icon: null,
                visible: true,
                highlight: false,
                badge: null,
                type: "link",
                columns: [],
              });
            })
          }
        >
          <Plus size={15} /> افزودن آیتم منو
        </button>
      </Section>

      <Section title="دکمه CTA هدر" desc="دکمه سمت چپ/انتها در هدر (مثلاً شروع فروش).">
        <div className="a-stack">
          <Toggle label="نمایش دکمه CTA" checked={config.nav.cta.enabled} onChange={(v) => update((d) => { d.nav.cta.enabled = v; })} />
        </div>
        <div className="a-grid-3" style={{ marginTop: 14 }}>
          <Field label="عنوان (فارسی)"><TextInput value={config.nav.cta.label.fa} onChange={(e) => update((d) => { d.nav.cta.label.fa = e.target.value; })} /></Field>
          <Field label="عنوان (EN)"><TextInput dir="ltr" value={config.nav.cta.label.en} onChange={(e) => update((d) => { d.nav.cta.label.en = e.target.value; })} /></Field>
          <Field label="لینک"><TextInput dir="ltr" value={config.nav.cta.href} onChange={(e) => update((d) => { d.nav.cta.href = e.target.value; })} /></Field>
        </div>
      </Section>
    </>
  );
}

function AppearanceTab({ config, update }: TabProps) {
  const a = config.appearance;
  return (
    <>
      <Section title="رنگ‌های حالت روشن" desc="رنگ برند، اکسنت و پس‌زمینه هدر/صفحه.">
        <div className="a-grid-2">
          <Field label="رنگ برند (Light)"><ColorRow value={a.light.brand} onChange={(v) => update((d) => { d.appearance.light.brand = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="رنگ اکسنت (Light)"><ColorRow value={a.light.accent} onChange={(v) => update((d) => { d.appearance.light.accent = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="پس‌زمینه هدر (Light)"><ColorRow value={a.light.headerBg} onChange={(v) => update((d) => { d.appearance.light.headerBg = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="پس‌زمینه صفحه (Light)"><ColorRow value={a.light.pageBg} onChange={(v) => update((d) => { d.appearance.light.pageBg = v; d.appearance.preset = "custom"; })} /></Field>
        </div>
      </Section>
      <Section title="رنگ‌های حالت شب" desc="معادل رنگ‌ها در حالت تیره.">
        <div className="a-grid-2">
          <Field label="رنگ برند (Dark)"><ColorRow value={a.dark.brand} onChange={(v) => update((d) => { d.appearance.dark.brand = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="رنگ اکسنت (Dark)"><ColorRow value={a.dark.accent} onChange={(v) => update((d) => { d.appearance.dark.accent = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="پس‌زمینه هدر (Dark)"><ColorRow value={a.dark.headerBg} onChange={(v) => update((d) => { d.appearance.dark.headerBg = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="پس‌زمینه صفحه (Dark)"><ColorRow value={a.dark.pageBg} onChange={(v) => update((d) => { d.appearance.dark.pageBg = v; d.appearance.preset = "custom"; })} /></Field>
        </div>
      </Section>
      <Section title="نوار بالا و شکل" desc="رنگ نوار بالا و میزان گردی گوشه‌ها.">
        <div className="a-grid-2">
          <Field label="پس‌زمینه نوار بالا"><ColorRow value={a.topbar.bg} onChange={(v) => update((d) => { d.appearance.topbar.bg = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="رنگ متن نوار بالا"><ColorRow value={a.topbar.text} onChange={(v) => update((d) => { d.appearance.topbar.text = v; d.appearance.preset = "custom"; })} /></Field>
          <Field label="شکل گوشه‌ها">
            <select className="a-input" value={a.radius} onChange={(e) => update((d) => { d.appearance.radius = e.target.value as "soft" | "crisp"; })}>
              <option value="soft">نرم (Soft)</option>
              <option value="crisp">تیزتر (Crisp)</option>
            </select>
          </Field>
        </div>
      </Section>
    </>
  );
}

function ColorRow({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="a-color-row">
      <input type="color" className="a-color-swatch" value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} />
      <TextInput dir="ltr" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ElementsTab({ config, update }: TabProps) {
  const e = config.elements;
  const b = config.behavior;
  return (
    <>
      <Section title="نمایش المان‌های هدر" desc="هر المان را می‌توانید روشن/خاموش کنید.">
        <div className="a-toggles">
          <Toggle label="جستجو" checked={e.search} onChange={(v) => update((d) => { d.elements.search = v; })} />
          <Toggle label="سبد خرید" checked={e.cart} onChange={(v) => update((d) => { d.elements.cart = v; })} />
          <Toggle label="علاقه‌مندی‌ها" checked={e.wishlist} onChange={(v) => update((d) => { d.elements.wishlist = v; })} />
          <Toggle label="اعلان‌ها" checked={e.notifications} onChange={(v) => update((d) => { d.elements.notifications = v; })} />
          <Toggle label="حالت شب/روز" checked={e.themeToggle} onChange={(v) => update((d) => { d.elements.themeToggle = v; })} />
          <Toggle label="انتخاب زبان" checked={e.languageSwitcher} onChange={(v) => update((d) => { d.elements.languageSwitcher = v; })} />
          <Toggle label="انتخاب واحد پول" checked={e.currencySwitcher} onChange={(v) => update((d) => { d.elements.currencySwitcher = v; })} />
          <Toggle label="دکمه‌های ورود/ثبت‌نام" checked={e.authButtons} onChange={(v) => update((d) => { d.elements.authButtons = v; })} />
          <Toggle label="منوی پروفایل کاربر" checked={e.profileMenu} onChange={(v) => update((d) => { d.elements.profileMenu = v; })} />
        </div>
      </Section>

      <Section title="رفتار هدر" desc="چسبندگی، فشرده‌شدن هنگام اسکرول و پیش‌فرض‌ها.">
        <div className="a-toggles">
          <Toggle label="هدر چسبنده (Sticky)" checked={b.sticky} onChange={(v) => update((d) => { d.behavior.sticky = v; })} />
          <Toggle label="فشرده شدن هنگام اسکرول" checked={b.compactOnScroll} onChange={(v) => update((d) => { d.behavior.compactOnScroll = v; })} />
          <Toggle label="سایه هنگام اسکرول" checked={b.shadowOnScroll} onChange={(v) => update((d) => { d.behavior.shadowOnScroll = v; })} />
        </div>
        <div className="a-grid-3" style={{ marginTop: 16 }}>
          <Field label="زبان پیش‌فرض">
            <select className="a-input" value={b.defaultLanguage} onChange={(e) => update((d) => { d.behavior.defaultLanguage = e.target.value as "fa" | "en"; })}>
              <option value="fa">فارسی (RTL)</option>
              <option value="en">English (LTR)</option>
            </select>
          </Field>
          <Field label="تم پیش‌فرض">
            <select className="a-input" value={b.defaultTheme} onChange={(e) => update((d) => { d.behavior.defaultTheme = e.target.value as HeaderConfig["behavior"]["defaultTheme"]; })}>
              <option value="light">روشن</option>
              <option value="dark">تیره</option>
              <option value="system">سیستم</option>
            </select>
          </Field>
          <Field label="واحد پول پیش‌فرض">
            <select className="a-input" value={b.defaultCurrency} onChange={(e) => update((d) => { d.behavior.defaultCurrency = e.target.value; })}>
              {config.currencies.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.label.fa}</option>)}
            </select>
          </Field>
        </div>
      </Section>

      <Section title="نمایش در موبایل" desc="آیکون‌های میانبر در نوار موبایل.">
        <div className="a-toggles">
          <Toggle label="جستجو در موبایل" checked={b.mobile.showSearch} onChange={(v) => update((d) => { d.behavior.mobile.showSearch = v; })} />
          <Toggle label="سبد خرید در موبایل" checked={b.mobile.showCart} onChange={(v) => update((d) => { d.behavior.mobile.showCart = v; })} />
          <Toggle label="پروفایل در موبایل" checked={b.mobile.showProfile} onChange={(v) => update((d) => { d.behavior.mobile.showProfile = v; })} />
          <Toggle label="علاقه‌مندی در موبایل" checked={b.mobile.showWishlist} onChange={(v) => update((d) => { d.behavior.mobile.showWishlist = v; })} />
        </div>
      </Section>
    </>
  );
}
