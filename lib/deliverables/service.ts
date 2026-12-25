import { createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { getOrderById, getOrderByIdForUser } from "@/lib/repositories/orders";
import {
  attachDeliverableContent,
  createDeliverablesForOrder,
  getDeliverableById,
  listDeliverablesForOrder,
  markDeliverableDelivered,
  revokeDeliverable,
  type AttachDeliverableInput,
} from "@/lib/repositories/deliverables";
import type { Deliverable, DeliverableView, Order } from "@/lib/types";
import { buildDownloadUrl, isDownloadExpired, verifyDownloadToken } from "./signed-url";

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

function getDeliverablesRoot(): string {
  const configured = process.env.DELIVERABLES_ROOT?.trim();
  if (configured) return path.resolve(configured);
  return path.resolve(process.cwd(), "data", "deliverables");
}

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
  const absolutePath = path.resolve(root, deliverable.filePath);
  const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;
  if (absolutePath !== root && !absolutePath.startsWith(rootWithSep)) {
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
  const safeName = downloadName.replace(/[\r\n"\\]/g, "_").slice(0, 120) || "download";
  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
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
