import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase, type SeedSummary } from "@/lib/db/seed";
import {
  CatalogWriteError,
  createProduct,
  deleteProduct,
  getAdminProductById,
  getPublishedCategoryByKey,
  getPublishedProductById,
  getStorefrontSnapshot,
  listAdminProducts,
  listPublishedCategories,
  listPublishedProducts,
  listSellerOptions,
  updateProduct,
} from "@/lib/repositories/catalog";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/lib/seed-data";
import { productCreateSchema, productUpdateSchema } from "@/lib/validation/product";

let seedSummary: SeedSummary;
const createdIds: string[] = [];

function buildProductPayload(overrides: Record<string, unknown> = {}) {
  return productCreateSchema.parse({
    id: "test-product-1",
    name: { fa: "محصول آزمایشی", en: "Test Product" },
    tagline: { fa: "شعار محصول آزمایشی", en: "Test product tagline" },
    description: { fa: "توضیح محصول آزمایشی", en: "Test product description" },
    category: "scripts",
    price: 450_000,
    compareAt: 600_000,
    unit: "one-time",
    delivery: ["file", "license"],
    badge: { text: { fa: "جدید", en: "New" }, tone: "accent" },
    rating: 4.25,
    sales: 7,
    version: "v1.0.0",
    icon: "Package",
    tint: "sky",
    tags: [{ fa: "آزمایشی", en: "testing" }],
    features: [{ fa: "ویژگی آزمایشی", en: "Test feature" }],
    featured: false,
    status: "draft",
    ...overrides,
  });
}

beforeAll(async () => {
  const db = await getDb();
  seedSummary = await seedDatabase(db);
});

afterEach(async () => {
  while (createdIds.length > 0) {
    const id = createdIds.pop();
    if (id) await deleteProduct(id);
  }
});

afterAll(async () => {
  await resetDbForTests();
});

describe("seedDatabase", () => {
  it("داده اولیه را یک‌بار می‌کارد و بار دوم idempotent است", async () => {
    expect(seedSummary.skipped).toBe(false);
    expect(seedSummary.usersInserted).toBe(3);
    expect(seedSummary.categoriesInserted).toBe(SEED_CATEGORIES.length);
    expect(seedSummary.productsInserted).toBe(SEED_PRODUCTS.length);

    const second = await seedDatabase(await getDb());
    expect(second.skipped).toBe(true);
    expect(second.usersInserted).toBe(0);
    expect(second.categoriesInserted).toBe(0);
    expect(second.productsInserted).toBe(0);
  });
});

describe("کاتالوگ منتشرشده", () => {
  it("فقط محصولات منتشرشده را با شمارش درست برمی‌گرداند", async () => {
    const result = await listPublishedProducts({ pageSize: 48 });
    expect(result.total).toBe(SEED_PRODUCTS.length);
    expect(result.items).toHaveLength(SEED_PRODUCTS.length);
    expect(result.items.every((item) => item.status === "published")).toBe(true);
    expect(result.totalPages).toBe(1);

    const categories = await listPublishedCategories();
    expect(categories).toHaveLength(SEED_CATEGORIES.length);
    const sumCounts = categories.reduce((sum, category) => sum + category.count, 0);
    expect(sumCounts).toBe(SEED_PRODUCTS.length);
  });

  it("فیلتر دسته‌بندی و lookup دسته‌بندی کار می‌کند", async () => {
    const categories = await listPublishedCategories();
    const bots = categories.find((category) => category.key === "bots");
    expect(bots).toBeDefined();
    expect(bots?.count).toBe(2);

    const filtered = await listPublishedProducts({ cat: "bots", pageSize: 48 });
    expect(filtered.total).toBe(2);
    expect(filtered.items.map((item) => item.id).sort()).toEqual(["instagram-ai-bot", "telegram-shop-bot"]);
    expect(filtered.items.every((item) => item.category === "bots")).toBe(true);

    const info = await getPublishedCategoryByKey("bots");
    expect(info?.label.fa).toBeTruthy();
    expect(await getPublishedCategoryByKey("does-not-exist")).toBeNull();
  });

  it("جستجو فارسی/انگلیسی، فیلتر قیمت، مرتب‌سازی و صفحه‌بندی را پشتیبانی می‌کند", async () => {
    const persianSearch = await listPublishedProducts({ q: "تلگرام", pageSize: 48 });
    expect(persianSearch.items.map((item) => item.id)).toContain("telegram-shop-bot");

    const englishSearch = await listPublishedProducts({ q: "SEO", pageSize: 48 });
    expect(englishSearch.items.map((item) => item.id)).toContain("seo-api");

    const emptySearch = await listPublishedProducts({ q: "zzzz-no-such-product" });
    expect(emptySearch.total).toBe(0);
    expect(emptySearch.items).toEqual([]);
    expect(emptySearch.totalPages).toBe(1);
    expect(emptySearch.page).toBe(1);

    const all = await listPublishedProducts({ pageSize: 48 });
    const prices = all.items.map((item) => item.price);

    const asc = await listPublishedProducts({ sort: "price-asc", pageSize: 48 });
    const ascPrices = asc.items.map((item) => item.price);
    expect(ascPrices).toEqual([...ascPrices].sort((a, b) => a - b));

    const desc = await listPublishedProducts({ sort: "price-desc", pageSize: 48 });
    const descPrices = desc.items.map((item) => item.price);
    expect(descPrices).toEqual([...descPrices].sort((a, b) => b - a));

    const featuredFallback = await listPublishedProducts({ sort: "not-a-sort", pageSize: 48 });
    const featured = await listPublishedProducts({ sort: "featured", pageSize: 48 });
    expect(featuredFallback.items.map((item) => item.id)).toEqual(featured.items.map((item) => item.id));

    const min = 500_000;
    const max = 2_000_000;
    const range = await listPublishedProducts({ minPrice: min, maxPrice: max, pageSize: 48 });
    const expectedInRange = prices.filter((price) => price >= min && price <= max);
    expect(range.total).toBe(expectedInRange.length);
    expect(range.items.every((item) => item.price >= min && item.price <= max)).toBe(true);

    const pageSize = 4;
    const page1 = await listPublishedProducts({ page: 1, pageSize });
    expect(page1.totalPages).toBe(Math.ceil(SEED_PRODUCTS.length / pageSize));
    expect(page1.items).toHaveLength(4);
    const page2 = await listPublishedProducts({ page: 2, pageSize });
    const page3 = await listPublishedProducts({ page: 3, pageSize });
    expect(page3.items).toHaveLength(SEED_PRODUCTS.length - pageSize * (page1.totalPages - 1));
    const ids = [...page1.items, ...page2.items, ...page3.items].map((item) => item.id);
    expect(new Set(ids).size).toBe(SEED_PRODUCTS.length);

    const clampedPage = await listPublishedProducts({ page: 99, pageSize });
    expect(clampedPage.page).toBe(clampedPage.totalPages);
    const clampedSize = await listPublishedProducts({ page: 0, pageSize: 999 });
    expect(clampedSize.page).toBe(1);
    expect(clampedSize.pageSize).toBe(48);
  });

  it("محصول منتشرشده با شناسه پیدا می‌شود و محصول ناموجود null است", async () => {
    const product = await getPublishedProductById("digital-store-pro");
    expect(product?.name.fa).toBeTruthy();
    expect(product?.sellerName?.fa).toBeTruthy();
    expect(product?.features.length).toBeGreaterThan(0);
    expect(await getPublishedProductById("no-such-product")).toBeNull();
  });

  it("snapshot فروشگاه دسته‌بندی‌ها و محصولات منتشرشده را می‌دهد", async () => {
    const snapshot = await getStorefrontSnapshot();
    expect(snapshot.categories).toHaveLength(SEED_CATEGORIES.length);
    expect(snapshot.products).toHaveLength(SEED_PRODUCTS.length);
    expect(snapshot.products.every((product) => product.status === "published")).toBe(true);
  });

  it("گزینه‌های فروشنده فقط کاربران فروشنده/دارای پروفایل فروش را برمی‌گرداند", async () => {
    const sellers = await listSellerOptions();
    const ids = sellers.map((seller) => seller.id);
    expect(ids).toContain("u-negar");
    expect(ids).toContain("u-arash");
    expect(ids).not.toContain("u-sara");
  });
});

describe("CRUD محصول (مدیریت)", () => {
  it("ساخت پیش‌نویس، انتشار با ویرایش، و حذف کامل چرخه را انجام می‌دهد", async () => {
    const draft = await createProduct(buildProductPayload({ id: "test-draft-flow" }), "u-negar");
    createdIds.push(draft.id);

    expect(draft.status).toBe("draft");
    expect(draft.sellerId).toBe("u-negar");
    expect(draft.price).toBe(450_000);
    expect(draft.compareAt).toBe(600_000);
    expect(draft.delivery).toEqual(["file", "license"]);
    expect(draft.tags).toEqual([{ fa: "آزمایشی", en: "testing" }]);
    expect(draft.features).toEqual([{ fa: "ویژگی آزمایشی", en: "Test feature" }]);

    // پیش‌نویس نباید در فروشگاه عمومی دیده شود.
    expect(await getPublishedProductById(draft.id)).toBeNull();
    const beforeScripts = await getPublishedCategoryByKey("scripts");
    const beforeApi = await getPublishedCategoryByKey("api");
    const publishedBefore = await listPublishedProducts({ pageSize: 48 });
    expect(publishedBefore.items.map((item) => item.id)).not.toContain(draft.id);

    const adminList = await listAdminProducts();
    expect(adminList.map((item) => item.id)).toContain(draft.id);
    expect((await getAdminProductById(draft.id))?.status).toBe("draft");

    // انتشار با تغییر قیمت، تخفیف، تحویل، نسخه و دسته‌بندی.
    const updateInput = productUpdateSchema.parse({
      ...buildProductPayload({
        id: draft.id,
        name: { fa: "محصول به‌روزشده", en: "Updated Product" },
        category: "api",
        price: 123_456,
        compareAt: 200_000,
        delivery: ["file", "service"],
        version: "v2.1.0",
        status: "published",
        featured: true,
      }),
    });
    const updated = await updateProduct(draft.id, updateInput);
    expect(updated).not.toBeNull();
    expect(updated?.name.fa).toBe("محصول به‌روزشده");
    expect(updated?.category).toBe("api");
    expect(updated?.price).toBe(123_456);
    expect(updated?.compareAt).toBe(200_000);
    expect(updated?.delivery).toEqual(["file", "service"]);
    expect(updated?.version).toBe("v2.1.0");
    expect(updated?.status).toBe("published");
    expect(updated?.featured).toBe(true);
    expect(updated?.sellerId).toBe("u-negar");

    const published = await getPublishedProductById(draft.id);
    expect(published?.id).toBe(draft.id);
    expect(published?.price).toBe(123_456);

    const search = await listPublishedProducts({ q: "به‌روزشده", pageSize: 48 });
    expect(search.items.map((item) => item.id)).toContain(draft.id);

    const afterScripts = await getPublishedCategoryByKey("scripts");
    const afterApi = await getPublishedCategoryByKey("api");
    expect(afterScripts?.count).toBe(beforeScripts?.count ?? 0);
    expect(afterApi?.count).toBe((beforeApi?.count ?? 0) + 1);

    const listAfter = await listPublishedProducts({ pageSize: 48 });
    expect(listAfter.total).toBe(SEED_PRODUCTS.length + 1);

    // حذف محصول
    expect(await deleteProduct(draft.id)).toBe(true);
    createdIds.pop();
    expect(await getAdminProductById(draft.id)).toBeNull();
    expect(await getPublishedProductById(draft.id)).toBeNull();
    expect(await deleteProduct(draft.id)).toBe(false);
    expect((await listPublishedProducts({ pageSize: 48 })).total).toBe(SEED_PRODUCTS.length);
  });

  it("فروشنده معتبر را از ورودی می‌پذیرد و نام فروشنده را برمی‌گرداند", async () => {
    const product = await createProduct(
      buildProductPayload({ id: "test-seller-assign", sellerId: "u-arash", status: "published" }),
      "u-negar",
    );
    createdIds.push(product.id);
    expect(product.sellerId).toBe("u-arash");
    expect(product.sellerName?.fa).toBe("آرش کریمی");
  });

  it("شناسه تکراری، دسته نامعتبر و فروشنده نامعتبر را با خطای دامنه رد می‌کند", async () => {
    await expect(createProduct(buildProductPayload({ id: "digital-store-pro" }), "u-negar")).rejects.toMatchObject({
      name: "CatalogWriteError",
      status: 409,
    });

    await expect(
      createProduct(buildProductPayload({ id: "test-bad-cat", category: "no-such-category" }), "u-negar"),
    ).rejects.toMatchObject({ name: "CatalogWriteError", status: 400 });

    await expect(
      createProduct(buildProductPayload({ id: "test-bad-seller", sellerId: "u-sara" }), "u-negar"),
    ).rejects.toMatchObject({ name: "CatalogWriteError", status: 400 });

    const error = await createProduct(buildProductPayload({ id: "test-bad-seller-2", sellerId: "nobody" }), "u-negar").catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(CatalogWriteError);
    expect(await getAdminProductById("test-bad-cat")).toBeNull();
    expect(await getAdminProductById("test-bad-seller")).toBeNull();
  });

  it("ویرایش محصول ناموجود null برمی‌گرداند", async () => {
    const input = productUpdateSchema.parse(buildProductPayload());
    expect(await updateProduct("does-not-exist", input)).toBeNull();
  });
});
