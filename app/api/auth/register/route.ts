import { hashPassword } from "@/lib/auth/password";
import {
  createSession,
  createUser,
  DuplicateUserError,
  emailOrPhoneExists,
  isSecureRequest,
  mapUserRow,
  normalizeEmail,
  normalizeIranMobile,
  setSessionCookie,
} from "@/lib/auth/users";
import { apiError, assertSameOrigin, getClientIp, handleRouteError, jsonResponse, readJsonBody } from "@/lib/http/api";
import { countRecentAuditActionsByIp, recordAudit } from "@/lib/repositories/audit";
import { firstZodMessage, signupSchema } from "@/lib/validation/auth";

export const dynamic = "force-dynamic";

const REGISTER_RATE_LIMIT_WINDOW_MINUTES = 60;
const REGISTER_RATE_LIMIT_MAX = 10;

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const raw = await readJsonBody(request, { maxBytes: 16_000 });
    const parsed = signupSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, firstZodMessage(parsed.error));
    }

    const email = normalizeEmail(parsed.data.email);
    const phone = normalizeIranMobile(parsed.data.mobile);
    if (!phone) {
      return apiError(400, "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.");
    }

    const ip = getClientIp(request);
    if (ip) {
      const recentRegisters = await countRecentAuditActionsByIp(
        ["auth.register"],
        ip,
        REGISTER_RATE_LIMIT_WINDOW_MINUTES,
      );
      if (recentRegisters >= REGISTER_RATE_LIMIT_MAX) {
        await recordAudit({
          action: "auth.register_blocked",
          entityType: "user",
          metadata: { reason: "rate_limit", ipWindowMinutes: REGISTER_RATE_LIMIT_WINDOW_MINUTES },
          ip,
        });
        return apiError(429, "تعداد تلاش‌های ثبت‌نام از این شبکه زیاد بوده است. کمی بعد دوباره تلاش کنید.");
      }
    }

    const exists = await emailOrPhoneExists(email, phone);
    if (exists.email) {
      return apiError(409, "این ایمیل قبلاً ثبت شده است. وارد شوید یا ایمیل دیگری وارد کنید.", { field: "email" });
    }
    if (exists.phone) {
      return apiError(409, "این شماره موبایل قبلاً ثبت شده است. وارد شوید یا شماره دیگری وارد کنید.", {
        field: "mobile",
      });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    let userRow;
    try {
      userRow = await createUser({
        name: parsed.data.name,
        email,
        phone,
        passwordHash,
        roles: ["buyer"],
        level: "basic",
      });
    } catch (error) {
      if (error instanceof DuplicateUserError) {
        return apiError(409, error.message, { field: error.field });
      }
      throw error;
    }

    const session = await createSession(userRow.id, {
      remember: true,
      ip,
      userAgent: request.headers.get("user-agent"),
    });
    const user = mapUserRow(userRow);
    const response = jsonResponse({ ok: true, user, created: true }, { status: 201 });
    setSessionCookie(response, session.token, session.maxAgeSeconds, isSecureRequest(request));

    await recordAudit({
      actorId: user.id,
      action: "auth.register",
      entityType: "user",
      entityId: user.id,
      metadata: { email: user.email },
      ip,
    });

    return response;
  } catch (error) {
    return handleRouteError(error, "auth.register");
  }
}
