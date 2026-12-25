import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";

export type AuditEntry = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
};

export type AuditLog = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  ip: string | null;
  createdAt: string;
};

type AuditRow = {
  id: string;
  actor_id: string | null;
  actor_name_fa?: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: unknown;
  ip: string | null;
  created_at: string | Date;
};

export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    const db = await getDb();
    await db.query(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, ip)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
      [
        `al-${randomUUID()}`,
        entry.actorId ?? null,
        entry.action,
        entry.entityType,
        entry.entityId ?? null,
        JSON.stringify(entry.metadata ?? {}),
        entry.ip ?? null,
      ],
    );
  } catch (error) {
    // ثبت گزارش نباید عملیات اصلی را متوقف کند، اما خطا باید در لاگ سرور بماند.
    console.error("[audit] failed to record audit log", entry.action, error);
  }
}

export async function countFailedLogins(identifier: string, windowMinutes = 15): Promise<number> {
  const db = await getDb();
  const result = await db.query<{ count: string | number }>(
    `SELECT COUNT(*)::int AS count
       FROM audit_logs
      WHERE action = 'auth.login_failed'
        AND metadata->>'identifier' = $1
        AND created_at > NOW() - ($2 * INTERVAL '1 minute')`,
    [identifier, windowMinutes],
  );
  return Number(result.rows[0]?.count ?? 0);
}

export async function countRecentAuditActionsByIp(
  actions: string[],
  ip: string,
  windowMinutes: number,
): Promise<number> {
  if (actions.length === 0) return 0;
  const db = await getDb();
  const placeholders = actions.map((_, index) => `$${index + 1}`).join(", ");
  const ipArgIndex = actions.length + 1;
  const windowArgIndex = actions.length + 2;
  const result = await db.query<{ count: string | number }>(
    `SELECT COUNT(*)::int AS count
       FROM audit_logs
      WHERE action IN (${placeholders})
        AND ip = $${ipArgIndex}
        AND created_at > NOW() - ($${windowArgIndex} * INTERVAL '1 minute')`,
    [...actions, ip, windowMinutes],
  );
  return Number(result.rows[0]?.count ?? 0);
}

function parseMetadata(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export async function listAuditLogs(limit = 50): Promise<AuditLog[]> {
  const db = await getDb();
  const safeLimit = Math.max(1, Math.min(200, Math.round(limit)));
  const result = await db.query<AuditRow>(
    `SELECT a.id, a.actor_id, u.name_fa AS actor_name_fa, a.action, a.entity_type, a.entity_id,
            a.metadata, a.ip, a.created_at
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_id
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT $1`,
    [safeLimit],
  );
  return result.rows.map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name_fa ?? null,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    metadata: parseMetadata(row.metadata),
    ip: row.ip,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}
