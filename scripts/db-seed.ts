/**
 * راه‌اندازی پایگاه‌داده: اجرای migration و کاشت داده اولیه.
 *
 *   npm.cmd run db:migrate   فقط migration
 *   npm.cmd run db:seed      migration + کاشت داده (idempotent)
 *
 * در production رمز حساب‌های seed را از متغیرهای محیطی (SEED_*) تنظیم کنید.
 */
import { existsSync, promises as fs } from "node:fs";
import path from "node:path";

function parseEnvLine(line: string): [string, string] | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  const withoutExport = trimmed.startsWith("export ") ? trimmed.slice(7).trim() : trimmed;
  const eq = withoutExport.indexOf("=");
  if (eq <= 0) return null;
  const key = withoutExport.slice(0, eq).trim();
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return null;
  let value = withoutExport.slice(eq + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    value = value.slice(1, -1);
  }
  return [key, value];
}

async function loadEnvFile(filename: string): Promise<void> {
  const fullPath = path.join(process.cwd(), filename);
  if (!existsSync(fullPath)) return;
  const content = await fs.readFile(fullPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const parsed = parseEnvLine(line);
    if (!parsed) continue;
    const [key, value] = parsed;
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

async function main(): Promise<void> {
  const migrateOnly = process.argv.includes("--migrate-only");

  await loadEnvFile(".env.local");
  await loadEnvFile(".env");

  const { getActiveDbDriver, getDb, runMigrations } = await import("@/lib/db");

  await runMigrations();
  const driver = process.env.DB_DRIVER ?? getActiveDbDriver() ?? "unknown";

  let summaryText = "";
  if (!migrateOnly) {
    const { seedDatabase } = await import("@/lib/db/seed");
    const db = await getDb();
    const summary = await seedDatabase(db);
    summaryText = summary.skipped
      ? "داده اولیه از قبل موجود بود؛ چیزی کاشته نشد."
      : `کاشته شد: ${summary.usersInserted} کاربر، ${summary.categoriesInserted} دسته‌بندی، ${summary.productsInserted} محصول.`;
  }

  const db = await getDb();
  await db.close();

  console.log(`[db] driver=${driver} migration انجام شد.${summaryText ? " " + summaryText : ""}`);
}

main().catch((error) => {
  console.error("[db] راه‌اندازی پایگاه‌داده ناموفق بود:", error);
  process.exitCode = 1;
});
