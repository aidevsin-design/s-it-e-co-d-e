import { access } from "node:fs/promises";
import { apiError, getClientIp, handleRouteError } from "@/lib/http/api";
import {
  buildFileDownloadResponse,
  DeliverableAccessError,
  markDeliverableDownloaded,
  resolveDeliverableDownload,
} from "@/lib/deliverables/service";
import { recordAudit } from "@/lib/repositories/audit";

export const dynamic = "force-dynamic";

const MAX_ID_LENGTH = 120;

type RouteContext = { params: Promise<{ id: string }> };

async function resolveId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  try {
    const decoded = decodeURIComponent(id);
    return decoded.length > 0 && decoded.length <= MAX_ID_LENGTH ? decoded : null;
  } catch {
    return null;
  }
}

function parseExpires(raw: string | null): number | null {
  if (!raw) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/**
 * دانلود فایل با لینک موقت امضاشده (بدون نیاز به نشست کاربر؛ امضا و انقضا مجوز هستند).
 * امضا نامعتبر 400، انقضا/لغو 410، محتوای آماده‌نشده 409، سفارش غیرپرداخت‌شده 403 و فایل غایب 404.
 */
export async function GET(request: Request, context: RouteContext) {
  try {
    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه تحویل معتبر نیست.");

    const url = new URL(request.url);
    const token = url.searchParams.get("token") ?? "";
    const expiresAt = parseExpires(url.searchParams.get("expires"));
    if (!token || expiresAt === null) {
      return apiError(400, "لینک دانلود معتبر نیست.", { code: "DOWNLOAD_TOKEN_INVALID" });
    }

    const resolved = await resolveDeliverableDownload(id, token, expiresAt);

    try {
      await access(resolved.absolutePath);
    } catch {
      return apiError(404, "فایل درخواستی در دسترس نیست.", { code: "DELIVERABLE_FILE_MISSING" });
    }

    await markDeliverableDownloaded(resolved.deliverable.id);
    await recordAudit({
      actorId: null,
      action: "deliverable.download",
      entityType: "deliverable",
      entityId: resolved.deliverable.id,
      metadata: {
        orderId: resolved.deliverable.orderId,
        type: resolved.deliverable.type,
        title: resolved.deliverable.title,
        filePath: resolved.deliverable.filePath,
      },
      ip: getClientIp(request),
    });

    const downloadName = resolved.deliverable.filePath?.split(/[\\/]/).pop() || `${resolved.deliverable.id}.bin`;
    return buildFileDownloadResponse(resolved.absolutePath, downloadName);
  } catch (error) {
    if (error instanceof DeliverableAccessError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    return handleRouteError(error, "deliverables.download");
  }
}
