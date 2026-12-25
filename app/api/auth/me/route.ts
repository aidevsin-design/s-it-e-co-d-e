import { getCurrentUser } from "@/lib/auth/users";
import { handleRouteError, jsonResponse } from "@/lib/http/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return jsonResponse({ ok: true, user });
  } catch (error) {
    return handleRouteError(error, "auth.me");
  }
}
