import { promises as fs } from "node:fs";
import path from "node:path";
import { MIGRATIONS } from "./migrations";

/**
 * لایه دسترسی به پایگاه‌داده با یک قرارداد واحد:
 * - در production با تنظیم DATABASE_URL از درایور رسمی PostgreSQL (pg) استفاده می‌شود.
 * - در نبود DATABASE_URL (توسعه/تست/پیش‌نمایش تک‌نمونه) از PGlite، نسخه WASM همان PostgreSQL،
 *   با ذخیره‌سازی فایل محلی استفاده می‌شود تا پروژه بدون سرور جداگانه هم اجرا شود.
 * برای استقرار چندنمونه‌ای حتماً DATABASE_URL را تنظیم کنید.
 */

export type QueryResult<T> = {
  rows: T[];
  rowCount: number;
};

export type DbClient = {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T>;
  close(): Promise<void>;
};

export type DbDriverName = "pg" | "pglite";

type GlobalDatabaseState = typeof globalThis & {
  __kodraDb?: Promise<DbClient>;
  __kodraDbDriver?: DbDriverName;
};

const globalDatabase = globalThis as GlobalDatabaseState;

const PG_MIGRATION_LOCK_KEY = 724_903_118;

export function resolveDbDriver(): DbDriverName {
  const explicit = process.env.DB_DRIVER?.trim().toLowerCase();
  if (explicit === "pg" || explicit === "postgres" || explicit === "postgresql") {
    if (!process.env.DATABASE_URL) {
      throw new Error("DB_DRIVER=pg requires DATABASE_URL to be set.");
    }
    return "pg";
  }
  if (explicit === "pglite") return "pglite";
  return process.env.DATABASE_URL ? "pg" : "pglite";
}

async function createPgClient(): Promise<DbClient> {
  const { Pool } = await import("pg");
  const useSsl = process.env.DATABASE_SSL === "true";
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.PG_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: useSsl
      ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" }
      : undefined,
  });

  pool.on("error", (error) => {
    console.error("[db] idle PostgreSQL client error", error);
  });

  type PgQueryable = {
    query(text: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
  };

  function wrapPg(client: PgQueryable): DbClient {
    return {
      async query<T>(text: string, params: unknown[] = []) {
        const result = await client.query(text, params);
        return { rows: result.rows as T[], rowCount: result.rowCount ?? result.rows.length };
      },
      async exec(sql: string) {
        await client.query(sql);
      },
      async transaction<T>(fn: (tx: DbClient) => Promise<T>) {
        if (client === (pool as unknown as PgQueryable)) {
          const dedicated = await pool.connect();
          try {
            await dedicated.query("BEGIN");
            const result = await fn(wrapPg(dedicated));
            await dedicated.query("COMMIT");
            return result;
          } catch (error) {
            try {
              await dedicated.query("ROLLBACK");
            } catch {
              /* ignore rollback failure */
            }
            throw error;
          } finally {
            dedicated.release();
          }
        }
        // تراکنش تودرتو در همان اتصال اختصاصی اجرا می‌شود.
        return fn(wrapPg(client));
      },
      async close() {
        await pool.end();
      },
    };
  }

  return wrapPg(pool);
}

async function createPgliteClient(): Promise<DbClient> {
  const { PGlite } = await import("@electric-sql/pglite");
  const configured = process.env.PGLITE_DATA_DIR?.trim();
  const dataDir = !configured
    ? path.join(process.cwd(), ".data", "pglite")
    : configured === "memory://"
      ? "memory://"
      : path.isAbsolute(configured)
        ? configured
        : path.join(/*turbopackIgnore: true*/ process.cwd(), configured);
  let pglite: InstanceType<typeof PGlite>;

  if (dataDir === "memory://") {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[db] PGlite in-memory is being used in production. Data will be lost on restart. Set DATABASE_URL for PostgreSQL.",
      );
    }
    pglite = new PGlite("memory://");
  } else {
    await fs.mkdir(dataDir, { recursive: true });
    if (process.env.NODE_ENV === "production") {
      console.warn(
        `[db] PGlite (embedded single-instance PostgreSQL) is being used at ${dataDir}. Set DATABASE_URL for production multi-instance deployments.`,
      );
    }
    pglite = new PGlite(dataDir);
  }

  await pglite.waitReady;

  type PgliteQueryable = {
    query<T>(text: string, params?: unknown[]): Promise<{
      rows: T[];
      affectedRows?: number;
      rowCount?: number;
      command?: string;
    }>;
    exec(sql: string): Promise<unknown>;
  };

  function wrapPglite(target: PgliteQueryable): DbClient {
    return {
      async query<T>(text: string, params: unknown[] = []) {
        const result = await target.query<T>(text, params);
        const command = result.command ?? "";
        const rowCount = command === "SELECT" ? result.rows.length : (result.affectedRows ?? result.rowCount ?? result.rows.length);
        return { rows: result.rows, rowCount };
      },
      async exec(sql: string) {
        await target.exec(sql);
      },
      async transaction<T>(fn: (tx: DbClient) => Promise<T>) {
        if ("transaction" in target && typeof (target as { transaction?: unknown }).transaction === "function") {
          return (target as unknown as { transaction: (cb: (tx: PgliteQueryable) => Promise<T>) => Promise<T> }).transaction(
            (tx) => fn(wrapPglite(tx)),
          );
        }
        await pglite.query("BEGIN");
        try {
          const result = await fn(wrapPglite(pglite as unknown as PgliteQueryable));
          await pglite.query("COMMIT");
          return result;
        } catch (error) {
          try {
            await pglite.query("ROLLBACK");
          } catch {
            /* ignore rollback failure */
          }
          throw error;
        }
      },
      async close() {
        await pglite.close();
      },
    };
  }

  return wrapPglite(pglite as unknown as PgliteQueryable);
}

async function applyMigrations(db: DbClient): Promise<void> {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  for (const migration of MIGRATIONS) {
    const existing = await db.query<{ id: string }>("SELECT id FROM _migrations WHERE id = $1", [migration.id]);
    if (existing.rows.length > 0) continue;

    await db.transaction(async (tx) => {
      const recheck = await tx.query<{ id: string }>("SELECT id FROM _migrations WHERE id = $1", [migration.id]);
      if (recheck.rows.length > 0) return;
      await tx.exec(migration.sql);
      await tx.query("INSERT INTO _migrations (id) VALUES ($1)", [migration.id]);
    });
  }
}

/**
 * در PostgreSQL برای جلوگیری از اجرای هم‌زمان migration در چند نمونه،
 * از advisory lock روی یک اتصال اختصاصی استفاده می‌کنیم.
 */
async function withPgMigrationLock<T>(fn: () => Promise<T>): Promise<T> {
  const { Client } = await import("pg");
  const useSsl = process.env.DATABASE_SSL === "true";
  const ssl = useSsl
    ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" }
    : undefined;
  const lockClient = new Client({ connectionString: process.env.DATABASE_URL, ssl });
  await lockClient.connect();
  try {
    await lockClient.query("SELECT pg_advisory_lock($1)", [PG_MIGRATION_LOCK_KEY]);
    try {
      return await fn();
    } finally {
      await lockClient.query("SELECT pg_advisory_unlock($1)", [PG_MIGRATION_LOCK_KEY]);
    }
  } finally {
    await lockClient.end();
  }
}

async function initializeDatabase(): Promise<DbClient> {
  const driver = resolveDbDriver();
  globalDatabase.__kodraDbDriver = driver;
  const db = driver === "pg" ? await createPgClient() : await createPgliteClient();

  try {
    if (driver === "pg") {
      await withPgMigrationLock(() => applyMigrations(db));
    } else {
      await applyMigrations(db);
    }

    // در محیط توسعه/تست، اولین اجرا داده اولیه را می‌کارد تا پروژه بدون مرحله دستی بالا بیاید.
    // در production کاشت داده فقط با دستور صریح «npm run db:seed» و رمزهای محیطی انجام می‌شود.
    if (process.env.NODE_ENV !== "production" && process.env.AUTO_SEED !== "false") {
      const { seedDatabase } = await import("./seed");
      await seedDatabase(db);
    }
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }

  return db;
}

export function getDb(): Promise<DbClient> {
  if (!globalDatabase.__kodraDb) {
    const pending = initializeDatabase().catch((error) => {
      if (globalDatabase.__kodraDb === pending) globalDatabase.__kodraDb = undefined;
      throw error;
    });
    globalDatabase.__kodraDb = pending;
  }
  return globalDatabase.__kodraDb;
}

export function getActiveDbDriver(): DbDriverName | undefined {
  return globalDatabase.__kodraDbDriver;
}

/** فقط برای تست‌ها: اتصال سراسری را می‌بندد تا تست بعدی با تنظیمات تازه شروع کند. */
export async function resetDbForTests(): Promise<void> {
  const pending = globalDatabase.__kodraDb;
  globalDatabase.__kodraDb = undefined;
  globalDatabase.__kodraDbDriver = undefined;
  if (pending) {
    try {
      const db = await pending;
      await db.close();
    } catch {
      /* ignore */
    }
  }
}

export async function runMigrations(): Promise<void> {
  const db = await getDb();
  const driver = getActiveDbDriver();
  if (driver === "pg") {
    await withPgMigrationLock(() => applyMigrations(db));
  } else {
    await applyMigrations(db);
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

export function isForeignKeyViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23503"
  );
}
