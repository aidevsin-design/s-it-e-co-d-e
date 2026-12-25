import {
  clearSessionCookie,
  getCurrentSessionToken,
  isSecureRequest,
  revokeSessionByToken,
} from "@/lib/auth/users";
import { assertSameOrigin, handleRouteError, jsonResponse } from "@/lib/http/api";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const token = await getCurrentSessionToken();
    await revokeSessionByToken(token);
    const response = jsonResponse({ ok: true });
    clearSessionCookie(response, isSecureRequest(request));
    return response;
  } catch (error) {
    return handleRouteError(error, "auth.logout");
  }
}
