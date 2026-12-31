import { handleRouteError, jsonResponse } from "@/lib/http/api";
import { listApprovedSellers } from "@/lib/repositories/sellers";

export const dynamic = "force-dynamic";

/** فهرست عمومی فروشندگان تأییدشده کُدرا. */
export async function GET() {
  try {
    const sellers = await listApprovedSellers();
    return jsonResponse({ ok: true, sellers });
  } catch (error) {
    return handleRouteError(error, "sellers.GET");
  }
}
