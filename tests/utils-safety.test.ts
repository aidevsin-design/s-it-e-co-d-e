import { describe, expect, it } from "vitest";
import { DEFAULT_HEADER_CONFIG } from "@/lib/default-config";
import { normalizeHeaderConfig } from "@/lib/normalize";
import { externalLinkProps, safeHref, sanitizeHref } from "@/lib/utils";

const ALLOWED_HREFS = [
  "/",
  "/products",
  "/products?cat=api&type=ai-keys",
  "/categories/bots",
  "/products/telegram-shop-bot#reviews",
  "#cart",
  "#wishlist",
  "?page=2",
  "https://kodra.ir/products?q=ai",
  "http://localhost:3000/admin",
  "mailto:hello@kodra.ir",
  "mailto:first.last+tag@sub.kodra.ir",
  "tel:+982191002480",
  "tel:+98 21 9100 2480",
];

const BLOCKED_HREFS = [
  "",
  "   ",
  "javascript:alert(1)",
  "JaVaScRiPt:alert(1)",
  "  javascript:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "vbscript:msgbox(1)",
  "file:///etc/passwd",
  "//evil.example/path",
  "///evil.example",
  "/\\evil.example",
  "/products\\evil",
  "/products\njavascript:alert(1)",
  "/products\tfoo",
  "https://",
  "http://",
  "mailto:not-an-email",
  "mailto:hello@kodra.ir?body=<script>",
  "tel:abc",
  "relative/path",
  "products",
  '" onmouseover="alert(1)',
  "javascript:alert(1)".padEnd(600, "a"),
];

describe("sanitizeHref / safeHref", () => {
  it.each(ALLOWED_HREFS)("اجازه لینک امن %s را می‌دهد", (href) => {
    expect(safeHref(href)).toBe(href);
    expect(sanitizeHref(href, "/fallback")).toBe(href);
  });

  it.each(BLOCKED_HREFS)("لینک ناامن %j را مسدود می‌کند", (href) => {
    expect(safeHref(href)).toBe("#");
    expect(sanitizeHref(href, "/fallback")).toBe("/fallback");
  });

  it("مقدار غیر رشته‌ای را با fallback امن جایگزین می‌کند", () => {
    expect(sanitizeHref(null, "/products")).toBe("/products");
    expect(sanitizeHref(123, "/products")).toBe("/products");
    expect(sanitizeHref({}, "/products")).toBe("/products");
  });

  it("اگر خود fallback ناامن باشد از # استفاده می‌کند", () => {
    expect(sanitizeHref("javascript:alert(1)", "javascript:alert(2)")).toBe("#");
    expect(sanitizeHref("javascript:alert(1)", "//evil.example")).toBe("#");
  });

  it("لینک‌های بیرونی را با propهای امن تشخیص می‌دهد", () => {
    expect(externalLinkProps("https://kodra.ir")).toEqual({ target: "_blank", rel: "noopener noreferrer" });
    expect(externalLinkProps("/products")).toEqual({});
    expect(externalLinkProps("#cart")).toEqual({});
  });
});

describe("normalizeHeaderConfig — پاک‌سازی href", () => {
  it("همه hrefهای ناامن را در بخش‌های مختلف هدر جایگزین می‌کند", () => {
    const input = structuredClone(DEFAULT_HEADER_CONFIG) as unknown as {
      general: { homeHref: string };
      topBar: { phone: { href: string }; email: { href: string }; links: Array<{ href: string }> };
      nav: {
        items: Array<{
          href: string;
          columns: Array<{ links: Array<{ href: string; children: Array<{ href: string }> }> }>;
          promo?: { href: string };
        }>;
      };
      profile: { groups: Array<{ items: Array<{ href: string }> }> };
    };

    input.general.homeHref = "javascript:alert(1)";
    input.topBar.phone.href = "javascript:alert(2)";
    input.topBar.email.href = "//evil.example/steal";
    input.topBar.links[0].href = "data:text/html,<script>alert(1)</script>";
    input.nav.items[1].href = "//evil.example/nav";
    input.nav.items[1].columns[0].links[0].href = "javascript:void(0)";
    input.nav.items[1].columns[0].links[0].children[0].href = "https://kodra.ir/ok?x=1";
    const promoItem = input.nav.items.find((item) => item.promo);
    if (promoItem?.promo) promoItem.promo.href = "vbscript:evil";

    const output = normalizeHeaderConfig(input);

    expect(output.general.homeHref).toBe("/");
    expect(output.topBar.phone.href).toBe(DEFAULT_HEADER_CONFIG.topBar.phone.href);
    expect(output.topBar.email.href).toBe(DEFAULT_HEADER_CONFIG.topBar.email.href);
    expect(output.topBar.links[0].href).toBe("#");
    expect(output.nav.items[1].href).toBe("/");
    expect(output.nav.items[1].columns[0].links[0].href).toBe("#");
    expect(output.nav.items[1].columns[0].links[0].children?.[0]?.href).toBe("https://kodra.ir/ok?x=1");
    const normalizedPromo = output.nav.items.find((item) => item.promo)?.promo;
    if (normalizedPromo) expect(normalizedPromo.href).toBe("/products");

    const allHrefs = JSON.stringify(output);
    expect(allHrefs).not.toContain("javascript:");
    expect(allHrefs).not.toContain("vbscript:");
    expect(allHrefs).not.toContain("data:text/html");
    expect(allHrefs).not.toContain("//evil.example");
  });

  it("ورودی نامعتبر را به کانفیگ پیش‌فرض معتبر تبدیل می‌کند", () => {
    for (const bad of [null, undefined, "string", 42, [], { nav: "bad", topBar: null }]) {
      const result = normalizeHeaderConfig(bad);
      expect(result.version).toBe(1);
      expect(result.nav.items.length).toBeGreaterThan(0);
      expect(result.currencies.length).toBeGreaterThan(0);
      expect(result.currencies.some((currency) => currency.enabled)).toBe(true);
    }
  });
});
