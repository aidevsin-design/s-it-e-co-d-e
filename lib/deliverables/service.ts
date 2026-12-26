import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { getOrderById, getOrderByIdForUser } from "@/lib/repositories/orders";
import {
  attachDeliverableContent,
  createDeliverablesForOrder,
  DeliverableWriteError,
  getDeliverableById,
  listDeliverablesForOrder,
  markDeliverableDelivered,
  revokeDeliverable,
  type AttachDeliverableInput,
} from "@/lib/repositories/deliverables";
import type { Deliverable, DeliverableView, Order } from "@/lib/types";
import { buildDownloadUrl, isDownloadExpired, verifyDownloadToken } from "./signed-url";
import {
  getDeliverablesRoot,
  MAX_DELIVERABLE_FILE_BYTES,
  removeUploadedDeliverableFile,
  resolveWithinRoot,
  storeUploadedDeliverableFile,
} from "./storage";

export class DeliverableAccessError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "DELIVERABLE_ACCESS_ERROR") {
    super(message);
    this.name = "DeliverableAccessError";
    this.status = status;
    this.code = code;
  }
}

export type OrderDeliverablesResult = {
  orderId: string;
  deliverables: DeliverableView[];
};

export type ResolvedDownload = {
  deliverable: Deliverable;
  absolutePath: string;
};

const DOWNLOADABLE_STATUSES = new Set(["available", "delivered"]);

function isViewable(deliverable: Deliverable): boolean {
  return DOWNLOADABLE_STATUSES.has(deliverable.status);
}

function toView(deliverable: Deliverable): DeliverableView {
  const viewable = isViewable(deliverable);
  // مسیر فایل هرگز به کلاینت برنمی‌گردد و محتوای موارد لغوشده/آماده‌نشده پنهان می‌ماند.
  const base: Deliverable = {
    ...deliverable,
    filePath: null,
    licenseKey: viewable ? deliverable.licenseKey : null,
    serviceNote: viewable ? deliverable.serviceNote : null,
  };
  const canDownload = viewable && deliverable.type === "file" && Boolean(deliverable.filePath);
  if (!canDownload) {
    return { ...base, downloadUrl: null, downloadExpiresAt: null };
  }
  const { url, expiresAt } = buildDownloadUrl(deliverable.id);
  return {
    ...base,
    downloadUrl: url,
    downloadExpiresAt: new Date(expiresAt * 1000).toISOString(),
  };
}

/**
 * فهرست تحویل‌های یک سفارش برای صاحب سفارش یا مدیر.
 * لینک دانلود فقط برای فایل در دسترس ساخته می‌شود؛ کلید لایسنس فقط برای موارد در دسترس نمایش داده می‌شود.
 */
export async function getOrderDeliverablesForActor(
  orderId: string,
  actor: { userId: string; admin: boolean },
): Promise<OrderDeliverablesResult | null> {
  const order: Order | null = actor.admin ? await getOrderById(orderId) : await getOrderByIdForUser(orderId, actor.userId);
  if (!order) return null;

  if (order.status === "paid") {
    try {
      // خودترمیمی: اگر پرداخت موفق شده ولی ساخت تحویل قبلاً ناموفق بوده، اینجا به‌صورت idempotent ساخته می‌شود.
      await createDeliverablesForOrder(order.id);
    } catch (error) {
      console.error("[deliverables] lazy create failed", error);
    }
  }

  const deliverables = await listDeliverablesForOrder(order.id);
  return { orderId: order.id, deliverables: deliverables.map(toView) };
}

/**
 * اعتبارسنجی لینک دانلود موقت: امضا، انقضا، وضعیت مورد و وضعیت سفارش.
 * در صورت موفقیت، مسیر مطلق فایل (درون ریشه مجاز) برمی‌گردد.
 */
export async function resolveDeliverableDownload(
  deliverableId: string,
  token: string,
  expiresAt: number,
): Promise<ResolvedDownload> {
  const deliverable = await getDeliverableById(deliverableId);
  if (!deliverable) {
    throw new DeliverableAccessError("مورد تحویل پیدا نشد.", 404, "DELIVERABLE_NOT_FOUND");
  }
  if (!verifyDownloadToken(deliverable.id, expiresAt, token)) {
    throw new DeliverableAccessError("لینک دانلود معتبر نیست.", 400, "DOWNLOAD_TOKEN_INVALID");
  }
  if (isDownloadExpired(expiresAt)) {
    throw new DeliverableAccessError("لینک دانلود منقضی شده است؛ دوباره از صفحه سفارش درخواست کنید.", 410, "DOWNLOAD_TOKEN_EXPIRED");
  }
  if (deliverable.status === "revoked") {
    throw new DeliverableAccessError("این مورد تحویل لغو شده است.", 410, "DELIVERABLE_REVOKED");
  }
  if (!DOWNLOADABLE_STATUSES.has(deliverable.status)) {
    throw new DeliverableAccessError("محتوای این مورد هنوز آماده نیست.", 409, "DELIVERABLE_NOT_AVAILABLE");
  }
  if (deliverable.type !== "file" || !deliverable.filePath) {
    throw new DeliverableAccessError("این مورد قابل دانلود نیست.", 404, "DELIVERABLE_NOT_DOWNLOADABLE");
  }

  const order = await getOrderById(deliverable.orderId);
  if (!order) {
    throw new DeliverableAccessError("سفارش مرتبط پیدا نشد.", 404, "ORDER_NOT_FOUND");
  }
  if (order.status !== "paid") {
    throw new DeliverableAccessError("به دلیل وضعیت سفارش دانلود ممکن نیست.", 403, "ORDER_NOT_PAID");
  }

  const root = getDeliverablesRoot();
  const absolutePath = resolveWithinRoot(root, deliverable.filePath);
  if (!absolutePath) {
    throw new DeliverableAccessError("مسیر فایل مجاز نیست.", 400, "DELIVERABLE_PATH_INVALID");
  }

  return { deliverable, absolutePath };
}

/** نشانه‌گذاری تحویل واقعی پس از شروع دانلود (بهترین تلاش؛ خطا مانع دانلود نمی‌شود). */
export async function markDeliverableDownloaded(deliverableId: string): Promise<void> {
  try {
    await markDeliverableDelivered(deliverableId);
  } catch (error) {
    console.error("[deliverables] failed to mark delivered", error);
  }
}

/** ساخت Response دانلود فایل با هدرهای امن (بدون کش، پیوست). */
export function buildFileDownloadResponse(absolutePath: string, downloadName: string): Response {
  const stream = Readable.toWeb(createReadStream(absolutePath)) as ReadableStream;
  const cleaned = (downloadName || "").replace(/[\r\n"\\]/g, "_").trim().slice(0, 120) || "download";
  // هدرهای HTTP فقط ASCII/ByteString می‌پذیرند؛ نام غیرلاتین با RFC 5987 (filename*) ارسال می‌شود.
  const asciiFallback = cleaned.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_").trim() || "download";
  let encoded = "download";
  try {
    encoded = encodeURIComponent(cleaned).replace(
      /['()*]/g,
      (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
    );
  } catch {
    encoded = "download";
  }
  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export type DeliverableUploadPayload = {
  originalName: string;
  bytes: Uint8Array;
  size: number;
};

/**
 * آپلود امن فایل تحویل توسط مدیر: فقط برای مورد نوع file در وضعیت pending/available.
 * فایل در DELIVERABLES_ROOT/uploads ذخیره و مسیر نسبی آن ثبت می‌شود؛ در صورت جایگزینی،
 * فایل آپلود قبلی (فقط داخل پوشه uploads) حذف می‌شود.
 */
export async function uploadDeliverableFileAsAdmin(
  deliverableId: string,
  upload: DeliverableUploadPayload,
): Promise<Deliverable | null> {
  const current = await getDeliverableById(deliverableId);
  if (!current) return null;
  if (current.type !== "file") {
    throw new DeliverableWriteError("آپلود فایل فقط برای مورد تحویل از نوع «فایل» مجاز است.", 409, "DELIVERABLE_NOT_FILE");
  }
  if (current.status === "revoked") {
    throw new DeliverableWriteError("این مورد تحویل لغو شده است و قابل ویرایش نیست.", 409, "DELIVERABLE_REVOKED");
  }
  if (current.status === "delivered") {
    throw new DeliverableWriteError("این مورد قبلاً تحویل داده شده است.", 409, "DELIVERABLE_DELIVERED");
  }
  if (upload.size <= 0 || upload.bytes.byteLength === 0) {
    throw new DeliverableWriteError("فایل ارسالی خالی است.", 400, "FILE_EMPTY");
  }
  if (upload.size > MAX_DELIVERABLE_FILE_BYTES || upload.bytes.byteLength > MAX_DELIVERABLE_FILE_BYTES) {
    throw new DeliverableWriteError("حجم فایل بیشتر از سقف ۲۵ مگابایت است.", 413, "FILE_TOO_LARGE");
  }

  const stored = await storeUploadedDeliverableFile(deliverableId, upload.originalName, upload.bytes);
  try {
    const updated = await attachDeliverableContent(deliverableId, { filePath: stored.filePath });
    if (!updated) {
      await removeUploadedDeliverableFile(stored.filePath);
      return null;
    }
    if (current.filePath && current.filePath !== stored.filePath) {
      await removeUploadedDeliverableFile(current.filePath);
    }
    return updated;
  } catch (error) {
    await removeUploadedDeliverableFile(stored.filePath);
    throw error;
  }
}

/** افزودن محتوای تحویل توسط مدیر. */
export async function attachDeliverableContentAsAdmin(
  deliverableId: string,
  input: AttachDeliverableInput,
): Promise<Deliverable | null> {
  return attachDeliverableContent(deliverableId, input);
}

/** لغو تحویل توسط مدیر. */
export async function revokeDeliverableAsAdmin(deliverableId: string): Promise<Deliverable | null> {
  return revokeDeliverable(deliverableId);
}
