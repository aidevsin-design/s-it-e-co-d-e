import { randomUUID } from "node:crypto";
import { getDb, isUniqueViolation } from "@/lib/db";
import type { LocalizedText } from "@/lib/types";

export const SELLER_APPLICATION_STATUSES = ["pending", "approved", "rejected"] as const;
export type SellerApplicationStatus = (typeof SELLER_APPLICATION_STATUSES)[number];

export type SellerApplication = {
  id: string;
  userId: string;
  storeName: string;
  description: string;
  website: string | null;
  phone: string | null;
  status: SellerApplicationStatus;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminSellerApplication = SellerApplication & {
  applicant: {
    name: LocalizedText;
    email: string;
    phone: string;
  };
};

export type SellerDirectoryEntry = {
  userId: string;
  displayName: LocalizedText;
  ownerName: LocalizedText;
  description: string;
  website: string | null;
  productsCount: number;
  commissionRate: number;
  joinedAt: string;
};

export type SellerApplicationInput = {
  storeName: string;
  description: string;
  website?: string | null;
  phone?: string | null;
};

export class SellerError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "SellerError";
    this.status = status;
  }
}

type SellerApplicationRow = {
  id: string;
  user_id: string;
  store_name: string;
  description: string;
  website: string | null;
  phone: string | null;
  status: string;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
};

type AdminSellerApplicationRow = SellerApplicationRow & {
  applicant_name_fa: string;
  applicant_name_en: string;
  applicant_email: string;
  applicant_phone: string | null;
};

function toIso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeStatus(value: string): SellerApplicationStatus {
  return (SELLER_APPLICATION_STATUSES as readonly string[]).includes(value)
    ? (value as SellerApplicationStatus)
    : "pending";
}

function mapApplicationRow(row: SellerApplicationRow): SellerApplication {
  return {
    id: row.id,
    userId: row.user_id,
    storeName: row.store_name,
    description: row.description,
    website: row.website,
    phone: row.phone,
    status: normalizeStatus(row.status),
    reviewNote: row.review_note,
    reviewedBy: row.reviewed_by,
    reviewedAt: toIso(row.reviewed_at),
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    updatedAt: toIso(row.updated_at) ?? new Date().toISOString(),
  };
}

function mapAdminApplicationRow(row: AdminSellerApplicationRow): AdminSellerApplication {
  return {
    ...mapApplicationRow(row),
    applicant: {
      name: {
        fa: row.applicant_name_fa || row.applicant_name_en || "",
        en: row.applicant_name_en || row.applicant_name_fa || "",
      },
      email: row.applicant_email,
      phone: row.applicant_phone ?? "",
    },
  };
}

const APPLICATION_COLUMNS = `id, user_id, store_name, description, website, phone, status,
  review_note, reviewed_by, reviewed_at, created_at, updated_at`;

/** فهرست عمومی فروشندگان تأییدشده همراه با تعداد محصولات منتشرشده. */
export async function listApprovedSellers(): Promise<SellerDirectoryEntry[]> {
  const db = await getDb();
  const result = await db.query<{
    user_id: string;
    display_name_fa: string;
    display_name_en: string;
    name_fa: string;
    name_en: string;
    description: string | null;
    website: string | null;
    products_count: string | number;
    commission_rate: string | number;
    created_at: string | Date;
  }>(
    `SELECT sp.user_id,
            sp.display_name_fa, sp.display_name_en,
            u.name_fa, u.name_en,
            app.description, app.website,
            (SELECT COUNT(*)::int FROM products p
              WHERE p.seller_id = sp.user_id AND p.status = 'published') AS products_count,
            sp.commission_rate,
            sp.created_at
       FROM seller_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN LATERAL (
         SELECT a.description, a.website
           FROM seller_applications a
          WHERE a.user_id = sp.user_id AND a.status = 'approved'
          ORDER BY a.reviewed_at DESC NULLS LAST, a.created_at DESC
          LIMIT 1
       ) app ON TRUE
      WHERE sp.status = 'approved'
      ORDER BY products_count DESC, sp.display_name_fa ASC`,
  );

  return result.rows.map((row) => ({
    userId: row.user_id,
    displayName: {
      fa: row.display_name_fa || row.name_fa,
      en: row.display_name_en || row.name_en || row.display_name_fa,
    },
    ownerName: {
      fa: row.name_fa,
      en: row.name_en || row.name_fa,
    },
    description: row.description ?? "",
    website: row.website,
    productsCount: Number(row.products_count ?? 0),
    commissionRate: Number(row.commission_rate ?? 15),
    joinedAt: toIso(row.created_at) ?? new Date().toISOString(),
  }));
}

export async function listApplicationsForUser(userId: string): Promise<SellerApplication[]> {
  const db = await getDb();
  const result = await db.query<SellerApplicationRow>(
    `SELECT ${APPLICATION_COLUMNS}
       FROM seller_applications
      WHERE user_id = $1
      ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows.map(mapApplicationRow);
}

export async function isApprovedSeller(userId: string): Promise<boolean> {
  const db = await getDb();
  const result = await db.query<{ ok: boolean }>(
    `SELECT (
        EXISTS (SELECT 1 FROM seller_profiles WHERE user_id = $1 AND status = 'approved')
        OR EXISTS (SELECT 1 FROM users WHERE id = $1 AND 'seller' = ANY(roles))
      ) AS ok`,
    [userId],
  );
  return Boolean(result.rows[0]?.ok);
}

export async function createSellerApplication(
  userId: string,
  input: SellerApplicationInput,
): Promise<SellerApplication> {
  const db = await getDb();

  if (await isApprovedSeller(userId)) {
    throw new SellerError("حساب شما در حال حاضر فروشندهٔ تأییدشده است و نیازی به درخواست تازه ندارد.", 409);
  }

  const pending = await db.query<{ id: string }>(
    `SELECT id FROM seller_applications WHERE user_id = $1 AND status = 'pending' LIMIT 1`,
    [userId],
  );
  if (pending.rows.length > 0) {
    throw new SellerError("شما یک درخواست در انتظار بررسی دارید؛ تا تعیین وضعیت آن صبر کنید.", 409);
  }

  const id = `sa-${randomUUID()}`;
  try {
    const result = await db.query<SellerApplicationRow>(
      `INSERT INTO seller_applications (id, user_id, store_name, description, website, phone)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${APPLICATION_COLUMNS}`,
      [
        id,
        userId,
        input.storeName.trim(),
        input.description.trim(),
        input.website?.trim() || null,
        input.phone?.trim() || null,
      ],
    );
    return mapApplicationRow(result.rows[0]);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new SellerError("شما یک درخواست در انتظار بررسی دارید؛ تا تعیین وضعیت آن صبر کنید.", 409);
    }
    throw error;
  }
}

export async function listApplicationsForAdmin(
  status: SellerApplicationStatus | "all" = "all",
): Promise<AdminSellerApplication[]> {
  const db = await getDb();
  const params: unknown[] = [];
  let where = "";
  if (status !== "all") {
    params.push(status);
    where = "WHERE a.status = $1";
  }
  const result = await db.query<AdminSellerApplicationRow>(
    `SELECT a.id, a.user_id, a.store_name, a.description, a.website, a.phone, a.status,
            a.review_note, a.reviewed_by, a.reviewed_at, a.created_at, a.updated_at,
            u.name_fa AS applicant_name_fa, u.name_en AS applicant_name_en,
            u.email AS applicant_email, u.phone AS applicant_phone
       FROM seller_applications a
       JOIN users u ON u.id = a.user_id
       ${where}
      ORDER BY (a.status = 'pending') DESC, a.created_at DESC`,
    params,
  );
  return result.rows.map(mapAdminApplicationRow);
}

export async function countSellerApplicationsByStatus(): Promise<Record<SellerApplicationStatus, number>> {
  const db = await getDb();
  const result = await db.query<{ status: string; count: string | number }>(
    `SELECT status, COUNT(*)::int AS count FROM seller_applications GROUP BY status`,
  );
  const counts: Record<SellerApplicationStatus, number> = { pending: 0, approved: 0, rejected: 0 };
  for (const row of result.rows) {
    const key = normalizeStatus(row.status);
    counts[key] = Number(row.count ?? 0);
  }
  return counts;
}

export type ReviewSellerApplicationResult = {
  application: SellerApplication;
  approvedNow: boolean;
};

/**
 * بررسی درخواست فروشندگی توسط مدیر (تأیید یا رد).
 * تأیید به‌صورت تراکنشی نقش seller را اضافه و پروفایل فروشنده را approved می‌کند.
 */
export async function reviewSellerApplication(
  applicationId: string,
  action: "approve" | "reject",
  note: string | null,
  reviewerId: string,
): Promise<ReviewSellerApplicationResult> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const current = await tx.query<SellerApplicationRow>(
      `SELECT ${APPLICATION_COLUMNS} FROM seller_applications WHERE id = $1 LIMIT 1`,
      [applicationId],
    );
    const row = current.rows[0];
    if (!row) throw new SellerError("درخواست فروشندگی موردنظر پیدا نشد.", 404);
    if (row.status !== "pending") {
      throw new SellerError("این درخواست قبلاً بررسی شده است و وضعیت آن قابل تغییر نیست.", 409);
    }

    const nextStatus: SellerApplicationStatus = action === "approve" ? "approved" : "rejected";
    const cleanNote = note?.trim() ? note.trim().slice(0, 500) : null;
    const updated = await tx.query<SellerApplicationRow>(
      `UPDATE seller_applications
          SET status = $2, review_note = $3, reviewed_by = $4, reviewed_at = NOW(), updated_at = NOW()
        WHERE id = $1
        RETURNING ${APPLICATION_COLUMNS}`,
      [applicationId, nextStatus, cleanNote, reviewerId],
    );

    if (action === "approve") {
      await tx.query(
        `UPDATE users
            SET roles = CASE WHEN 'seller' = ANY(roles) THEN roles ELSE array_append(roles, 'seller') END,
                updated_at = NOW()
          WHERE id = $1`,
        [row.user_id],
      );
      await tx.query(
        `INSERT INTO seller_profiles (user_id, display_name_fa, display_name_en, status)
         VALUES ($1, $2, $2, 'approved')
         ON CONFLICT (user_id) DO UPDATE
           SET display_name_fa = EXCLUDED.display_name_fa,
               display_name_en = EXCLUDED.display_name_en,
               status = 'approved',
               updated_at = NOW()`,
        [row.user_id, row.store_name],
      );
    }

    return {
      application: mapApplicationRow(updated.rows[0]),
      approvedNow: action === "approve",
    };
  });
}
