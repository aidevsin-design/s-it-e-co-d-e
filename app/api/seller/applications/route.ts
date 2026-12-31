import { requireUser } from "@/lib/auth/guard";
import { normalizeIranMobile } from "@/lib/auth/users";
import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readJsonBody,
} from "@/lib/http/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { recordAudit } from "@/lib/repositories/audit";
import {
  createSellerApplication,
  isApprovedSeller,
  listApplicationsForUser,
  SellerError,
} from "@/lib/repositories/sellers";
import { firstZodMessage } from "@/lib/validation/auth";
import { sellerApplicationSchema } from "@/lib/validation/seller";

export const dynamic = "force-dynamic";

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const MAX_BODY_BYTES = 8_000;

/** درخواست‌های فروشندگی کاربر واردشده. */
export async function GET() {
  try {
    const gate = await requireUser();
    if (gate.error) return gate.error;

    const [applications, seller] = await Promise.all([
      listApplicationsForUser(gate.user.id),
      isApprovedSeller(gate.user.id),
    ]);
    return jsonResponse({ ok: true, applications, seller });
  } catch (error) {
    return handleRouteError(error, "seller.applications.GET");
  }
}

/** ثبت درخواست تازه فروشندگی. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const gate = await requireUser();
    if (gate.error) return gate.error;

    const rate = checkRateLimit(`seller-apply:${gate.user.id}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);
    if (!rate.allowed) {
      const response = apiError(429, "تعداد درخواست‌های فروشندگی زیاد بود؛ کمی بعد دوباره تلاش کنید.");
      response.headers.set("Retry-After", String(rate.retryAfterSeconds));
      return response;
    }

    const raw = await readJsonBody(request, { maxBytes: MAX_BODY_BYTES });
    const parsed = sellerApplicationSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, firstZodMessage(parsed.error));
    }

    let phone: string | null = null;
    if (parsed.data.phone) {
      phone = normalizeIranMobile(parsed.data.phone);
      if (!phone) return apiError(400, "شماره تماس معتبر نیست.");
    }

    let application;
    try {
      application = await createSellerApplication(gate.user.id, {
        storeName: parsed.data.storeName,
        description: parsed.data.description,
        website: parsed.data.website ? parsed.data.website : null,
        phone,
      });
    } catch (error) {
      if (error instanceof SellerError) return apiError(error.status, error.message);
      throw error;
    }

    await recordAudit({
      actorId: gate.user.id,
      action: "seller.application_submitted",
      entityType: "seller_application",
      entityId: application.id,
      metadata: { storeName: application.storeName },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, application }, { status: 201 });
  } catch (error) {
    return handleRouteError(error, "seller.applications.POST");
  }
}
