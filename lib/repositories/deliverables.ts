import { randomUUID } from "node:crypto";
import { getDb, type DbClient } from "@/lib/db";
import type { Deliverable, DeliverableStatus, DeliverableType } from "@/lib/types";

export class DeliverableWriteError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "DELIVERABLE_WRITE_ERROR") {
    super(message);
    this.name = "DeliverableWriteError";
    this.status = status;
    this.code = code;
  }
}

export type AttachDeliverableInput = {
  filePath?: string | null;
  licenseKey?: string | null;
  serviceNote?: string | null;
};

const DELIVERABLE_COLUMNS =
  "id, order_id, product_id, type, status, title, file_path, license_key, service_note, expires_at, delivered_at, created_at, updated_at";

const DELIVERABLE_TYPES: ReadonlySet<string> = new Set<DeliverableType>(["file", "license", "service"]);

type DeliverableRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  type: string;
  status: string;
  title: string;
  file_path: string | null;
  license_key: string | null;
  service_note: string | null;
  expires_at: string | Date | null;
  delivered_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
};

type OrderItemForDeliverableRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_fa: string;
  product_name_en: string;
  delivery: unknown;
};

function asIso(value: string | Date | null): string | null {
  return value ? new Date(value).toISOString() : null;
}

function mapDeliverableRow(row: DeliverableRow): Deliverable {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    type: row.type as DeliverableType,
    status: row.status as DeliverableStatus,
    title: row.title,
    filePath: row.file_path,
    licenseKey: row.license_key,
    serviceNote: row.service_note,
    expiresAt: asIso(row.expires_at),
    deliveredAt: asIso(row.delivered_at),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function normalizeDeliveryTypes(value: unknown): DeliverableType[] {
  const raw: unknown[] = Array.isArray(value)
    ? value
    : typeof value === "string" && value.trim().startsWith("{")
      ? value
          .trim()
          .slice(1, -1)
          .split(",")
          .map((part) => part.replace(/^"|"$/g, "").trim())
      : [];
  const seen = new Set<DeliverableType>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const normalized = item.trim().toLowerCase();
    if (DELIVERABLE_TYPES.has(normalized)) seen.add(normalized as DeliverableType);
  }
  return Array.from(seen);
}

function normalizeOptionalText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

/**
 * ساخت ردیف‌های تحویل برای یک سفارشِ پرداخت‌شده، بر اساس نوع تحویل هر قلم.
 * فقط وضعیت «در انتظار» ساخته می‌شود؛ محتوای واقعی (مسیر فایل/کلید لایسنس/توضیح سرویس)
 * بعداً توسط مدیر/سیستم منبع (provider) اضافه می‌شود. تکرار فراخوانی ردیف تکراری نمی‌سازد.
 */
export async function createDeliverablesForOrder(orderId: string): Promise<Deliverable[]> {
  const db = await getDb();

  return db.transaction(async (tx) => {
    const orderResult = await tx.query<{ status: string }>(
      "SELECT status FROM orders WHERE id = $1 LIMIT 1",
      [orderId],
    );
    const orderRow = orderResult.rows[0];
    if (!orderRow) throw new DeliverableWriteError("سفارش مورد نظر پیدا نشد.", 404, "ORDER_NOT_FOUND");
    if (orderRow.status !== "paid") {
      throw new DeliverableWriteError("برای این سفارش در وضعیت فعلی تحویلی ثبت نمی‌شود.", 409, "ORDER_NOT_PAID");
    }

    const itemsResult = await tx.query<OrderItemForDeliverableRow>(
      `SELECT id, order_id, product_id, product_name_fa, product_name_en, delivery
         FROM order_items
        WHERE order_id = $1
        ORDER BY created_at ASC, id ASC`,
      [orderId],
    );

    const created: Deliverable[] = [];
    for (const item of itemsResult.rows) {
      const types = normalizeDeliveryTypes(item.delivery);
      const title = (item.product_name_fa || item.product_name_en || "محصول").trim().slice(0, 200);

      for (const type of types) {
        const existing = await tx.query<{ id: string }>(
          `SELECT id FROM deliverables
            WHERE order_id = $1 AND product_id IS NOT DISTINCT FROM $2 AND type = $3
            LIMIT 1`,
          [orderId, item.product_id, type],
        );
        if (existing.rows.length > 0) continue;

        const id = `dl-${randomUUID()}`;
        const inserted = await tx.query<DeliverableRow>(
          `INSERT INTO deliverables (id, order_id, product_id, type, status, title)
           VALUES ($1, $2, $3, $4, 'pending', $5)
           RETURNING ${DELIVERABLE_COLUMNS}`,
          [id, orderId, item.product_id, type, title],
        );
        const row = inserted.rows[0];
        if (row) created.push(mapDeliverableRow(row));
      }
    }
    return created;
  });
}

export async function listDeliverablesForOrder(orderId: string): Promise<Deliverable[]> {
  const db = await getDb();
  const result = await db.query<DeliverableRow>(
    `SELECT ${DELIVERABLE_COLUMNS}
       FROM deliverables
      WHERE order_id = $1
      ORDER BY created_at ASC, id ASC`,
    [orderId],
  );
  return result.rows.map(mapDeliverableRow);
}

export async function getDeliverableById(id: string): Promise<Deliverable | null> {
  const db = await getDb();
  const result = await db.query<DeliverableRow>(
    `SELECT ${DELIVERABLE_COLUMNS}
       FROM deliverables
      WHERE id = $1
      LIMIT 1`,
    [id],
  );
  const row = result.rows[0];
  return row ? mapDeliverableRow(row) : null;
}

/** افزودن محتوای واقعی تحویل توسط مدیر؛ فقط از «در انتظار/در دسترس» مجاز است. */
export async function attachDeliverableContent(
  id: string,
  input: AttachDeliverableInput,
): Promise<Deliverable | null> {
  const db = await getDb();
  const filePath = normalizeOptionalText(input.filePath, 500);
  const licenseKey = normalizeOptionalText(input.licenseKey, 200);
  const serviceNote = normalizeOptionalText(input.serviceNote, 1000);

  const current = await getDeliverableById(id);
  if (!current) return null;
  if (current.status === "revoked") {
    throw new DeliverableWriteError("این مورد تحویل لغو شده است و قابل ویرایش نیست.", 409, "DELIVERABLE_REVOKED");
  }
  if (current.status === "delivered") {
    throw new DeliverableWriteError("این مورد قبلاً تحویل داده شده است.", 409, "DELIVERABLE_DELIVERED");
  }
  if (current.type === "file" && !filePath) {
    throw new DeliverableWriteError("برای مورد فایل، مسیر فایل الزامی است.", 400, "FILE_PATH_REQUIRED");
  }
  if (current.type === "license" && !licenseKey) {
    throw new DeliverableWriteError("برای مورد لایسنس، کلید لایسنس الزامی است.", 400, "LICENSE_KEY_REQUIRED");
  }
  if (current.type === "service" && !serviceNote && !current.serviceNote) {
    throw new DeliverableWriteError("برای مورد سرویس، توضیح سرویس الزامی است.", 400, "SERVICE_NOTE_REQUIRED");
  }

  const nextFilePath = current.type === "file" ? filePath : current.filePath;
  const nextLicenseKey = current.type === "license" ? licenseKey : current.licenseKey;
  const nextServiceNote = current.type === "service" ? (serviceNote ?? current.serviceNote) : current.serviceNote;

  const dbClient: DbClient = db;
  const updated = await dbClient.query<DeliverableRow>(
    `UPDATE deliverables
        SET file_path = $2,
            license_key = $3,
            service_note = $4,
            status = 'available',
            updated_at = NOW()
      WHERE id = $1 AND status IN ('pending', 'available')
      RETURNING ${DELIVERABLE_COLUMNS}`,
    [id, nextFilePath, nextLicenseKey, nextServiceNote],
  );
  const row = updated.rows[0];
  if (!row) {
    const latest = await getDeliverableById(id);
    if (latest && latest.status === "delivered") {
      throw new DeliverableWriteError("این مورد قبلاً تحویل داده شده است.", 409, "DELIVERABLE_DELIVERED");
    }
    if (latest && latest.status === "revoked") {
      throw new DeliverableWriteError("این مورد تحویل لغو شده است.", 409, "DELIVERABLE_REVOKED");
    }
    return latest;
  }
  return mapDeliverableRow(row);
}

/** لغو تحویل توسط مدیر؛ پس از لغو دیگر قابل دانلود/مشاهده کلید نیست. */
export async function revokeDeliverable(id: string): Promise<Deliverable | null> {
  const db = await getDb();
  const updated = await db.query<DeliverableRow>(
    `UPDATE deliverables
        SET status = 'revoked',
            updated_at = NOW()
      WHERE id = $1 AND status <> 'revoked'
      RETURNING ${DELIVERABLE_COLUMNS}`,
    [id],
  );
  const row = updated.rows[0];
  if (row) return mapDeliverableRow(row);
  return getDeliverableById(id);
}

/** ثبت تحویل واقعی (دانلود/مشاهده کلید)؛ فقط از «در دسترس» مجاز است. */
export async function markDeliverableDelivered(id: string): Promise<Deliverable | null> {
  const db = await getDb();
  const updated = await db.query<DeliverableRow>(
    `UPDATE deliverables
        SET status = 'delivered',
            delivered_at = COALESCE(delivered_at, NOW()),
            updated_at = NOW()
      WHERE id = $1 AND status IN ('available', 'delivered')
      RETURNING ${DELIVERABLE_COLUMNS}`,
    [id],
  );
  const row = updated.rows[0];
  if (row) return mapDeliverableRow(row);
  return getDeliverableById(id);
}
