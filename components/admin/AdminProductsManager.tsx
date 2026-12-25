"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import { Icon, ICON_LABELS, ICON_NAMES, type IconName } from "@/lib/icons";
import {
  DELIVERY_KINDS,
  PRODUCT_BADGE_TONES,
  PRODUCT_STATUSES,
  PRODUCT_TINTS,
  PRODUCT_UNITS,
  type CategoryInfo,
  type DeliveryKind,
  type Product,
  type ProductBadgeTone,
  type ProductStatus,
  type ProductTint,
  type ProductUnit,
  type SellerOption,
} from "@/lib/products";
import { cn } from "@/lib/utils";

const TINT_LABELS: Record<ProductTint, string> = {
  emerald: "زمردی",
  sky: "آبی",
  amber: "کهربایی",
  coral: "مرجانی",
  slate: "خاکستری",
};

const BADGE_TONE_LABELS: Record<ProductBadgeTone, string> = {
  accent: "اکسنت",
  brand: "برند",
  danger: "قرمز",
  neutral: "خنثی",
};

const UNIT_LABELS: Record<ProductUnit, string> = {
  "one-time": "یک‌بار خرید",
  monthly: "ماهانه",
};

const DELIVERY_LABELS: Record<DeliveryKind, string> = {
  file: "فایل",
  license: "لایسنس",
  service: "سرویس فعال",
};

const STATUS_LABELS: Record<ProductStatus, string> = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  archived: "آرشیو",
};

const STATUS_TONES: Record<ProductStatus, string> = {
  draft: "is-draft",
  published: "is-published",
  archived: "is-archived",
};

type FormState = {
  id: string;
  nameFa: string;
  nameEn: string;
  taglineFa: string;
  taglineEn: string;
  descriptionFa: string;
  descriptionEn: string;
  category: string;
  sellerId: string;
  price: string;
  compareAt: string;
  unit: ProductUnit;
  version: string;
  icon: IconName;
  tint: ProductTint;
  badgeTone: ProductBadgeTone;
  badgeFa: string;
  badgeEn: string;
  tagsFa: string;
  tagsEn: string;
  featuresFa: string;
  featuresEn: string;
  delivery: DeliveryKind[];
  rating: string;
  sales: string;
  featured: boolean;
  status: ProductStatus;
};

function emptyForm(categories: CategoryInfo[]): FormState {
  return {
    id: "",
    nameFa: "",
    nameEn: "",
    taglineFa: "",
    taglineEn: "",
    descriptionFa: "",
    descriptionEn: "",
    category: categories[0]?.key ?? "",
    sellerId: "",
    price: "",
    compareAt: "",
    unit: "one-time",
    version: "v1.0.0",
    icon: "Package",
    tint: "emerald",
    badgeTone: "brand",
    badgeFa: "",
    badgeEn: "",
    tagsFa: "",
    tagsEn: "",
    featuresFa: "",
    featuresEn: "",
    delivery: ["file"],
    rating: "4.5",
    sales: "0",
    featured: false,
    status: "draft",
  };
}

function productToForm(product: Product): FormState {
  return {
    id: product.id,
    nameFa: product.name.fa,
    nameEn: product.name.en,
    taglineFa: product.tagline.fa,
    taglineEn: product.tagline.en,
    descriptionFa: product.description.fa,
    descriptionEn: product.description.en,
    category: product.category,
    sellerId: product.sellerId ?? "",
    price: String(product.price),
    compareAt: product.compareAt !== null ? String(product.compareAt) : "",
    unit: product.unit,
    version: product.version,
    icon: product.icon,
    tint: product.tint,
    badgeTone: product.badge?.tone ?? "brand",
    badgeFa: product.badge?.text.fa ?? "",
    badgeEn: product.badge?.text.en ?? "",
    tagsFa: product.tags.map((tag) => tag.fa).join("، "),
    tagsEn: product.tags.map((tag) => tag.en).join(", "),
    featuresFa: product.features.map((feature) => feature.fa).join("\n"),
    featuresEn: product.features.map((feature) => feature.en).join("\n"),
    delivery: product.delivery.length > 0 ? [...product.delivery] : ["file"],
    rating: String(product.rating),
    sales: String(product.sales),
    featured: product.featured,
    status: product.status ?? "draft",
  };
}

function splitInline(value: string): string[] {
  return value
    .split(/[\n,،;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function pairLocalized(faList: string[], enList: string[]): Array<{ fa: string; en: string }> {
  const length = Math.max(faList.length, enList.length);
  const result: Array<{ fa: string; en: string }> = [];
  for (let index = 0; index < length; index += 1) {
    const fa = faList[index] ?? "";
    const en = enList[index] ?? "";
    if (!fa && !en) continue;
    result.push({ fa: fa || en, en: en || fa });
  }
  return result;
}

function parseInteger(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || !Number.isInteger(num)) return null;
  return num;
}

function buildPayload(form: FormState): Record<string, unknown> {
  const id = form.id.trim().toLowerCase();
  const nameFa = form.nameFa.trim();
  const nameEn = form.nameEn.trim();
  if (!id) throw new Error("شناسه محصول را وارد کنید.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length < 3 || id.length > 80) {
    throw new Error("شناسه فقط می‌تواند شامل حروف کوچک انگلیسی، عدد و خط تیره باشد (۳ تا ۸۰ کاراکتر).");
  }
  if (!nameFa) throw new Error("نام فارسی محصول الزامی است.");
  if (!nameEn) throw new Error("نام انگلیسی محصول الزامی است.");
  if (!form.category) throw new Error("دسته‌بندی را انتخاب کنید.");

  const price = parseInteger(form.price);
  if (price === null || price < 0) throw new Error("قیمت باید عدد صحیح نامنفی (تومان) باشد.");
  const compareAt = form.compareAt.trim() === "" ? null : parseInteger(form.compareAt);
  if (form.compareAt.trim() !== "" && (compareAt === null || compareAt < 0)) {
    throw new Error("قیمت قبل از تخفیف باید عدد صحیح نامنفی باشد.");
  }
  if (compareAt !== null && compareAt <= price) {
    throw new Error("قیمت قبل از تخفیف باید بیشتر از قیمت فروش باشد.");
  }

  const ratingRaw = Number(form.rating.trim() || "0");
  if (!Number.isFinite(ratingRaw) || ratingRaw < 0 || ratingRaw > 5) {
    throw new Error("امتیاز باید عددی بین ۰ تا ۵ باشد.");
  }
  const sales = parseInteger(form.sales.trim() || "0");
  if (sales === null || sales < 0) throw new Error("تعداد فروش باید عدد صحیح نامنفی باشد.");

  if (form.delivery.length === 0) throw new Error("حداقل یک نوع تحویل را انتخاب کنید.");
  const delivery = Array.from(new Set(form.delivery));

  const features = pairLocalized(splitLines(form.featuresFa), splitLines(form.featuresEn));
  if (features.length === 0) throw new Error("حداقل یک ویژگی برای محصول بنویسید.");
  const tags = pairLocalized(splitInline(form.tagsFa), splitInline(form.tagsEn));

  const badgeFa = form.badgeFa.trim();
  const badgeEn = form.badgeEn.trim();
  const badge =
    badgeFa || badgeEn
      ? { text: { fa: badgeFa || badgeEn, en: badgeEn || badgeFa }, tone: form.badgeTone }
      : null;

  return {
    id,
    name: { fa: nameFa, en: nameEn },
    tagline: { fa: form.taglineFa.trim(), en: form.taglineEn.trim() },
    description: { fa: form.descriptionFa.trim(), en: form.descriptionEn.trim() },
    category: form.category,
    sellerId: form.sellerId || undefined,
    price,
    compareAt,
    unit: form.unit,
    version: form.version.trim() || "v1.0.0",
    icon: form.icon,
    tint: form.tint,
    badge,
    tags,
    features,
    delivery,
    rating: ratingRaw,
    sales,
    featured: form.featured,
    status: form.status,
  };
}

type ApiResult = {
  ok?: boolean;
  product?: Product;
  error?: string;
};

export function AdminProductsManager({
  initialProducts,
  categories,
  sellers,
}: {
  initialProducts: Product[];
  categories: CategoryInfo[];
  sellers: SellerOption[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProductStatus>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm(categories));
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.key, category])),
    [categories],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      if (statusFilter !== "all" && (product.status ?? "draft") !== statusFilter) return false;
      if (!term) return true;
      return (
        product.id.includes(term) ||
        product.name.fa.toLowerCase().includes(term) ||
        product.name.en.toLowerCase().includes(term)
      );
    });
  }, [products, search, statusFilter]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: products.length, draft: 0, published: 0, archived: 0 };
    for (const product of products) {
      const status = product.status ?? "draft";
      result[status] = (result[status] ?? 0) + 1;
    }
    return result;
  }, [products]);

  function patchForm(patch: Partial<FormState>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm(categories));
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditingId(product.id);
    setForm(productToForm(product));
    setFormError(null);
    setFormOpen(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function closeForm() {
    if (submitting) return;
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  }

  function toggleDelivery(kind: DeliveryKind) {
    setForm((prev) => {
      const exists = prev.delivery.includes(kind);
      return {
        ...prev,
        delivery: exists ? prev.delivery.filter((item) => item !== kind) : [...prev.delivery, kind],
      };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    let payload: Record<string, unknown>;
    try {
      payload = buildPayload(form);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "اطلاعات فرم معتبر نیست.");
      return;
    }

    const editing = editingId !== null;
    setSubmitting(true);
    try {
      const response = await fetch(
        editing ? `/api/admin/products/${encodeURIComponent(editingId)}` : "/api/admin/products",
        {
          method: editing ? "PUT" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => null)) as ApiResult | null;
      if (!response.ok || !data?.ok || !data.product) {
        setFormError(data?.error || "ذخیره محصول ناموفق بود.");
        return;
      }
      const saved = data.product;
      setProducts((prev) =>
        editing ? prev.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...prev],
      );
      setNotice({
        kind: "ok",
        text: editing
          ? `محصول «${saved.name.fa}» به‌روزرسانی شد.`
          : `محصول «${saved.name.fa}» ساخته شد.`,
      });
      setFormOpen(false);
      setEditingId(null);
    } catch {
      setFormError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(product: Product) {
    if (busyId) return;
    if (!window.confirm(`محصول «${product.name.fa}» برای همیشه حذف شود؟`)) return;
    setBusyId(product.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = (await response.json().catch(() => null)) as ApiResult | null;
      if (!response.ok || !data?.ok) {
        setNotice({ kind: "err", text: data?.error || "حذف محصول ناموفق بود." });
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== product.id));
      if (editingId === product.id) closeForm();
      setNotice({ kind: "ok", text: `محصول «${product.name.fa}» حذف شد.` });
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
            <h1 className="a-title">محصولات</h1>
            <p className="a-sub">
              محصولات را بسازید، قیمت و تخفیف را تعیین کنید و نوع تحویل، نسخه و وضعیت انتشار را مدیریت کنید.
              تغییرات بلافاصله در فروشگاه اعمال می‌شود.
            </p>
          </div>
          <div className="a-top-actions">
            <button type="button" className="a-btn a-btn--primary" onClick={openCreate}>
              <Plus size={16} aria-hidden="true" />
              افزودن محصول
            </button>
          </div>
        </header>

        {notice && (
          <div className={cn("a-status", notice.kind === "err" ? "is-err" : "is-ok")} role="status">
            {notice.text}
          </div>
        )}

        {formOpen && (
          <section className="a-card ap-form-card" aria-labelledby="ap-form-title">
            <div className="ap-form-head">
              <div>
                <h2 id="ap-form-title">{editingId ? `ویرایش محصول: ${editingId}` : "افزودن محصول جدید"}</h2>
                <p>فیلدهای ستاره‌دار الزامی‌اند. برای ویرایش شناسه، محصول جدید بسازید.</p>
              </div>
              <button type="button" className="a-icon-btn" onClick={closeForm} aria-label="بستن فرم" disabled={submitting}>
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <p className="a-status is-err" role="alert">
                {formError}
              </p>
            )}

            <form className="ap-form" onSubmit={handleSubmit} noValidate aria-busy={submitting}>
              <h3 className="ap-section-title">اطلاعات اصلی</h3>
              <div className="a-grid-3">
                <label className="a-field">
                  <span className="a-label">شناسه محصول (انگلیسی) *</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    placeholder="my-product-id"
                    value={form.id}
                    disabled={editingId !== null}
                    onChange={(event) => patchForm({ id: event.target.value })}
                    required
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">دسته‌بندی *</span>
                  <select
                    className="a-input"
                    value={form.category}
                    onChange={(event) => patchForm({ category: event.target.value })}
                    required
                  >
                    {categories.length === 0 && <option value="">دسته‌بندی موجود نیست</option>}
                    {categories.map((category) => (
                      <option key={category.key} value={category.key}>
                        {category.label.fa}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="a-field">
                  <span className="a-label">فروشنده</span>
                  <select
                    className="a-input"
                    value={form.sellerId}
                    onChange={(event) => patchForm({ sellerId: event.target.value })}
                  >
                    <option value="">{editingId ? "بدون تغییر فروشنده" : "خودم (مدیر)"}</option>
                    {sellers.map((seller) => (
                      <option key={seller.id} value={seller.id}>
                        {seller.displayName?.fa || seller.name.fa}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="a-grid-2">
                <label className="a-field">
                  <span className="a-label">نام محصول (فارسی) *</span>
                  <input
                    className="a-input"
                    value={form.nameFa}
                    onChange={(event) => patchForm({ nameFa: event.target.value })}
                    required
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">نام محصول (انگلیسی) *</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    value={form.nameEn}
                    onChange={(event) => patchForm({ nameEn: event.target.value })}
                    required
                  />
                </label>
              </div>

              <div className="a-grid-2">
                <label className="a-field">
                  <span className="a-label">شعار کوتاه (فارسی)</span>
                  <input
                    className="a-input"
                    value={form.taglineFa}
                    onChange={(event) => patchForm({ taglineFa: event.target.value })}
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">شعار کوتاه (انگلیسی)</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    value={form.taglineEn}
                    onChange={(event) => patchForm({ taglineEn: event.target.value })}
                  />
                </label>
              </div>

              <h3 className="ap-section-title">قیمت‌گذاری و تحویل</h3>
              <div className="a-grid-3">
                <label className="a-field">
                  <span className="a-label">قیمت فروش (تومان) *</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    type="number"
                    min={0}
                    step={1}
                    value={form.price}
                    onChange={(event) => patchForm({ price: event.target.value })}
                    required
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">قیمت قبل از تخفیف (اختیاری)</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="خالی = بدون تخفیف"
                    value={form.compareAt}
                    onChange={(event) => patchForm({ compareAt: event.target.value })}
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">نوع قیمت</span>
                  <select
                    className="a-input"
                    value={form.unit}
                    onChange={(event) => patchForm({ unit: event.target.value as ProductUnit })}
                  >
                    {PRODUCT_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {UNIT_LABELS[unit]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="a-grid-3">
                <label className="a-field">
                  <span className="a-label">نسخه *</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    value={form.version}
                    onChange={(event) => patchForm({ version: event.target.value })}
                    required
                  />
                </label>
                <div className="a-field">
                  <span className="a-label">نوع تحویل *</span>
                  <div className="ap-checks">
                    {DELIVERY_KINDS.map((kind) => (
                      <label key={kind} className="ap-check">
                        <input
                          type="checkbox"
                          checked={form.delivery.includes(kind)}
                          onChange={() => toggleDelivery(kind)}
                        />
                        <span>{DELIVERY_LABELS[kind]}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <label className="a-field">
                  <span className="a-label">وضعیت انتشار</span>
                  <select
                    className="a-input"
                    value={form.status}
                    onChange={(event) => patchForm({ status: event.target.value as ProductStatus })}
                  >
                    {PRODUCT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <h3 className="ap-section-title">نمایش و ظاهر</h3>
              <div className="a-grid-3">
                <label className="a-field">
                  <span className="a-label">آیکون محصول</span>
                  <select
                    className="a-input"
                    value={form.icon}
                    onChange={(event) => patchForm({ icon: event.target.value as IconName })}
                  >
                    {ICON_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {ICON_LABELS[name] ? `${ICON_LABELS[name]} — ${name}` : name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="a-field">
                  <span className="a-label">رنگ کارت</span>
                  <select
                    className="a-input"
                    value={form.tint}
                    onChange={(event) => patchForm({ tint: event.target.value as ProductTint })}
                  >
                    {PRODUCT_TINTS.map((tint) => (
                      <option key={tint} value={tint}>
                        {TINT_LABELS[tint]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="a-field">
                  <span className="a-label">رنگ برچسب</span>
                  <select
                    className="a-input"
                    value={form.badgeTone}
                    onChange={(event) => patchForm({ badgeTone: event.target.value as ProductBadgeTone })}
                  >
                    {PRODUCT_BADGE_TONES.map((tone) => (
                      <option key={tone} value={tone}>
                        {BADGE_TONE_LABELS[tone]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="a-grid-2">
                <label className="a-field">
                  <span className="a-label">متن برچسب (فارسی)</span>
                  <input
                    className="a-input"
                    placeholder="مثلاً پرفروش"
                    value={form.badgeFa}
                    onChange={(event) => patchForm({ badgeFa: event.target.value })}
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">متن برچسب (انگلیسی)</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    placeholder="e.g. Best seller"
                    value={form.badgeEn}
                    onChange={(event) => patchForm({ badgeEn: event.target.value })}
                  />
                </label>
              </div>

              <div className="a-grid-3">
                <label className="a-field">
                  <span className="a-label">امتیاز (۰ تا ۵)</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    type="number"
                    min={0}
                    max={5}
                    step={0.1}
                    value={form.rating}
                    onChange={(event) => patchForm({ rating: event.target.value })}
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">تعداد فروش</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    type="number"
                    min={0}
                    step={1}
                    value={form.sales}
                    onChange={(event) => patchForm({ sales: event.target.value })}
                  />
                </label>
                <div className="a-field">
                  <span className="a-label">ویژگی‌ها</span>
                  <label className="ap-check ap-check--boxed">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(event) => patchForm({ featured: event.target.checked })}
                    />
                    <span>نمایش در محصولات منتخب کدرا</span>
                  </label>
                </div>
              </div>

              <h3 className="ap-section-title">توضیحات، برچسب‌ها و ویژگی‌ها</h3>
              <div className="a-grid-2">
                <label className="a-field">
                  <span className="a-label">توضیحات (فارسی)</span>
                  <textarea
                    className="a-input a-textarea"
                    rows={4}
                    value={form.descriptionFa}
                    onChange={(event) => patchForm({ descriptionFa: event.target.value })}
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">توضیحات (انگلیسی)</span>
                  <textarea
                    className="a-input a-textarea"
                    dir="ltr"
                    rows={4}
                    value={form.descriptionEn}
                    onChange={(event) => patchForm({ descriptionEn: event.target.value })}
                  />
                </label>
              </div>

              <div className="a-grid-2">
                <label className="a-field">
                  <span className="a-label">برچسب‌ها (فارسی، جداشده با ویرگول)</span>
                  <input
                    className="a-input"
                    placeholder="فروشگاه، لایسنس، ووکامرس"
                    value={form.tagsFa}
                    onChange={(event) => patchForm({ tagsFa: event.target.value })}
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">برچسب‌ها (انگلیسی، comma separated)</span>
                  <input
                    className="a-input"
                    dir="ltr"
                    placeholder="store, license, woocommerce"
                    value={form.tagsEn}
                    onChange={(event) => patchForm({ tagsEn: event.target.value })}
                  />
                </label>
              </div>

              <div className="a-grid-2">
                <label className="a-field">
                  <span className="a-label">ویژگی‌ها (فارسی؛ هر خط یک ویژگی) *</span>
                  <textarea
                    className="a-input a-textarea"
                    rows={5}
                    placeholder={"نصب سریع روی هاست فارسی\nپشتیبانی و آپدیت نسخه"}
                    value={form.featuresFa}
                    onChange={(event) => patchForm({ featuresFa: event.target.value })}
                  />
                </label>
                <label className="a-field">
                  <span className="a-label">ویژگی‌ها (انگلیسی؛ هر خط یک ویژگی)</span>
                  <textarea
                    className="a-input a-textarea"
                    dir="ltr"
                    rows={5}
                    placeholder={"Fast install\nUpdates & support"}
                    value={form.featuresEn}
                    onChange={(event) => patchForm({ featuresEn: event.target.value })}
                  />
                </label>
              </div>

              <div className="ap-form-actions">
                <button type="submit" className="a-btn a-btn--primary" disabled={submitting}>
                  <Save size={16} aria-hidden="true" />
                  {submitting ? "در حال ذخیره..." : editingId ? "ذخیره تغییرات" : "ساخت محصول"}
                </button>
                <button type="button" className="a-btn a-btn--ghost" onClick={closeForm} disabled={submitting}>
                  انصراف
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="a-card">
          <div className="ap-toolbar">
            <div className="ap-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="جستجو در نام یا شناسه محصول…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="جستجوی محصولات"
              />
            </div>
            <div className="ap-status-tabs" role="tablist" aria-label="فیلتر وضعیت">
              {(["all", ...PRODUCT_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  className={cn("ap-status-tab", statusFilter === status && "is-active")}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "all" ? "همه" : STATUS_LABELS[status]}
                  <span>{counts[status] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="ap-empty">
              <p>محصولی با این فیلترها پیدا نشد.</p>
              {products.length === 0 && (
                <button type="button" className="a-btn a-btn--primary" onClick={openCreate}>
                  <Plus size={16} aria-hidden="true" />
                  ساخت اولین محصول
                </button>
              )}
            </div>
          ) : (
            <div className="ap-table-wrap">
              <table className="ap-table">
                <thead>
                  <tr>
                    <th>محصول</th>
                    <th>دسته‌بندی</th>
                    <th>قیمت</th>
                    <th>تحویل</th>
                    <th>نسخه</th>
                    <th>وضعیت</th>
                    <th aria-label="عملیات" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => {
                    const category = categoryMap.get(product.category);
                    const status = product.status ?? "draft";
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="ap-product">
                            <span className={cn("ap-product-icon", `ap-tint-${product.tint}`)} aria-hidden="true">
                              <Icon name={product.icon} size={19} />
                            </span>
                            <span className="ap-product-copy">
                              <strong>{product.name.fa}</strong>
                              <small dir="ltr">{product.id}</small>
                            </span>
                            {product.featured && <span className="ap-featured">منتخب</span>}
                          </div>
                        </td>
                        <td>{category ? category.label.fa : product.category}</td>
                        <td>
                          <span className="ap-price">{product.price.toLocaleString("fa-IR")} تومان</span>
                          {product.compareAt && (
                            <del className="ap-compare">{product.compareAt.toLocaleString("fa-IR")}</del>
                          )}
                        </td>
                        <td>
                          <span className="ap-delivery">
                            {product.delivery.map((kind) => (
                              <span key={kind} className="ap-chip">
                                {DELIVERY_LABELS[kind]}
                              </span>
                            ))}
                          </span>
                        </td>
                        <td dir="ltr" className="ap-version">
                          {product.version}
                        </td>
                        <td>
                          <span className={cn("ap-status-chip", STATUS_TONES[status])}>
                            {STATUS_LABELS[status]}
                          </span>
                        </td>
                        <td>
                          <div className="ap-row-actions">
                            <button
                              type="button"
                              className="a-btn a-btn--ghost ap-row-btn"
                              onClick={() => openEdit(product)}
                            >
                              <Pencil size={14} aria-hidden="true" />
                              ویرایش
                            </button>
                            <button
                              type="button"
                              className="a-icon-btn danger"
                              onClick={() => handleDelete(product)}
                              disabled={busyId === product.id}
                              aria-label={`حذف ${product.name.fa}`}
                              title="حذف محصول"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
