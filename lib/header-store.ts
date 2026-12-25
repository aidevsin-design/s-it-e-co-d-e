import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { cloneDefaultConfig } from "./default-config";
import { normalizeHeaderConfig } from "./normalize";
import type { HeaderConfig } from "./types";

/**
 * لایه ذخیره‌سازی هدر روی فایل JSON.
 * قبل از هر نوشتن، یک نسخه پشتیبان زمان‌دار در data/backups نگه داشته می‌شود و
 * نوشتن با فایل موقت + rename اتمیک انجام می‌شود.
 */

const DATA_DIR = path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "header-config.json");
const BACKUPS_DIR = path.join(DATA_DIR, "backups");
const BACKUP_PREFIX = "header-config-";
const MAX_BACKUPS = 20;

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function readHeaderConfig(): Promise<HeaderConfig> {
  try {
    const raw = await fs.readFile(CONFIG_FILE, "utf8");
    return normalizeHeaderConfig(JSON.parse(raw));
  } catch {
    return cloneDefaultConfig();
  }
}

async function backupCurrentConfig(): Promise<string | null> {
  let existing: string;
  try {
    existing = await fs.readFile(CONFIG_FILE, "utf8");
  } catch {
    return null;
  }
  if (!existing.trim()) return null;

  await fs.mkdir(BACKUPS_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `${BACKUP_PREFIX}${stamp}-${randomBytes(3).toString("hex")}.json`;
  const target = path.join(BACKUPS_DIR, filename);
  await fs.writeFile(target, existing, "utf8");
  await pruneBackups();
  return filename;
}

async function pruneBackups(): Promise<void> {
  try {
    const entries = (await fs.readdir(BACKUPS_DIR))
      .filter((name) => name.startsWith(BACKUP_PREFIX) && name.endsWith(".json"))
      .sort();
    const overflow = entries.length - MAX_BACKUPS;
    if (overflow <= 0) return;
    await Promise.all(
      entries.slice(0, overflow).map((name) => fs.rm(path.join(BACKUPS_DIR, name), { force: true })),
    );
  } catch (error) {
    console.error("[header-store] pruning backups failed", error);
  }
}

export async function writeHeaderConfig(input: unknown): Promise<HeaderConfig> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new Error("ساختار تنظیمات هدر معتبر نیست.");
  }

  return enqueueWrite(async () => {
    const normalized = normalizeHeaderConfig(input);
    const config: HeaderConfig = {
      ...normalized,
      meta: {
        ...normalized.meta,
        updatedAt: new Date().toISOString(),
      },
    };

    await fs.mkdir(DATA_DIR, { recursive: true });
    await backupCurrentConfig();

    const tempFile = `${CONFIG_FILE}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(config, null, 2), "utf8");
    await fs.rename(tempFile, CONFIG_FILE);
    return config;
  });
}

export async function listHeaderConfigBackups(): Promise<string[]> {
  try {
    const entries = await fs.readdir(BACKUPS_DIR);
    return entries
      .filter((name) => name.startsWith(BACKUP_PREFIX) && name.endsWith(".json"))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}
