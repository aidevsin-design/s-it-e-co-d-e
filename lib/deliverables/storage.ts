import { randomBytes } from "node:crypto";
import { mkdir, rmdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/** سقف حجم هر فایل تحویلی: ۲۵ مگابایت. */
export const MAX_DELIVERABLE_FILE_BYTES = 25 * 1024 * 1024;
/** سقف بدنه درخواست multipart (فایل + سربار فرم). */
export const MAX_DELIVERABLE_UPLOAD_REQUEST_BYTES = MAX_DELIVERABLE_FILE_BYTES + 1024 * 1024;
export const DELIVERABLE_UPLOAD_SUBDIR = "uploads";

/** ریشه فایل‌های تحویل؛ خارج از public و قابل تنظیم با DELIVERABLES_ROOT. */
export function getDeliverablesRoot(): string {
  const configured = process.env.DELIVERABLES_ROOT?.trim();
  if (configured) return path.resolve(configured);
  return path.resolve(process.cwd(), "data", "deliverables");
}

/**
 * resolve مسیر نسبی داخل ریشه مجاز؛ اگر مسیر مطلق یا خارج از ریشه باشد null برمی‌گردد.
 * خود پوشه ریشه هم مسیر فایل معتبر نیست.
 */
export function resolveWithinRoot(root: string, relativePath: string): string | null {
  const normalizedRoot = path.resolve(root);
  if (!relativePath || path.isAbsolute(relativePath)) return null;
  const absolutePath = path.resolve(normalizedRoot, relativePath);
  const rootWithSep = normalizedRoot.endsWith(path.sep) ? normalizedRoot : normalizedRoot + path.sep;
  if (!absolutePath.startsWith(rootWithSep)) return null;
  return absolutePath;
}

const WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

/** پاکسازی نام فایل ورودی برای ذخیره امن روی دیسک (بدون مسیر، کاراکتر کنترلی یا نام رزرو ویندوز). */
export function sanitizeUploadFileName(originalName: string): string {
  const base = (originalName || "").split(/[\\/]/).pop() ?? "";
  let cleaned = base
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[<>:"|?*]/g, "-")
    .replace(/[\\/]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 120)
    .replace(/[. ]+$/g, "");
  if (!cleaned) cleaned = "file.bin";
  if (WINDOWS_RESERVED_NAME.test(cleaned)) cleaned = `file-${cleaned}`;
  return cleaned;
}

/** آیا مسیر نسبی داخل پوشه uploads است (فقط چنین فایل‌هایی هنگام جایگزینی حذف می‌شوند). */
export function isUploadPath(relativePath: string | null): boolean {
  if (!relativePath) return false;
  const normalized = path.normalize(relativePath).split(path.sep).join("/");
  return normalized.startsWith(`${DELIVERABLE_UPLOAD_SUBDIR}/`);
}

export type StoredUpload = {
  filePath: string;
  absolutePath: string;
  fileName: string;
  bytes: number;
};

/**
 * ذخیره فایل آپلودشده در DELIVERABLES_ROOT/uploads/<deliverableId>/<token>/<safeName>.
 * پوشه token یکتا از بازنویسی/حدس مسیر جلوگیری می‌کند و نام اصلی (پاکسازی‌شده) برای دانلود حفظ می‌شود.
 */
export async function storeUploadedDeliverableFile(
  deliverableId: string,
  originalName: string,
  bytes: Uint8Array,
): Promise<StoredUpload> {
  if (!/^[A-Za-z0-9_-]{1,120}$/.test(deliverableId)) {
    throw new Error("invalid deliverable id for upload");
  }
  const root = getDeliverablesRoot();
  const fileName = sanitizeUploadFileName(originalName);
  const token = randomBytes(8).toString("hex");
  // مسیر نسبی با «/» ذخیره می‌شود تا مستقل از سیستم‌عامل قابل حمل باشد؛ resolveWithinRoot آن را امن resolve می‌کند.
  const relativePath = [DELIVERABLE_UPLOAD_SUBDIR, deliverableId, token, fileName].join("/");
  const absolutePath = resolveWithinRoot(root, relativePath);
  if (!absolutePath) {
    throw new Error("upload path escaped deliverables root");
  }
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, bytes, { flag: "wx" });
  return { filePath: relativePath, absolutePath, fileName, bytes: bytes.byteLength };
}

/** حذف بهترین‌تلاش یک فایل آپلودشده و پوشه خالی آن؛ فقط مسیرهای داخل پوشه uploads. */
export async function removeUploadedDeliverableFile(relativePath: string | null): Promise<void> {
  if (!isUploadPath(relativePath)) return;
  const root = getDeliverablesRoot();
  const absolutePath = resolveWithinRoot(root, relativePath as string);
  if (!absolutePath) return;
  try {
    await unlink(absolutePath);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | null)?.code;
    if (code !== "ENOENT") {
      console.error("[deliverables] failed to remove uploaded file", error);
    }
    return;
  }
  const uploadsRoot = path.resolve(root, DELIVERABLE_UPLOAD_SUBDIR);
  let dir = path.dirname(absolutePath);
  // فقط پوشه‌های خالی زیر uploads (پوشه token و در صورت خالی‌بودن پوشه deliverable) حذف می‌شوند.
  while (dir.startsWith(uploadsRoot + path.sep)) {
    try {
      await rmdir(dir);
    } catch {
      return;
    }
    dir = path.dirname(dir);
  }
}
