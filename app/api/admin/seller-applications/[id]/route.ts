import { requireAdmin } from "@/lib/auth/guard";
import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readJsonBody,
} from "@/lib/http/api";
import { recordAudit } from "@/lib/repositories/audit";
import { reviewSellerApplication, SellerError } from "@/lib/repositories/sellers";
import { firstZodMessage } from "@/lib/validation/auth";
import { sellerReviewSchema } from "@/lib/validation/seller";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4_000;

type RouteContext = { params: Promise<{ id: string }> };

async function resolveId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  try {
    const decoded = decodeURIComponent(id);
    return decoded.length > 0 && decoded.length <= 120 ? decoded : null;
  } catch {
    return null;
  }
}

/** تأیید یا رد درخواست فروشندگی توسط مدیر. */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);

    const gate = await requireAdmin();
    if (gate.error) return gate.error;

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه درخواست معتبر نیست.");

    const raw = await readJsonBody(request, { maxBytes: MAX_BODY_BYTES });
    const parsed = sellerReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, firstZodMessage(parsed.error));
    }

    let result;
    try {
      result = await reviewSellerApplication(
        id,
        parsed.data.action,
        parsed.data.note || null,
        gate.user.id,
      );
    } catch (error) {
      if (error instanceof SellerError) return apiError(error.status, error.message);
      throw error;
    }

    await recordAudit({
      actorId: gate.user.id,
      action: result.approvedNow ? "seller.application_approved" : "seller.application_rejected",
      entityType: "seller_application",
      entityId: result.application.id,
      metadata: {
        userId: result.application.userId,
        storeName: result.application.storeName,
        action: parsed.data.action,
        hasNote: Boolean(parsed.data.note),
      },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, application: result.application });
  } catch (error) {
    return handleRouteError(error, "admin.seller-applications.PATCH[id]");
  }
}
