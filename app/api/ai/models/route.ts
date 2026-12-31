import { handleRouteError, jsonResponse } from "@/lib/http/api";
import { getModelCatalog } from "@/lib/models/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await getModelCatalog();
    return jsonResponse({ ok: true, ...catalog });
  } catch (error) {
    return handleRouteError(error, "ai.models");
  }
}
