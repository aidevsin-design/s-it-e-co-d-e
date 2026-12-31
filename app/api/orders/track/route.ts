import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readJsonBody,
} from "@/lib/http/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { trackOrderByNumberAndContact } from "@/lib/repositories/orders";
import { firstZodMessage } from "@/lib/validation/auth";
import { orderTrackSchema } from "@/lib/validation/order";

export const dynamic = "force-dynamic";

const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_BODY_BYTES = 4_000;

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const ip = getClientIp(request) ?? "local";
    const rate = checkRateLimit(`order-track:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
    if (!rate.allowed) {
      const response = apiError(429, "تعداد تلاش‌های پیگیری زیاد بود؛ کمی بعد دوباره تلاش کنید.");
      response.headers.set("Retry-After", String(rate.retryAfterSeconds));
      return response;
    }

    const raw = await readJsonBody(request, { maxBytes: MAX_BODY_BYTES });
    const parsed = orderTrackSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, firstZodMessage(parsed.error));
    }

    const order = await trackOrderByNumberAndContact(parsed.data.orderNumber, parsed.data.contact);
    if (!order) {
      return apiError(404, "سفارشی با این شماره و مشخصات تماس پیدا نشد.");
    }

    // پاسخ عمداً حداقلی است تا بدون ورود، اطلاعات تماس یا شناسه داخلی افشا نشود.
    return jsonResponse({
      ok: true,
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        currency: order.currency,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        subtotal: order.subtotal,
        discountTotal: order.discountTotal,
        total: order.total,
        items: order.items.map((item) => ({
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
          delivery: item.delivery,
        })),
      },
    });
  } catch (error) {
    return handleRouteError(error, "orders.track");
  }
}
