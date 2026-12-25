import { requireAdmin } from "@/lib/auth/guard";
import { apiError, assertSameOrigin, getClientIp, handleRouteError, jsonResponse, readJsonBody } from "@/lib/http/api";
import { attachDeliverableContentAsAdmin, revokeDeliverableAsAdmin } from "@/lib/deliverables/service";
import { DeliverableWriteError } from "@/lib/repositories/deliverables";
import { recordAudit } from "@/lib/repositories/audit";
import { firstZodMessage } from "@/lib/validation/auth";
import { deliverablePatchSchema } from "@/lib/validation/deliverable";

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
 * مدیریت تحویل توسط مدیر: attach (افزودن محتوا) یا revoke (لغو).
 * RBAC ادمین + بررسی Origin + Zod + Audit Log.
 */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    const gate = await requireAdmin();
    if (gate.error) return gate.error;

    assertSameOrigin(request);

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه تحویل معتبر نیست.");

    const raw = await readJsonBody(request, { maxBytes: 8_000 });
    const parsed = deliverablePatchSchema.safeParse(raw);
    if (!parsed.success) return apiError(400, firstZodMessage(parsed.error));

    const { action, filePath, licenseKey, serviceNote } = parsed.data;
    const updated =
      action === "revoke"
        ? await revokeDeliverableAsAdmin(id)
        : await attachDeliverableContentAsAdmin(id, { filePath, licenseKey, serviceNote });

    if (!updated) return apiError(404, "مورد تحویل پیدا نشد.");

    await recordAudit({
      actorId: gate.user.id,
      action: action === "revoke" ? "deliverable.revoke" : "deliverable.attach",
      entityType: "deliverable",
      entityId: updated.id,
      metadata: {
        orderId: updated.orderId,
        type: updated.type,
        status: updated.status,
        title: updated.title,
        filePath: updated.filePath,
        licenseKeySet: Boolean(updated.licenseKey),
        serviceNoteSet: Boolean(updated.serviceNote),
      },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, deliverable: updated }, { status: action === "revoke" ? 200 : 200 });
  } catch (error) {
    if (error instanceof DeliverableWriteError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    return handleRouteError(error, "admin.deliverables.PATCH");
  }
}
