import { requireAdmin } from "@/lib/auth/guard";
import { handleRouteError, jsonResponse } from "@/lib/http/api";
import {
  countSellerApplicationsByStatus,
  listApplicationsForAdmin,
  SELLER_APPLICATION_STATUSES,
  type SellerApplicationStatus,
} from "@/lib/repositories/sellers";

export const dynamic = "force-dynamic";

type StatusFilter = SellerApplicationStatus | "all";

function parseStatus(value: string | null): StatusFilter {
  if (!value || value === "all") return "all";
  return (SELLER_APPLICATION_STATUSES as readonly string[]).includes(value)
    ? (value as SellerApplicationStatus)
    : "all";
}

/** صف بررسی درخواست‌های فروشندگی (فقط مدیر). */
export async function GET(request: Request) {
  try {
    const gate = await requireAdmin();
    if (gate.error) return gate.error;

    const url = new URL(request.url);
    const status = parseStatus(url.searchParams.get("status"));
    const [applications, counts] = await Promise.all([
      listApplicationsForAdmin(status),
      countSellerApplicationsByStatus(),
    ]);
    return jsonResponse({ ok: true, applications, counts, status });
  } catch (error) {
    return handleRouteError(error, "admin.seller-applications.GET");
  }
}
