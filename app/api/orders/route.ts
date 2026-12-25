import { requireUser } from "@/lib/auth/guard";
import { apiError, assertSameOrigin, getClientIp, handleRouteError, jsonResponse, readJsonBody } from "@/lib/http/api";
import { recordAudit } from "@/lib/repositories/audit";
import { createOrderForUser, listOrdersForUser, OrderWriteError } from "@/lib/repositories/orders";
import { firstZodMessage } from "@/lib/validation/auth";
import { orderCreateSchema } from "@/lib/validation/order";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user, error } = await requireUser();
    if (error) return error;
    const orders = await listOrdersForUser(user.id, { limit: 50 });
    return jsonResponse({ ok: true, orders });
  } catch (error) {
    return handleRouteError(error, "orders.list");
  }
}

export async function POST(request: Request) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;

    assertSameOrigin(request);
    const raw = await readJsonBody(request, { maxBytes: 32_000 });
    const parsed = orderCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, firstZodMessage(parsed.error));
    }

    const { order, created } = await createOrderForUser(user.id, parsed.data);
    if (created) {
      await recordAudit({
        actorId: user.id,
        action: "order.create",
        entityType: "order",
        entityId: order.id,
        metadata: { orderNumber: order.orderNumber, total: order.total, items: order.items.length, status: order.status },
        ip: getClientIp(request),
      });
    }

    return jsonResponse({ ok: true, order, replayed: !created }, { status: created ? 201 : 200 });
  } catch (error) {
    if (error instanceof OrderWriteError) {
      return apiError(error.status, error.message);
    }
    return handleRouteError(error, "orders.create");
  }
}
