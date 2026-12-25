import { getCurrentUser, isAdmin } from "@/lib/auth/users";
import { readHeaderConfig, writeHeaderConfig } from "@/lib/header-store";
import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readJsonBody,
} from "@/lib/http/api";
import { recordAudit } from "@/lib/repositories/audit";
import type { ApiError, HeaderConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_CONFIG_BYTES = 600_000;

export async function GET() {
  try {
    const config = await readHeaderConfig();
    return jsonResponse(config);
  } catch (error) {
    console.error("[header-config] GET failed", error);
    const body: ApiError = { ok: false, error: "خواندن تنظیمات هدر ناموفق بود." };
    return jsonResponse(body, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);

    // کنترل دسترسی سمت سرور: فقط مدیر واردشده می‌تواند تنظیمات را تغییر دهد.
    const user = await getCurrentUser();
    if (!user) {
      return apiError(401, "برای تغییر تنظیمات هدر باید وارد حساب مدیر شوید.");
    }
    if (!isAdmin(user)) {
      return apiError(403, "شما اجازه دسترسی به این بخش را ندارید.");
    }

    const raw = await readJsonBody(request, {
      maxBytes: MAX_CONFIG_BYTES,
      errorMessage: "حجم تنظیمات بیش از حد مجاز است.",
    });
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      return apiError(400, "ساختار تنظیمات هدر معتبر نیست.");
    }

    const current = await readHeaderConfig();
    const incomingMeta = (raw as { meta?: { updatedAt?: unknown } }).meta;
    const clientUpdatedAt = typeof incomingMeta?.updatedAt === "string" ? incomingMeta.updatedAt : null;
    if (current.meta.updatedAt && clientUpdatedAt !== current.meta.updatedAt) {
      return apiError(409, "تنظیمات هدر توسط مدیر دیگری تغییر کرده است. صفحه را تازه‌سازی کنید و دوباره تلاش کنید.");
    }

    const saved: HeaderConfig = await writeHeaderConfig(raw);

    await recordAudit({
      actorId: user.id,
      action: "header_config.update",
      entityType: "header_config",
      entityId: "default",
      metadata: {
        name: saved.meta.name,
        updatedAt: saved.meta.updatedAt,
        menuItems: saved.nav.items.length,
        bytes: JSON.stringify(raw).length,
      },
      ip: getClientIp(request),
    });

    return jsonResponse(saved);
  } catch (error) {
    return handleRouteError(error, "header-config.PUT");
  }
}
