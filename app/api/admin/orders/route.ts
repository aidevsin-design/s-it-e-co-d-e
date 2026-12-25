import { requireAdmin } from "@/lib/auth/guard";
import { apiError, handleRouteError, jsonResponse } from "@/lib/http/api";
import { listOrdersForAdmin } from "@/lib/repositories/orders";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const ORDER_STATUSES: OrderStatus[] = ["pending_payment", "paid", "cancelled", "failed", "refunded"];

export async function GET(request: Request) {
  try {
    const gate = await requireAdmin();
    if (gate.error) return gate.error;

    const url = new URL(request.url);
    const rawStatus = url.searchParams.get("status");
    let status: OrderStatus | "all" = "all";
    if (rawStatus && rawStatus !== "all") {
      if (!(ORDER_STATUSES as string[]).includes(rawStatus)) {
        return apiError(400, "وضعیت سفارش معتبر نیست.");
      }
      status = rawStatus as OrderStatus;
    }

    const rawLimit = Number(url.searchParams.get("limit") ?? "100");
    const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(1, Math.trunc(rawLimit))) : 100;

    const orders = await listOrdersForAdmin({ status, limit });
    return jsonResponse({ ok: true, orders });
  } catch (error) {
    return handleRouteError(error, "admin.orders.GET");
  }
}
