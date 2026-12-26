import { randomUUID } from "node:crypto";
import { getDb, isUniqueViolation, type DbClient } from "@/lib/db";
import type { VerifiedPaymentEvent } from "@/lib/payments/provider";
import type { OrderStatus, PaymentIntent, PaymentIntentStatus } from "@/lib/types";

export class PaymentWriteError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "PAYMENT_WRITE_ERROR") {
    super(message);
    this.name = "PaymentWriteError";
    this.status = status;
    this.code = code;
  }
}

/** خلاصه سفارش مرتبط با تراکنش برای پاسخ سرویس و Audit Log. */
export type PaymentOrderSnapshot = {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  total: number;
  currency: string;
};

export type CreatePaymentIntentRecordInput = {
  orderId: string;
  provider: string;
  providerReference: string;
  amount: number;
  currency: string;
  redirectUrl: string;
};

export type CreatePaymentIntentRecordResult = {
  intent: PaymentIntent;
  /** true یعنی تراکنش در انتظارِ موجود برگردانده شد و ردیف جدیدی ساخته نشد. */
  reused: boolean;
};

export type ApplyPaymentEventResult = {
  processed: boolean;
  duplicate: boolean;
  reason: "duplicate_event" | "already_finalized" | null;
  intent: PaymentIntent | null;
  order: PaymentOrderSnapshot | null;
};

const INTENT_COLUMNS =
  "id, order_id, provider, provider_reference, status, amount, currency, redirect_url, failure_reason, created_at, updated_at, paid_at";

type PaymentIntentRow = {
  id: string;
  order_id: string;
  provider: string;
  provider_reference: string | null;
  status: string;
  amount: string | number;
  currency: string;
  redirect_url: string | null;
  failure_reason: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  paid_at: string | Date | null;
};

type PaymentOrderRow = {
  id: string;
  order_number: string;
  user_id: string;
  status: string;
  total: string | number;
  currency: string;
};

function asNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function mapIntentRow(row: PaymentIntentRow): PaymentIntent {
  return {
    id: row.id,
    orderId: row.order_id,
    provider: row.provider,
    providerReference: row.provider_reference,
    status: row.status as PaymentIntentStatus,
    amount: Math.round(asNumber(row.amount, 0)),
    currency: row.currency,
    redirectUrl: row.redirect_url,
    failureReason: row.failure_reason,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    paidAt: row.paid_at ? new Date(row.paid_at).toISOString() : null,
  };
}

function mapOrderRow(row: PaymentOrderRow): PaymentOrderSnapshot {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    status: row.status as OrderStatus,
    total: Math.round(asNumber(row.total, 0)),
    currency: row.currency,
  };
}

function orderColumns(alias = ""): string {
  const prefix = alias ? `${alias}.` : "";
  return `${prefix}id, ${prefix}order_number, ${prefix}user_id, ${prefix}status, ${prefix}total, ${prefix}currency`;
}

function intentColumns(alias = ""): string {
  const prefix = alias ? `${alias}.` : "";
  return INTENT_COLUMNS.split(", ")
    .map((column) => `${prefix}${column}`)
    .join(", ");
}

async function findOrderSnapshot(client: DbClient, orderId: string, lock = false): Promise<PaymentOrderSnapshot | null> {
  const result = await client.query<PaymentOrderRow>(
    `SELECT ${orderColumns()} FROM orders WHERE id = $1 LIMIT 1${lock ? " FOR UPDATE" : ""}`,
    [orderId],
  );
  const row = result.rows[0];
  return row ? mapOrderRow(row) : null;
}

async function findIntentRowByReference(
  client: DbClient,
  provider: string,
  providerReference: string,
  lock = false,
): Promise<PaymentIntentRow | null> {
  const result = await client.query<PaymentIntentRow>(
    `SELECT ${intentColumns()}
       FROM payment_intents
      WHERE provider = $1 AND provider_reference = $2
      LIMIT 1${lock ? " FOR UPDATE" : ""}`,
    [provider, providerReference],
  );
  return result.rows[0] ?? null;
}

async function findPendingIntentRow(client: DbClient, orderId: string): Promise<PaymentIntentRow | null> {
  const result = await client.query<PaymentIntentRow>(
    `SELECT ${intentColumns()}
       FROM payment_intents
      WHERE order_id = $1 AND status = 'pending'
      ORDER BY created_at DESC, id DESC
      LIMIT 1`,
    [orderId],
  );
  return result.rows[0] ?? null;
}

export async function getLatestPaymentIntentForOrder(orderId: string): Promise<PaymentIntent | null> {
  const db = await getDb();
  const result = await db.query<PaymentIntentRow>(
    `SELECT ${intentColumns()}
       FROM payment_intents
      WHERE order_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT 1`,
    [orderId],
  );
  const row = result.rows[0];
  return row ? mapIntentRow(row) : null;
}

/** تراکنش پرداختِ موفق (paid) سفارش؛ برای سند رسید پرداخت، مستقل از تراکنش‌های ناموفق/لغوشده قبلی. */
export async function getPaidPaymentIntentForOrder(orderId: string): Promise<PaymentIntent | null> {
  const db = await getDb();
  const result = await db.query<PaymentIntentRow>(
    `SELECT ${intentColumns()}
       FROM payment_intents
      WHERE order_id = $1 AND status = 'paid'
      ORDER BY paid_at DESC NULLS LAST, created_at DESC, id DESC
      LIMIT 1`,
    [orderId],
  );
  const row = result.rows[0];
  return row ? mapIntentRow(row) : null;
}

export async function getPendingPaymentIntentForOrder(orderId: string): Promise<PaymentIntent | null> {
  const db = await getDb();
  const row = await findPendingIntentRow(db, orderId);
  return row ? mapIntentRow(row) : null;
}

/**
 * ثبت تراکنش در انتظار برای سفارش. اگر از قبل تراکنش pending برای همان سفارش وجود داشته باشد
 * همان برگردانده می‌شود؛ در هر لحظه فقط یک تراکنش pending برای هر سفارش مجاز است.
 */
export async function createPaymentIntentRecord(
  input: CreatePaymentIntentRecordInput,
): Promise<CreatePaymentIntentRecordResult> {
  const db = await getDb();

  try {
    return await db.transaction(async (tx): Promise<CreatePaymentIntentRecordResult> => {
      const order = await findOrderSnapshot(tx, input.orderId, true);
      if (!order) {
        throw new PaymentWriteError("سفارش مورد نظر پیدا نشد.", 404, "ORDER_NOT_FOUND");
      }
      if (order.status !== "pending_payment") {
        throw new PaymentWriteError("این سفارش در وضعیت قابل پرداخت نیست.", 409, "ORDER_NOT_PAYABLE");
      }
      if (order.total !== input.amount || order.currency !== input.currency) {
        throw new PaymentWriteError("مبلغ یا ارز سفارش با تراکنش پرداخت هم‌خوانی ندارد.", 409, "PAYMENT_AMOUNT_MISMATCH");
      }

      const existing = await findPendingIntentRow(tx, order.id);
      if (existing) return { intent: mapIntentRow(existing), reused: true };

      const id = `pay-${randomUUID()}`;
      const inserted = await tx.query<PaymentIntentRow>(
        `INSERT INTO payment_intents (
           id, order_id, provider, provider_reference, status, amount, currency, redirect_url
         ) VALUES ($1, $2, $3, $4, 'pending', $5, $6, $7)
         RETURNING ${intentColumns()}`,
        [id, order.id, input.provider, input.providerReference, input.amount, input.currency, input.redirectUrl],
      );
      const row = inserted.rows[0];
      if (!row) throw new Error("تراکنش پرداخت ساخته شد اما خواندن آن ناموفق بود.");
      return { intent: mapIntentRow(row), reused: false };
    });
  } catch (error) {
    // در درخواست هم‌زمان، ایندکس یکتای «یک pending برای هر سفارش» خطا می‌دهد؛ تراکنش موجود را برمی‌گردانیم.
    if (isUniqueViolation(error)) {
      const existing = await findPendingIntentRow(db, input.orderId);
      if (existing) return { intent: mapIntentRow(existing), reused: true };
    }
    throw error;
  }
}

async function duplicateEventResult(client: DbClient, event: VerifiedPaymentEvent): Promise<ApplyPaymentEventResult | null> {
  const existingEvent = await client.query<{ id: string }>(
    "SELECT id FROM payment_events WHERE provider = $1 AND event_id = $2 LIMIT 1",
    [event.provider, event.eventId],
  );
  if (existingEvent.rows.length === 0) return null;

  const intentRow = await findIntentRowByReference(client, event.provider, event.providerReference);
  const intent = intentRow ? mapIntentRow(intentRow) : null;
  const order = intent ? await findOrderSnapshot(client, intent.orderId) : null;
  return { processed: false, duplicate: true, reason: "duplicate_event", intent, order };
}

/**
 * اعمال idempotent رویداد تأییدشده درگاه روی تراکنش و سفارش.
 * - paid: فقط از pending و فقط وقتی سفارش pending_payment است؛ سفارش را paid می‌کند.
 * - failed/cancelled: تراکنش را نهایی می‌کند و سفارش در انتظار پرداخت می‌ماند تا تلاش تازه ممکن باشد.
 * - تکرار همان eventId یا رویداد دیگر روی تراکنش نهایی‌شده، وضعیت را تغییر نمی‌دهد.
 */
export async function applyPaymentEvent(event: VerifiedPaymentEvent): Promise<ApplyPaymentEventResult> {
  const db = await getDb();

  try {
    return await db.transaction(async (tx): Promise<ApplyPaymentEventResult> => {
      const duplicate = await duplicateEventResult(tx, event);
      if (duplicate) return duplicate;

      const initialIntent = await findIntentRowByReference(tx, event.provider, event.providerReference);
      if (!initialIntent) {
        throw new PaymentWriteError("تراکنش پرداخت مورد نظر پیدا نشد.", 404, "PAYMENT_INTENT_NOT_FOUND");
      }

      // ترتیب قفل‌ها مثل cancelOrderAsAdmin است: ابتدا سفارش، سپس تراکنش پرداخت.
      const order = await findOrderSnapshot(tx, initialIntent.order_id, true);
      if (!order) {
        throw new PaymentWriteError("سفارش مورد نظر پیدا نشد.", 404, "ORDER_NOT_FOUND");
      }

      const intentRow = await findIntentRowByReference(tx, event.provider, event.providerReference, true);
      if (!intentRow) {
        throw new PaymentWriteError("تراکنش پرداخت مورد نظر پیدا نشد.", 404, "PAYMENT_INTENT_NOT_FOUND");
      }
      const intent = mapIntentRow(intentRow);

      if (event.amount !== intent.amount || event.currency !== intent.currency) {
        throw new PaymentWriteError(
          "مبلغ یا ارز رویداد پرداخت با تراکنش مطابقت ندارد.",
          400,
          "PAYMENT_AMOUNT_MISMATCH",
        );
      }

      if (intent.status !== "pending") {
        return {
          processed: false,
          duplicate: false,
          reason: "already_finalized",
          intent,
          order,
        };
      }

      let updatedIntentRow: PaymentIntentRow | undefined;
      let updatedOrder = order;
      let eventFailureReason: string | null = null;

      if (event.type === "payment.paid") {
        if (order.status !== "pending_payment") {
          throw new PaymentWriteError(
            "سفارش در وضعیت قابل پرداخت نیست و نمی‌توان آن را پرداخت‌شده ثبت کرد.",
            409,
            "ORDER_NOT_PAYABLE",
          );
        }

        const updatedIntent = await tx.query<PaymentIntentRow>(
          `UPDATE payment_intents
              SET status = 'paid',
                  paid_at = NOW(),
                  failure_reason = NULL,
                  updated_at = NOW()
            WHERE id = $1 AND status = 'pending'
            RETURNING ${intentColumns()}`,
          [intent.id],
        );
        updatedIntentRow = updatedIntent.rows[0];
        if (!updatedIntentRow) throw new Error("به‌روزرسانی تراکنش پرداخت ناموفق بود.");

        const updatedOrderResult = await tx.query<PaymentOrderRow>(
          `UPDATE orders
              SET status = 'paid',
                  updated_at = NOW()
            WHERE id = $1 AND status = 'pending_payment'
            RETURNING ${orderColumns()}`,
          [order.id],
        );
        const updatedOrderRow = updatedOrderResult.rows[0];
        if (!updatedOrderRow) {
          throw new PaymentWriteError("سفارش در وضعیت قابل پرداخت نیست.", 409, "ORDER_NOT_PAYABLE");
        }
        updatedOrder = mapOrderRow(updatedOrderRow);
      } else {
        const nextStatus: PaymentIntentStatus = event.type === "payment.failed" ? "failed" : "cancelled";
        eventFailureReason =
          nextStatus === "failed" ? (event.failureReason?.trim().slice(0, 500) || "پرداخت ناموفق") : null;

        const updatedIntent = await tx.query<PaymentIntentRow>(
          `UPDATE payment_intents
              SET status = $2,
                  failure_reason = $3,
                  updated_at = NOW()
            WHERE id = $1 AND status = 'pending'
            RETURNING ${intentColumns()}`,
          [intent.id, nextStatus, eventFailureReason],
        );
        updatedIntentRow = updatedIntent.rows[0];
        if (!updatedIntentRow) throw new Error("به‌روزرسانی تراکنش پرداخت ناموفق بود.");
      }

      const metadata = {
        amount: event.amount,
        currency: event.currency,
        providerReference: event.providerReference,
        failureReason: eventFailureReason,
      };
      await tx.query(
        `INSERT INTO payment_events (id, provider, event_id, intent_id, order_id, type, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          `pe-${randomUUID()}`,
          event.provider,
          event.eventId,
          intent.id,
          order.id,
          event.type,
          JSON.stringify(metadata),
        ],
      );

      return {
        processed: true,
        duplicate: false,
        reason: null,
        intent: mapIntentRow(updatedIntentRow),
        order: updatedOrder,
      };
    });
  } catch (error) {
    // در تحویل هم‌زمان دو درخواست با یک eventId، درج در payment_events یکتایی را نقض می‌کند.
    if (isUniqueViolation(error)) {
      const duplicate = await duplicateEventResult(db, event);
      if (duplicate) return duplicate;
    }
    throw error;
  }
}
