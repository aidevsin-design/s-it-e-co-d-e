import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import type { Order, OrderItem, OrderStatus } from "@/lib/types";
import type { OrderCreateInput } from "@/lib/validation/order";

export class OrderWriteError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "OrderWriteError";
    this.status = status;
  }
}

type OrderRow = {
  id: string;
  user_id: string;
  status: string;
  currency: string;
  subtotal: string | number;
  discount_total: string | number;
  total: string | number;
  notes: string | null;
  created_at: string | Date;
  updated_at: string | Date;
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

function mapOrderRow(row: OrderRow, items: OrderItem[]): Order {
  return {
    id: row.id,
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

async function attachItems(orders: OrderRow[]): Promise<Order[]> {
  if (orders.length === 0) return [];
  const db = await getDb();
  const ids = orders.map((order) => order.id);
  const placeholders = ids.map((_, index) => `$${index + 1}`).join(", ");
  const itemsResult = await db.query<OrderItemRow>(
    `SELECT id, order_id, product_id, product_name_fa, product_name_en, unit_price, quantity, line_total, delivery
       FROM order_items
      WHERE order_id IN (${placeholders})
      ORDER BY created_at ASC, id ASC`,
    ids,
  );
  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const row of itemsResult.rows) {
    const item = mapOrderItemRow(row);
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }
  return orders.map((row) => mapOrderRow(row, itemsByOrder.get(row.id) ?? []));
}

export async function createOrderForUser(userId: string, input: OrderCreateInput): Promise<Order> {
  const db = await getDb();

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

  return db.transaction(async (tx) => {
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

    await tx.query(
      `INSERT INTO orders (id, user_id, status, currency, subtotal, discount_total, total, notes)
       VALUES ($1, $2, 'pending_payment', 'IRT', $3, $4, $5, $6)`,
      [orderId, userId, subtotal, discountTotal, total, nowNotes],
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
      `SELECT id, user_id, status, currency, subtotal, discount_total, total, notes, created_at, updated_at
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

    return mapOrderRow(orderRow, itemsResult.rows.map(mapOrderItemRow));
  });
}

export async function listOrdersForUser(userId: string, options?: { limit?: number }): Promise<Order[]> {
  const db = await getDb();
  const limit = Math.max(1, Math.min(100, Math.round(options?.limit ?? 20)));
  const result = await db.query<OrderRow>(
    `SELECT id, user_id, status, currency, subtotal, discount_total, total, notes, created_at, updated_at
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
    `SELECT id, user_id, status, currency, subtotal, discount_total, total, notes, created_at, updated_at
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
    `SELECT id, user_id, status, currency, subtotal, discount_total, total, notes, created_at, updated_at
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
