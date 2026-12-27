import { getDb } from "@/lib/db";
import type { OrderStatus } from "@/lib/types";

export type AdminDashboardStats = {
  products: {
    total: number;
    published: number;
    draft: number;
    archived: number;
  };
  orders: {
    total: number;
    byStatus: Record<OrderStatus, number>;
    revenuePaid: number;
    paidCount: number;
    last30Days: number;
  };
  users: {
    total: number;
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: OrderStatus;
    total: number;
    currency: string;
    createdAt: string;
    customerName: string;
  }>;
};

function n(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

const ORDER_STATUSES: OrderStatus[] = ["pending_payment", "paid", "cancelled", "failed", "refunded"];

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const db = await getDb();

  const [productsRes, ordersRes, orderStatusRes, revenueRes, recentRes, usersRes, last30Res] = await Promise.all([
    db.query<{ total: string | number; published: string | number; draft: string | number; archived: string | number }>(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE status = 'published')::int AS published,
         COUNT(*) FILTER (WHERE status = 'draft')::int AS draft,
         COUNT(*) FILTER (WHERE status = 'archived')::int AS archived
       FROM products`,
    ),
    db.query<{ total: string | number }>(`SELECT COUNT(*)::int AS total FROM orders`),
    db.query<{ status: OrderStatus; count: string | number }>(
      `SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status`,
    ),
    db.query<{ revenue: string | number; paid_count: string | number }>(
      `SELECT COALESCE(SUM(total), 0)::bigint AS revenue, COUNT(*)::int AS paid_count
         FROM orders
        WHERE status = 'paid'`,
    ),
    db.query<{
      id: string;
      order_number: string | null;
      status: OrderStatus;
      total: string | number;
      currency: string;
      created_at: string | Date;
      customer_name: string | null;
    }>(
      `SELECT o.id, o.order_number, o.status, o.total, o.currency, o.created_at,
              COALESCE(NULLIF(TRIM(u.name_fa), ''), NULLIF(TRIM(u.name_en), ''), u.email, u.phone, 'مشتری') AS customer_name
         FROM orders o
         LEFT JOIN users u ON u.id = o.user_id
        ORDER BY o.created_at DESC
        LIMIT 8`,
    ),
    db.query<{ total: string | number }>(`SELECT COUNT(*)::int AS total FROM users`),
    db.query<{ total: string | number }>(
      `SELECT COUNT(*)::int AS total FROM orders WHERE created_at >= NOW() - INTERVAL '30 days'`,
    ),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const row of orderStatusRes.rows) {
    if (row.status in byStatus) byStatus[row.status] = n(row.count);
  }

  const p = productsRes.rows[0];
  const rev = revenueRes.rows[0];

  return {
    products: {
      total: n(p?.total),
      published: n(p?.published),
      draft: n(p?.draft),
      archived: n(p?.archived),
    },
    orders: {
      total: n(ordersRes.rows[0]?.total),
      byStatus,
      revenuePaid: n(rev?.revenue),
      paidCount: n(rev?.paid_count),
      last30Days: n(last30Res.rows[0]?.total),
    },
    users: {
      total: n(usersRes.rows[0]?.total),
    },
    recentOrders: recentRes.rows.map((r) => ({
      id: r.id,
      orderNumber: r.order_number ?? r.id,
      status: r.status,
      total: n(r.total),
      currency: r.currency || "IRT",
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
      customerName: r.customer_name ?? "مشتری",
    })),
  };
}
