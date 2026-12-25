import { hashPassword } from "@/lib/auth/password";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/lib/seed-data";
import { categoryMapOf, buildProductSearchText, type CategoryInfo } from "@/lib/products";
import type { DbClient } from "./index";
import type { UserLevel, UserRole } from "@/lib/types";

export type SeedUserDefinition = {
  id: string;
  email: string;
  phone: string;
  passwordEnv: string;
  devPassword: string;
  name: { fa: string; en: string };
  initials: { fa: string; en: string };
  roles: UserRole[];
  level: UserLevel;
  wallet: number;
  monthlyIncome: number;
  points: number;
  rank: { fa: string; en: string };
  ordersCount: number;
  avatarTone: "brand" | "amber" | "ink";
  sellerProfile?: { nameFa: string; nameEn: string; status: "pending" | "approved" | "suspended" };
};

function resolveSeedEmail(envName: string, devDefault: string): string {
  const value = process.env[envName]?.trim();
  if (value) return value.toLowerCase();
  if (process.env.NODE_ENV === "production") {
    throw new Error(`[seed] ${envName} must be set before seeding in production.`);
  }
  return devDefault;
}

function resolveSeedPassword(envName: string, devDefault: string): string {
  const value = process.env[envName];
  if (value && value.length >= 8) return value;
  if (value && value.length > 0) {
    throw new Error(`[seed] ${envName} must be at least 8 characters long.`);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(`[seed] ${envName} must be set before seeding in production.`);
  }
  return devDefault;
}

export function getSeedUsers(): SeedUserDefinition[] {
  return [
    {
      id: "u-negar",
      email: resolveSeedEmail("SEED_ADMIN_EMAIL", "negar@kodra.ir"),
      phone: "09120001122",
      passwordEnv: "SEED_ADMIN_PASSWORD",
      devPassword: "KodraAdmin!1405",
      name: { fa: "نگار رضایی", en: "Negar Rezaei" },
      initials: { fa: "ن", en: "N" },
      roles: ["admin", "seller"],
      level: "vip",
      wallet: 9_200_000,
      monthlyIncome: 12_800_000,
      points: 9200,
      rank: { fa: "مدیر پلتفرم", en: "Platform admin" },
      ordersCount: 11,
      avatarTone: "ink",
      sellerProfile: { nameFa: "استودیو کدرا", nameEn: "Kodra Studio", status: "approved" },
    },
    {
      id: "u-arash",
      email: resolveSeedEmail("SEED_SELLER_EMAIL", "arash@devstudio.ir"),
      phone: "09192228844",
      passwordEnv: "SEED_SELLER_PASSWORD",
      devPassword: "KodraSeller!1405",
      name: { fa: "آرش کریمی", en: "Arash Karimi" },
      initials: { fa: "آ", en: "A" },
      roles: ["seller", "vip"],
      level: "vip",
      wallet: 18_650_000,
      monthlyIncome: 42_300_000,
      points: 6840,
      rank: { fa: "فروشنده برگزیده", en: "Top-rated seller" },
      ordersCount: 23,
      avatarTone: "amber",
      sellerProfile: { nameFa: "استودیو دِو", nameEn: "Dev Studio", status: "approved" },
    },
    {
      id: "u-sara",
      email: resolveSeedEmail("SEED_BUYER_EMAIL", "sara.mohammadi@example.com"),
      phone: "09123456789",
      passwordEnv: "SEED_BUYER_PASSWORD",
      devPassword: "KodraBuyer!1405",
      name: { fa: "سارا محمدی", en: "Sara Mohammadi" },
      initials: { fa: "س", en: "S" },
      roles: ["buyer"],
      level: "pro",
      wallet: 2_450_000,
      monthlyIncome: 0,
      points: 1240,
      rank: { fa: "رتبه ۸۴۵ جامعه کدرا", en: "#845 in the Kodra community" },
      ordersCount: 7,
      avatarTone: "brand",
    },
  ];
}

export type SeedSummary = {
  usersInserted: number;
  categoriesInserted: number;
  productsInserted: number;
  skipped: boolean;
};

async function columnExists(db: DbClient, table: string, column: string): Promise<boolean> {
  const result = await db.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2
     ) AS exists`,
    [table, column],
  );
  return Boolean(result.rows[0]?.exists);
}

/**
 * کاشت داده اولیه (کاربران، دسته‌بندی‌ها و محصولات نمونه) به‌صورت idempotent.
 * در production باید رمزهای اولیه از متغیرهای محیطی بیایند و مدیر بلافاصله آن‌ها را تغییر دهد.
 */
export async function seedDatabase(db: DbClient): Promise<SeedSummary> {
  const summary: SeedSummary = { usersInserted: 0, categoriesInserted: 0, productsInserted: 0, skipped: true };

  /* ------------------------------- کاربران ------------------------------- */
  const users = getSeedUsers();
  const userIdByRoleKey: Record<string, string> = {};

  for (const user of users) {
    userIdByRoleKey[user.id] = user.id;
    const existing = await db.query<{ id: string }>(
      "SELECT id FROM users WHERE id = $1 OR LOWER(email) = LOWER($2) OR phone = $3 LIMIT 1",
      [user.id, user.email, user.phone],
    );
    if (existing.rows.length > 0) continue;

    const password = resolveSeedPassword(user.passwordEnv, user.devPassword);
    const passwordHash = await hashPassword(password);
    await db.query(
      `INSERT INTO users (
         id, email, phone, password_hash, name_fa, name_en, initials_fa, initials_en,
         roles, level, wallet, monthly_income, points, rank_fa, rank_en, orders_count, avatar_tone
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       ON CONFLICT (id) DO NOTHING`,
      [
        user.id,
        user.email,
        user.phone,
        passwordHash,
        user.name.fa,
        user.name.en,
        user.initials.fa,
        user.initials.en,
        user.roles,
        user.level,
        user.wallet,
        user.monthlyIncome,
        user.points,
        user.rank.fa,
        user.rank.en,
        user.ordersCount,
        user.avatarTone,
      ],
    );
    summary.usersInserted += 1;
    summary.skipped = false;
  }

  for (const user of users) {
    if (!user.sellerProfile) continue;
    await db.query(
      `INSERT INTO seller_profiles (user_id, display_name_fa, display_name_en, status)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO NOTHING`,
      [user.id, user.sellerProfile.nameFa, user.sellerProfile.nameEn, user.sellerProfile.status],
    );
  }

  /* ----------------------------- دسته‌بندی‌ها ---------------------------- */
  for (let index = 0; index < SEED_CATEGORIES.length; index += 1) {
    const category = SEED_CATEGORIES[index];
    const result = await db.query(
      `INSERT INTO categories (
         id, label_fa, label_en, short_label_fa, short_label_en,
         description_fa, description_en, icon, tint, sort_order
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (id) DO NOTHING`,
      [
        category.key,
        category.label.fa,
        category.label.en,
        category.shortLabel.fa,
        category.shortLabel.en,
        category.description.fa,
        category.description.en,
        category.icon,
        category.tint,
        index,
      ],
    );
    if (result.rowCount > 0) {
      summary.categoriesInserted += 1;
      summary.skipped = false;
    }
  }

  /* ------------------------------- محصولات ------------------------------- */
  const categoryMap: Record<string, CategoryInfo> = categoryMapOf(SEED_CATEGORIES);
  const hasCreatedBy = await columnExists(db, "products", "created_by");
  const sellerByCategory: Record<string, string> = {
    api: "u-arash",
    automation: "u-arash",
  };

  for (const product of SEED_PRODUCTS) {
    const category = categoryMap[product.category] ?? null;
    const sellerId = sellerByCategory[product.category] ?? "u-negar";
    const searchText = buildProductSearchText({
      name: product.name,
      tagline: product.tagline,
      category,
      tags: product.tags,
      delivery: product.delivery,
    });
    const columns = [
      "id",
      "category_id",
      "seller_id",
      "name_fa",
      "name_en",
      "tagline_fa",
      "tagline_en",
      "description_fa",
      "description_en",
      "price",
      "compare_at_price",
      "unit",
      "delivery",
      "badge_text_fa",
      "badge_text_en",
      "badge_tone",
      "rating",
      "sales_count",
      "version",
      "icon",
      "tint",
      "tags",
      "features",
      "featured",
      "status",
      "search_text",
    ];
    const values: unknown[] = [
      product.id,
      product.category,
      sellerId,
      product.name.fa,
      product.name.en,
      product.tagline.fa,
      product.tagline.en,
      product.description.fa,
      product.description.en,
      product.price,
      product.compareAt,
      product.unit,
      product.delivery,
      product.badge?.text.fa ?? null,
      product.badge?.text.en ?? null,
      product.badge?.tone ?? null,
      product.rating,
      product.sales,
      product.version,
      product.icon,
      product.tint,
      JSON.stringify(product.tags),
      JSON.stringify(product.features),
      product.featured,
      "published",
      searchText,
    ];
    if (hasCreatedBy) {
      columns.push("created_by");
      values.push(sellerId);
    }
    const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");
    const result = await db.query(
      `INSERT INTO products (${columns.join(", ")}) VALUES (${placeholders}) ON CONFLICT (id) DO NOTHING`,
      values,
    );
    if (result.rowCount > 0) {
      summary.productsInserted += 1;
      summary.skipped = false;
    }
  }

  return summary;
}
