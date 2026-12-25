import { requireUser } from "@/lib/auth/guard";
import { isAdmin } from "@/lib/auth/users";
import { apiError, handleRouteError, jsonResponse } from "@/lib/http/api";
import { getOrderById, getOrderByIdForUser } from "@/lib/repositories/orders";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;

    const { id } = await context.params;
    const order = isAdmin(user) ? await getOrderById(id) : await getOrderByIdForUser(id, user.id);
    if (!order) return apiError(404, "سفارش مورد نظر پیدا نشد.");
    return jsonResponse({ ok: true, order });
  } catch (error) {
    return handleRouteError(error, "orders.get");
  }
}
