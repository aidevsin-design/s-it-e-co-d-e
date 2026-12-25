import {
  createSession,
  findUserRowByIdentifier,
  isSecureRequest,
  mapUserRow,
  normalizeEmail,
  normalizeIranMobile,
  setSessionCookie,
} from "@/lib/auth/users";
import { dummyPasswordCheck, verifyPassword } from "@/lib/auth/password";
import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readJsonBody,
} from "@/lib/http/api";
import { countFailedLogins, recordAudit } from "@/lib/repositories/audit";
import { firstZodMessage, loginSchema } from "@/lib/validation/auth";

export const dynamic = "force-dynamic";

function auditIdentifier(identifier: string): string {
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) return normalizeEmail(trimmed);
  return normalizeIranMobile(trimmed) ?? trimmed;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const raw = await readJsonBody(request, { maxBytes: 8_000 });
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, firstZodMessage(parsed.error));
    }

    const { identifier, password, remember } = parsed.data;
    const userRow = await findUserRowByIdentifier(identifier);
    const identifierForAudit = userRow ? normalizeEmail(userRow.email) : auditIdentifier(identifier);
    const ip = getClientIp(request);

    const failedCount = await countFailedLogins(identifierForAudit);
    if (failedCount >= 10) {
      return apiError(429, "تلاش‌های ناموفق زیاد بوده است. چند دقیقه دیگر دوباره تلاش کنید.");
    }

    if (!userRow) {
      await dummyPasswordCheck(password);
      await recordAudit({
        action: "auth.login_failed",
        entityType: "user",
        metadata: { identifier: identifierForAudit, reason: "unknown_user" },
        ip,
      });
      return apiError(401, "ایمیل/شماره موبایل یا رمز عبور نادرست است.");
    }

    const valid = await verifyPassword(password, userRow.password_hash);
    if (!valid) {
      await recordAudit({
        actorId: userRow.id,
        action: "auth.login_failed",
        entityType: "user",
        entityId: userRow.id,
        metadata: { identifier: identifierForAudit, reason: "bad_password" },
        ip,
      });
      return apiError(401, "ایمیل/شماره موبایل یا رمز عبور نادرست است.");
    }

    const session = await createSession(userRow.id, {
      remember,
      ip,
      userAgent: request.headers.get("user-agent"),
    });
    const user = mapUserRow(userRow);
    const response = jsonResponse({ ok: true, user });
    setSessionCookie(response, session.token, session.maxAgeSeconds, isSecureRequest(request));

    await recordAudit({
      actorId: user.id,
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      metadata: { remember },
      ip,
    });

    return response;
  } catch (error) {
    return handleRouteError(error, "auth.login");
  }
}
