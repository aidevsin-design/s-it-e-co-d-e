import { describe, expect, it } from "vitest";
import { dummyPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { buildInitials, normalizeEmail, normalizeIranMobile } from "@/lib/auth/users";
import { loginSchema, signupSchema } from "@/lib/validation/auth";
import { productCreateSchema, productUpdateSchema } from "@/lib/validation/product";

const validProduct = {
  id: "test-product-1",
  name: { fa: "محصول تست", en: "Test product" },
  tagline: { fa: "شعار کوتاه", en: "Short tagline" },
  description: { fa: "توضیحات کامل", en: "Full description" },
  category: "scripts",
  price: 500_000,
  compareAt: 700_000,
  unit: "one-time",
  delivery: ["file", "license"],
  badge: { text: { fa: "جدید", en: "New" }, tone: "accent" },
  rating: 4.5,
  sales: 10,
  version: "v1.2.0",
  icon: "Package",
  tint: "emerald",
  tags: [{ fa: "تست", en: "test" }],
  features: [{ fa: "ویژگی اول", en: "First feature" }],
  featured: true,
  status: "published",
};

describe("رمز عبور", () => {
  it("هش scrypt با نمک تصادفی می‌سازد و رمز درست را تأیید می‌کند", async () => {
    const hashA = await hashPassword("Secret-pass-1405");
    const hashB = await hashPassword("Secret-pass-1405");
    expect(hashA).toMatch(/^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(hashA).not.toBe(hashB);
    expect(hashA).not.toContain("Secret-pass-1405");
    expect(await verifyPassword("Secret-pass-1405", hashA)).toBe(true);
    expect(await verifyPassword("Secret-pass-1405", hashB)).toBe(true);
    expect(await verifyPassword("wrong-password", hashA)).toBe(false);
  });

  it("هش خراب یا دستکاری‌شده را رد می‌کند", async () => {
    const hash = await hashPassword("Secret-pass-1405");
    const tampered = hash.slice(0, -1) + (hash.endsWith("0") ? "1" : "0");
    expect(await verifyPassword("Secret-pass-1405", tampered)).toBe(false);
    expect(await verifyPassword("Secret-pass-1405", "plaintext")).toBe(false);
    expect(await verifyPassword("Secret-pass-1405", "scrypt$1$8$1$abcd$abcd")).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });

  it("dummyPasswordCheck بدون خطا کامل می‌شود", async () => {
    await expect(dummyPasswordCheck("anything")).resolves.toBeUndefined();
  });
});

describe("اعتبارسنجی ورود و ثبت‌نام", () => {
  it("loginSchema ورودی درست را می‌پذیرد و پیش‌فرض remember را false می‌گذارد", () => {
    const parsed = loginSchema.parse({ identifier: "  negar@kodra.ir ", password: "KodraAdmin!1405" });
    expect(parsed).toEqual({ identifier: "negar@kodra.ir", password: "KodraAdmin!1405", remember: false });
  });

  it("loginSchema رمز خالی یا شناسه کوتاه را رد می‌کند", () => {
    expect(loginSchema.safeParse({ identifier: "ab", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: "negar@kodra.ir", password: "" }).success).toBe(false);
  });

  it("signupSchema شماره موبایل را نرمال و قوانین را الزامی می‌کند", () => {
    const parsed = signupSchema.parse({
      name: "  کاربر تست  ",
      mobile: "0912 345 6789",
      email: " user@example.com ",
      password: "StrongPass1",
      terms: true,
    });
    expect(parsed.name).toBe("کاربر تست");
    expect(parsed.mobile).toBe("09123456789");
    expect(parsed.email).toBe("user@example.com");

    expect(
      signupSchema.safeParse({
        name: "کاربر تست",
        mobile: "09123456789",
        email: "user@example.com",
        password: "short",
        terms: true,
      }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        name: "کاربر تست",
        mobile: "09123456789",
        email: "bad-email",
        password: "StrongPass1",
        terms: true,
      }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        name: "کاربر تست",
        mobile: "09123456789",
        email: "user@example.com",
        password: "StrongPass1",
        terms: false,
      }).success,
    ).toBe(false);
  });
});

describe("نرمال‌سازی کاربر", () => {
  it("normalizeIranMobile قالب‌های رایج ایران را یکسان‌سازی می‌کند", () => {
    expect(normalizeIranMobile("09123456789")).toBe("09123456789");
    expect(normalizeIranMobile("+98 912 345 6789")).toBe("09123456789");
    expect(normalizeIranMobile("00989123456789")).toBe("09123456789");
    expect(normalizeIranMobile("989123456789")).toBe("09123456789");
    expect(normalizeIranMobile("0912-345-6789")).toBe("09123456789");
    expect(normalizeIranMobile("12345")).toBeNull();
    expect(normalizeIranMobile("02188888888")).toBeNull();
  });

  it("normalizeEmail و buildInitials خروجی پایدار می‌دهند", () => {
    expect(normalizeEmail("  Test@Example.COM ")).toBe("test@example.com");
    expect(buildInitials("سارا محمدی")).toEqual({ fa: "س", en: "س" });
    expect(buildInitials("  ")).toEqual({ fa: "؟", en: "?" });
  });
});

describe("اعتبارسنجی محصول", () => {
  it("محصول معتبر را با پیش‌فرض‌ها می‌پذیرد", () => {
    const parsed = productCreateSchema.parse(validProduct);
    expect(parsed.id).toBe("test-product-1");
    expect(parsed.compareAt).toBe(700_000);
    expect(parsed.rating).toBe(4.5);

    const minimal = productCreateSchema.parse({
      ...validProduct,
      compareAt: undefined,
      unit: undefined,
      badge: undefined,
      rating: undefined,
      sales: undefined,
      version: undefined,
      icon: undefined,
      tint: undefined,
      tags: undefined,
      featured: undefined,
      status: undefined,
    });
    expect(minimal.compareAt).toBeNull();
    expect(minimal.unit).toBe("one-time");
    expect(minimal.badge).toBeNull();
    expect(minimal.rating).toBe(0);
    expect(minimal.sales).toBe(0);
    expect(minimal.version).toBe("v1.0.0");
    expect(minimal.icon).toBe("Package");
    expect(minimal.tint).toBe("emerald");
    expect(minimal.tags).toEqual([]);
    expect(minimal.featured).toBe(false);
    expect(minimal.status).toBe("draft");
  });

  it("شناسه نامعتبر، قیمت منفی، تخفیف نامعتبر و فیلدهای ناقص را رد می‌کند", () => {
    const invalidCases: unknown[] = [
      { ...validProduct, id: "Bad_ID" },
      { ...validProduct, id: "a" },
      { ...validProduct, id: "-starts-with-dash" },
      { ...validProduct, price: -1 },
      { ...validProduct, price: 100.5 },
      { ...validProduct, compareAt: 400_000 },
      { ...validProduct, compareAt: 500_000 },
      { ...validProduct, compareAt: -5 },
      { ...validProduct, delivery: [] },
      { ...validProduct, delivery: ["file", "file"] },
      { ...validProduct, delivery: ["email"] },
      { ...validProduct, icon: "Box" },
      { ...validProduct, tint: "purple" },
      { ...validProduct, unit: "yearly" },
      { ...validProduct, status: "deleted" },
      { ...validProduct, rating: 5.1 },
      { ...validProduct, sales: -1 },
      { ...validProduct, features: [] },
      { ...validProduct, name: { fa: "", en: "Name" } },
      { ...validProduct, id: undefined },
      { ...validProduct, badge: { text: { fa: "x", en: "x" }, tone: "vip" } },
    ];
    for (const candidate of invalidCases) {
      expect(productCreateSchema.safeParse(candidate).success, JSON.stringify(candidate)).toBe(false);
    }
  });

  it("productUpdateSchema شناسه را اختیاری می‌کند اما بقیه قواعد را نگه می‌دارد", () => {
    const { id: _id, ...withoutId } = validProduct;
    void _id;
    const parsed = productUpdateSchema.parse(withoutId);
    expect(parsed.id).toBeUndefined();
    expect(parsed.name.fa).toBe("محصول تست");
    expect(productUpdateSchema.safeParse({ ...withoutId, compareAt: 100 }).success).toBe(false);
  });
});
