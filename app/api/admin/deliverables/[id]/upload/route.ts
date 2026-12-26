import { requireAdmin } from "@/lib/auth/guard";
import { MAX_DELIVERABLE_FILE_BYTES, MAX_DELIVERABLE_UPLOAD_REQUEST_BYTES, sanitizeUploadFileName } from "@/lib/deliverables/storage";
import { uploadDeliverableFileAsAdmin } from "@/lib/deliverables/service";
import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readMultipartFormData,
} from "@/lib/http/api";
import { recordAudit } from "@/lib/repositories/audit";
import { DeliverableWriteError } from "@/lib/repositories/deliverables";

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

/**
 * آپلود فایل تحویل توسط مدیر (multipart/form-data با فیلد file).
 * RBAC ادمین + بررسی Origin + سقف واقعی بایت‌ها + ذخیره در DELIVERABLES_ROOT/uploads + Audit Log.
 * فایل فقط برای مورد تحویل نوع «فایل» در وضعیت pending/available پذیرفته می‌شود.
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const gate = await requireAdmin();
    if (gate.error) return gate.error;

    assertSameOrigin(request);

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه تحویل معتبر نیست.");

    const form = await readMultipartFormData(request, {
      maxBytes: MAX_DELIVERABLE_UPLOAD_REQUEST_BYTES,
      errorMessage: "حجم فایل بیشتر از سقف ۲۵ مگابایت است.",
    });
    const entry = form.get("file");
    if (!entry || typeof entry === "string") {
      return apiError(400, "فایل ارسالی پیدا نشد.", { code: "FILE_REQUIRED" });
    }
    if (entry.size <= 0) {
      return apiError(400, "فایل ارسالی خالی است.", { code: "FILE_EMPTY" });
    }
    if (entry.size > MAX_DELIVERABLE_FILE_BYTES) {
      return apiError(413, "حجم فایل بیشتر از سقف ۲۵ مگابایت است.", { code: "FILE_TOO_LARGE" });
    }

    const bytes = new Uint8Array(await entry.arrayBuffer());
    const updated = await uploadDeliverableFileAsAdmin(id, {
      originalName: entry.name || "file.bin",
      bytes,
      size: entry.size,
    });
    if (!updated) return apiError(404, "مورد تحویل پیدا نشد.");

    await recordAudit({
      actorId: gate.user.id,
      action: "deliverable.upload",
      entityType: "deliverable",
      entityId: updated.id,
      metadata: {
        orderId: updated.orderId,
        type: updated.type,
        status: updated.status,
        title: updated.title,
        bytes: entry.size,
        fileName: sanitizeUploadFileName(entry.name || "file.bin"),
      },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, deliverable: updated });
  } catch (error) {
    if (error instanceof DeliverableWriteError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    return handleRouteError(error, "admin.deliverables.upload");
  }
}
