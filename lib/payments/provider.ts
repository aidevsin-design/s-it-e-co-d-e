import type { Order, PaymentAvailability, PaymentEventType } from "@/lib/types";

export const DEFAULT_PAYMENT_PROVIDER = "disabled";
export const PAYMENT_DISABLED_REASON = "PAYMENT_PROVIDER_NOT_CONFIGURED";

/** وقتی درگاه فعال نیست یا adapter واقعی متصل نشده باشد، مسیرهای پرداخت این خطا را برمی‌گردانند. */
export class PaymentUnavailableError extends Error {
  status = 503;
  code = "PAYMENT_DISABLED";
  constructor(message = "درگاه پرداخت هنوز فعال نشده است.") {
    super(message);
    this.name = "PaymentUnavailableError";
  }
}

/** امضای webhook نامعتبر است یا adapter رویداد معتبری برنگرداند. */
export class PaymentWebhookVerificationError extends Error {
  status: number;
  code: string;
  constructor(
    message = "امضای درخواست webhook معتبر نیست.",
    status = 401,
    code = "PAYMENT_WEBHOOK_REJECTED",
  ) {
    super(message);
    this.name = "PaymentWebhookVerificationError";
    this.status = status;
    this.code = code;
  }
}

export type CreatePaymentIntentInput = {
  order: Order;
  returnUrl: string;
  idempotencyKey: string;
};

export type CreatePaymentIntentOutput = {
  providerReference: string;
  redirectUrl: string;
};

export type VerifiedPaymentEvent = {
  provider: string;
  eventId: string;
  type: PaymentEventType;
  providerReference: string;
  amount: number;
  currency: string;
  failureReason?: string | null;
  occurredAt?: string;
};

export type WebhookVerificationInput = {
  headers: Headers;
  rawBody: string;
  requestUrl: string;
};

/**
 * قرارداد adapter درگاه پرداخت.
 * adapter واقعی (زرین‌پال/IDPay/...) باید امضای webhook را روی بدنه خام بررسی کند
 * و فقط پس از تأیید، رویداد نرمال‌شده برگرداند.
 */
export interface PaymentProvider {
  readonly id: string;
  readonly enabled: boolean;
  readonly reason: string | null;
  createIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentOutput>;
  verifyWebhook(input: WebhookVerificationInput): Promise<VerifiedPaymentEvent>;
}

const disabledPaymentProvider: PaymentProvider = {
  id: DEFAULT_PAYMENT_PROVIDER,
  enabled: false,
  reason: PAYMENT_DISABLED_REASON,
  async createIntent() {
    throw new PaymentUnavailableError();
  },
  async verifyWebhook() {
    throw new PaymentUnavailableError();
  },
};

/**
 * فعلاً فقط provider غیرفعال ثبت شده است. وقتی adapter واقعی اضافه شد،
 * با تنظیم PAYMENT_PROVIDER آن را از همین registry فعال کنید.
 */
const PAYMENT_PROVIDERS: ReadonlyMap<string, PaymentProvider> = new Map([
  [disabledPaymentProvider.id, disabledPaymentProvider],
]);

function normalizeProviderId(value: string): string {
  return value.trim().toLowerCase();
}

/** درگاه فعال برنامه؛ تا وقتی adapter واقعی ثبت/فعال نشده باشد همیشه disabled است. */
export function getPaymentProvider(): PaymentProvider {
  const requested = normalizeProviderId(process.env.PAYMENT_PROVIDER ?? DEFAULT_PAYMENT_PROVIDER);
  return PAYMENT_PROVIDERS.get(requested) ?? disabledPaymentProvider;
}

/** جستجوی provider برای مسیر webhook: ناشناخته => null (404)، disabled => enabled=false (503). */
export function findPaymentProvider(id: string): PaymentProvider | null {
  return PAYMENT_PROVIDERS.get(normalizeProviderId(id)) ?? null;
}

export function getPaymentAvailability(provider: PaymentProvider = getPaymentProvider()): PaymentAvailability {
  return {
    enabled: provider.enabled,
    provider: provider.id,
    reason: provider.enabled ? null : provider.reason ?? PAYMENT_DISABLED_REASON,
  };
}
