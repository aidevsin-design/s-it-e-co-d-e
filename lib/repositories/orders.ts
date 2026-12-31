import { randomUUID } from "node:crypto";
import { getDb, isUniqueViolation, type DbClient } from "@/lib/db";
import type { AdminOrder, Order, OrderCustomer, OrderItem, OrderStatus } from "@/lib/types";
import type { OrderCreateInput } from "@/lib/validation/order";

export class OrderWriteError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "OrderWriteError";
    this.status = status;
  }
}

export type CreateOrderResult = {
  order: Order;
  /** false یعنی این درخواست تکرار همان idempotencyKey قبلی بود و سفارش جدیدی ساخته نشد. */
  created: boolean;
};

const ORDER_COLUMNS = "id, user_id, order_number, status, currency, subtotal, discount_total, total, notes, created_at, updated_at";

type OrderRow = {
  id: string;
  user_id: string;
  order_number: string;
  status: string;
  currency: string;
  subtotal: string | number;
  discount_total: string | number;
  total: string | number;
  notes: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

type AdminOrderRow = OrderRow & {
  customer_email: string;
  customer_phone: string | null;
  customer_name_fa: string;
  customer_name_en: string;
};

type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_fa: string;
  product_name_en: string;
  unit_price: string | number;
  quantity: string | number;
  line_total: string | number;
  delivery: unknown;
};

type ProductForOrderRow = {
  id: string;
  name_fa: string;
  name_en: string;
  price: string | number;
  delivery: unknown;
  status: string;
};

function asNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function mapDelivery(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string" && item.length > 0);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      return trimmed
        .slice(1, -1)
        .split(",")
        .map((part) => part.replace(/^"|"$/g, "").trim())
        .filter(Boolean);
    }
  }
  return ["file"];
}

export function formatOrderNumber(sequence: string | number): string {
  const value = Number(sequence);
  if (!Number.isFinite(value) || value < 1) throw new Error("شماره ترتیبی سفارش معتبر نیست.");
  return `KD-${String(Math.trunc(value)).padStart(6, "0")}`;
}

/** ورودی کاربر («1001»، «kd-001001»، «KD 001001») را به شکل استاندارد KD-001001 تبدیل می‌کند. */
export function normalizeOrderNumber(input: string): string | null {
  const trimmed = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!trimmed) return null;
  let digits: string;
  const plain = /^(\d{1,9})$/.exec(trimmed);
  if (plain) digits = plain[1];
  else {
    const prefixed = /^KD-?(\d{1,9})$/.exec(trimmed);
    if (!prefixed) return null;
    digits = prefixed[1];
  }
  const value = Number(digits);
  if (!Number.isFinite(value) || value < 1) return null;
  return formatOrderNumber(value);
}

/**
 * پیگیری امن سفارش بدون ورود: شماره سفارش باید دقیقاً با ایمیل یا موبایل ثبت‌شدهٔ
 * همان سفارش جفت شود. در صورت عدم تطابق null برمی‌گرداند تا پیام یکسان بدهیم.
 */
export async function trackOrderByNumberAndContact(
  orderNumberInput: string,
  contactInput: string,
): Promise<Order | null> {
  const orderNumber = normalizeOrderNumber(orderNumberInput);
  const contact = contactInput.trim();
  if (!orderNumber || !contact) return null;

  const db = await getDb();
  const result = await db.query<OrderRow & { customer_email: string; customer_phone: string | null }>(
    `SELECT ${ORDER_COLUMNS.split(", ")
      .map((column) => `o.${column.trim()}`)
      .join(", ")},
            u.email AS customer_email, u.phone AS customer_phone
       FROM orders o
       JOIN users u ON u.id = o.user_id
      WHERE o.order_number = $1
      LIMIT 1`,
    [orderNumber],
  );
  const row = result.rows[0];
  if (!row) return null;

  const isEmail = contact.includes("@");
  let matches = false;
  if (isEmail) {
    matches = contact.toLowerCase() === (row.customer_email ?? "").trim().toLowerCase();
  } else {
    const normalizedContactPhone = normalizeContactMobile(contact);
    const normalizedRowPhone = normalizeContactMobile(row.customer_phone ?? "");
    if (normalizedContactPhone && normalizedRowPhone) {
      matches = normalizedContactPhone === normalizedRowPhone;
    } else {
      const contactDigits = contact.replace(/\D/g, "");
      const rowDigits = (row.customer_phone ?? "").replace(/\D/g, "");
      matches = contactDigits.length >= 10 && contactDigits === rowDigits;
    }
  }
  if (!matches) return null;

  const orders = await attachItems([row], db);
  return orders[0] ?? null;
}

function normalizeContactMobile(input: string): string | null {
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+98")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length === 12) digits = "0" + digits.slice(2);
  digits = digits.replace(/\D/g, "");
  return /^09\d{9}$/.test(digits) ? digits : null;
}

function mapOrderRow(row: OrderRow, items: OrderItem[]): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    status: row.status as OrderStatus,
    currency: row.currency,
    subtotal: Math.round(asNumber(row.subtotal, 0)),
    discountTotal: Math.round(asNumber(row.discount_total, 0)),
    total: Math.round(asNumber(row.total, 0)),
    notes: row.notes,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    items,
  };
}

function mapOrderItemRow(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    productName: { fa: row.product_name_fa, en: row.product_name_en || row.product_name_fa },
    unitPrice: Math.round(asNumber(row.unit_price, 0)),
    quantity: Math.max(1, Math.round(asNumber(row.quantity, 1))),
    lineTotal: Math.round(asNumber(row.line_total, 0)),
    delivery: mapDelivery(row.delivery),
  };
}

async function fetchItemsByOrderId(client: DbClient, orderIds: string[]): Promise<Map<string, OrderItem[]>> {
  const itemsByOrder = new Map<string, OrderItem[]>();
  if (orderIds.length === 0) return itemsByOrder;

  const placeholders = orderIds.map((_, index) => `$${index + 1}`).join(", ");
  const itemsResult = await client.query<OrderItemRow>(
    `SELECT id, order_id, product_id, product_name_fa, product_name_en, unit_price, quantity, line_total, delivery
       FROM order_items
      WHERE order_id IN (${placeholders})
      ORDER BY created_at ASC, id ASC`,
    orderIds,
  );
  for (const row of itemsResult.rows) {
    const item = mapOrderItemRow(row);
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }
  return itemsByOrder;
}

async function attachItems(orders: OrderRow[], client?: DbClient): Promise<Order[]> {
  if (orders.length === 0) return [];
  const db = client ?? (await getDb());
  const itemsByOrder = await fetchItemsByOrderId(db, orders.map((order) => order.id));
  return orders.map((row) => mapOrderRow(row, itemsByOrder.get(row.id) ?? []));
}

async function findOrderByIdempotencyKey(
  client: DbClient,
  userId: string,
  idempotencyKey: string,
): Promise<Order | null> {
  const result = await client.query<OrderRow>(
    `SELECT ${ORDER_COLUMNS}
       FROM orders
      WHERE user_id = $1 AND idempotency_key = $2
      LIMIT 1`,
    [userId, idempotencyKey],
  );
  const row = result.rows[0];
  if (!row) return null;
  const itemsByOrder = await fetchItemsByOrderId(client, [row.id]);
  return mapOrderRow(row, itemsByOrder.get(row.id) ?? []);
}

export async function createOrderForUser(userId: string, input: OrderCreateInput): Promise<CreateOrderResult> {
  const db = await getDb();
  const idempotencyKey = input.idempotencyKey?.trim() || null;

  // اگر همین درخواست قبلاً با موفقیت ثبت شده، همان سفارش را برگردان (بدون ساخت ردیف تکراری).
  if (idempotencyKey) {
    const existing = await findOrderByIdempotencyKey(db, userId, idempotencyKey);
    if (existing) return { order: existing, created: false };
  }

  // آیتم‌های تکراری را ادغام می‌کنیم تا محدودیت تعداد/قیمت دور زده نشود.
  const merged = new Map<string, number>();
  for (const item of input.items) {
    const prev = merged.get(item.productId) ?? 0;
    merged.set(item.productId, prev + Math.round(item.quantity));
  }
  const mergedItems = Array.from(merged.entries()).map(([productId, quantity]) => ({ productId, quantity }));
  for (const item of mergedItems) {
    if (item.quantity < 1 || item.quantity > 20) {
      throw new OrderWriteError("تعداد هر محصول باید بین ۱ تا ۲۰ باشد.", 400);
    }
  }

  const requestedIds = mergedItems.map((item) => item.productId);
  const orderId = `ord-${randomUUID()}`;
  const nowNotes = input.notes && input.notes.length > 0 ? input.notes : null;

  try {
    return await db.transaction(async (tx): Promise<CreateOrderResult> => {
      // بررسی دوباره داخل تراکنش برای درخواست‌های هم‌زمان.
      if (idempotencyKey) {
        const existing = await findOrderByIdempotencyKey(tx, userId, idempotencyKey);
        if (existing) return { order: existing, created: false };
      }

      const placeholders = requestedIds.map((_, index) => `$${index + 1}`).join(", ");
      const productsResult = await tx.query<ProductForOrderRow>(
        `SELECT id, name_fa, name_en, price, delivery, status
           FROM products
          WHERE id IN (${placeholders})`,
        requestedIds,
      );

      const productsById = new Map(productsResult.rows.map((row) => [row.id, row]));
      const missing: string[] = [];
      const unpublished: string[] = [];
      for (const productId of requestedIds) {
        const row = productsById.get(productId);
        if (!row) missing.push(productId);
        else if (row.status !== "published") unpublished.push(productId);
      }
      if (missing.length > 0) {
        throw new OrderWriteError(`برخی محصولات یافت نشدند: ${missing.join(", ")}`, 400);
      }
      if (unpublished.length > 0) {
        throw new OrderWriteError("برخی محصولات انتخاب‌شده در حال حاضر قابل خرید نیستند.", 400);
      }

      let subtotal = 0;
      const itemRows: Array<{
        id: string;
        orderId: string;
        productId: string;
        nameFa: string;
        nameEn: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
        delivery: string[];
      }> = [];

      for (const item of mergedItems) {
        const product = productsById.get(item.productId)!;
        const unitPrice = Math.round(asNumber(product.price, 0));
        const quantity = item.quantity;
        const lineTotal = unitPrice * quantity;
        subtotal += lineTotal;
        itemRows.push({
          id: `oi-${randomUUID()}`,
          orderId,
          productId: product.id,
          nameFa: product.name_fa,
          nameEn: product.name_en || product.name_fa,
          unitPrice,
          quantity,
          lineTotal,
          delivery: mapDelivery(product.delivery),
        });
      }

      const discountTotal = 0;
      const total = subtotal - discountTotal;

      const sequenceResult = await tx.query<{ seq: string | number }>("SELECT nextval('order_number_seq') AS seq");
      const orderNumber = formatOrderNumber(sequenceResult.rows[0]?.seq ?? 0);

      await tx.query(
        `INSERT INTO orders (
           id, user_id, order_number, idempotency_key, status, currency,
           subtotal, discount_total, total, notes
         )
         VALUES ($1, $2, $3, $4, 'pending_payment', 'IRT', $5, $6, $7, $8)`,
        [orderId, userId, orderNumber, idempotencyKey, subtotal, discountTotal, total, nowNotes],
      );

      for (const item of itemRows) {
        await tx.query(
          `INSERT INTO order_items (
             id, order_id, product_id, product_name_fa, product_name_en,
             unit_price, quantity, line_total, delivery
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            item.id,
            item.orderId,
            item.productId,
            item.nameFa,
            item.nameEn,
            item.unitPrice,
            item.quantity,
            item.lineTotal,
            item.delivery,
          ],
        );
      }

      // شمارنده سفارش کاربر را همگام نگه می‌داریم (برای پروفایل/گزارش).
      await tx.query(
        `UPDATE users
            SET orders_count = (SELECT COUNT(*)::int FROM orders WHERE user_id = $1),
                updated_at = NOW()
          WHERE id = $1`,
        [userId],
      );

      const orderResult = await tx.query<OrderRow>(
        `SELECT ${ORDER_COLUMNS}
           FROM orders WHERE id = $1 LIMIT 1`,
        [orderId],
      );
      const orderRow = orderResult.rows[0];
      if (!orderRow) throw new Error("سفارش ساخته شد اما خواندن آن ناموفق بود.");

      const itemsResult = await tx.query<OrderItemRow>(
        `SELECT id, order_id, product_id, product_name_fa, product_name_en, unit_price, quantity, line_total, delivery
           FROM order_items
          WHERE order_id = $1
          ORDER BY created_at ASC, id ASC`,
        [orderId],
      );

      return { order: mapOrderRow(orderRow, itemsResult.rows.map(mapOrderItemRow)), created: true };
    });
  } catch (error) {
    // در درخواست هم‌زمان با همان کلید، یکتایی ایندکس باعث خطا می‌شود؛ سفارش برنده را برمی‌گردانیم.
    if (idempotencyKey && isUniqueViolation(error)) {
      const existing = await findOrderByIdempotencyKey(db, userId, idempotencyKey);
      if (existing) return { order: existing, created: false };
    }
    throw error;
  }
}

export async function listOrdersForUser(userId: string, options?: { limit?: number }): Promise<Order[]> {
  const db = await getDb();
  const limit = Math.max(1, Math.min(100, Math.round(options?.limit ?? 20)));
  const result = await db.query<OrderRow>(
    `SELECT ${ORDER_COLUMNS}
       FROM orders
      WHERE user_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT $2`,
    [userId, limit],
  );
  return attachItems(result.rows);
}

export async function getOrderByIdForUser(orderId: string, userId: string): Promise<Order | null> {
  const db = await getDb();
  const result = await db.query<OrderRow>(
    `SELECT ${ORDER_COLUMNS}
       FROM orders
      WHERE id = $1 AND user_id = $2
      LIMIT 1`,
    [orderId, userId],
  );
  const row = result.rows[0];
  if (!row) return null;
  const orders = await attachItems([row]);
  return orders[0] ?? null;
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const db = await getDb();
  const result = await db.query<OrderRow>(
    `SELECT ${ORDER_COLUMNS}
       FROM orders
      WHERE id = $1
      LIMIT 1`,
    [orderId],
  );
  const row = result.rows[0];
  if (!row) return null;
  const orders = await attachItems([row]);
  return orders[0] ?? null;
}

/** اطلاعات مشتریِ صاحب سفارش (برای سند صورتحساب/رسید)؛ در صورت نبودن سفارش null برمی‌گرداند. */
export async function getOrderCustomer(orderId: string): Promise<OrderCustomer | null> {
  const db = await getDb();
  const result = await db.query<{
    id: string;
    email: string;
    phone: string | null;
    name_fa: string;
    name_en: string;
  }>(
    `SELECT u.id, u.email, u.phone, u.name_fa, u.name_en
       FROM orders o
       JOIN users u ON u.id = o.user_id
      WHERE o.id = $1
      LIMIT 1`,
    [orderId],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: { fa: row.name_fa, en: row.name_en || row.name_fa },
    email: row.email,
    phone: row.phone ?? "",
  };
}

async function cancelPendingOrder(
  orderId: string,
  options: { userId?: string; reason: string },
): Promise<Order | null> {
  const db = await getDb();
  const outcome = await db.transaction(async (tx): Promise<{ found: boolean }> => {
    const params: unknown[] = [orderId];
    let ownershipClause = "";
    if (options.userId) {
      params.push(options.userId);
      ownershipClause = ` AND user_id = $${params.length}`;
    }

    const updated = await tx.query<{ id: string }>(
      `UPDATE orders
          SET status = 'cancelled',
              updated_at = NOW()
        WHERE id = $1 AND status = 'pending_payment'${ownershipClause}
        RETURNING id`,
      params,
    );
    if (updated.rowCount === 0) {
      const existing = await tx.query<{ status: string }>(
        `SELECT status FROM orders WHERE id = $1${options.userId ? " AND user_id = $2" : ""} LIMIT 1`,
        params,
      );
      const row = existing.rows[0];
      if (!row) return { found: false };
      throw new OrderWriteError("این سفارش دیگر در وضعیت «در انتظار پرداخت» نیست و قابل لغو نیست.", 409);
    }

    // اگر تراکنش پرداخت در انتظاری برای این سفارش ثبت شده باشد، هم‌زمان لغو می‌شود
    // تا webhook دیرهنگام درگاه نتواند آن را پرداخت‌شده ثبت کند.
    await tx.query(
      `UPDATE payment_intents
          SET status = 'cancelled',
              failure_reason = $2,
              updated_at = NOW()
        WHERE order_id = $1 AND status = 'pending'`,
      [orderId, options.reason],
    );
    return { found: true };
  });
  if (!outcome.found) return null;
  return getOrderById(orderId);
}

/**
 * لغو سفارش توسط مدیر. در این مرحله فقط گذار «در انتظار پرداخت → لغوشده» مجاز است؛
 * چون درگاه پرداخت هنوز فعال نیست، هیچ سفارش پرداخت‌شده‌ای برای بازپرداخت وجود ندارد.
 */
export async function cancelOrderAsAdmin(orderId: string): Promise<Order | null> {
  return cancelPendingOrder(orderId, { reason: "سفارش توسط مدیر لغو شد." });
}

/** لغو سفارش توسط خود خریدار؛ فقط سفارش متعلق به همان کاربر و فقط در وضعیت «در انتظار پرداخت». */
export async function cancelOrderForUser(orderId: string, userId: string): Promise<Order | null> {
  return cancelPendingOrder(orderId, { userId, reason: "سفارش توسط خریدار لغو شد." });
}

export async function listOrdersForAdmin(options?: {
  limit?: number;
  status?: OrderStatus | "all";
}): Promise<AdminOrder[]> {
  const db = await getDb();
  const limit = Math.max(1, Math.min(200, Math.round(options?.limit ?? 100)));
  const status = options?.status && options.status !== "all" ? options.status : null;

  const params: unknown[] = [];
  let whereClause = "";
  if (status) {
    params.push(status);
    whereClause = `WHERE o.status = $${params.length}`;
  }
  params.push(limit);
  const limitPlaceholder = `$${params.length}`;

  const result = await db.query<AdminOrderRow>(
    `SELECT o.id, o.user_id, o.order_number, o.status, o.currency, o.subtotal, o.discount_total, o.total, o.notes, o.created_at, o.updated_at,
            u.email AS customer_email, u.phone AS customer_phone, u.name_fa AS customer_name_fa, u.name_en AS customer_name_en
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ${whereClause}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT ${limitPlaceholder}`,
    params,
  );
  const itemsByOrder = await fetchItemsByOrderId(db, result.rows.map((row) => row.id));
  return result.rows.map((row) => {
    const customer: OrderCustomer = {
      id: row.user_id,
      name: { fa: row.customer_name_fa, en: row.customer_name_en || row.customer_name_fa },
      email: row.customer_email,
      phone: row.customer_phone ?? "",
    };
    return { ...mapOrderRow(row, itemsByOrder.get(row.id) ?? []), customer };
  });
}
