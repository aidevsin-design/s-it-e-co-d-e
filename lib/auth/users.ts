import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getDb, isUniqueViolation } from "@/lib/db";
import type { LocalizedText, User, UserLevel, UserRole } from "@/lib/types";

export const SESSION_COOKIE = "kodra_session";
export const SESSION_TTL_REMEMBER_SECONDS = 30 * 24 * 60 * 60;
export const SESSION_TTL_DEFAULT_SECONDS = 24 * 60 * 60;

const VALID_ROLES: UserRole[] = ["buyer", "seller", "vip", "admin"];
const VALID_LEVELS: UserLevel[] = ["basic", "pro", "vip"];

export type UserRow = {
  id: string;
  email: string;
  phone: string | null;
  password_hash: string;
  name_fa: string;
  name_en: string;
  initials_fa: string;
  initials_en: string;
  roles: string[] | string;
  level: string;
  wallet: string | number;
  monthly_income: string | number;
  points: string | number;
  rank_fa: string;
  rank_en: string;
  orders_count: string | number;
  avatar_tone: string;
  created_at?: string | Date;
  updated_at?: string | Date;
};

function parseRoles(value: string[] | string | null | undefined): UserRole[] {
  let raw: string[] = [];
  if (Array.isArray(value)) raw = value;
  else if (typeof value === "string") {
    raw = value
      .replace(/^\{|\}$/g, "")
      .split(",")
      .map((part) => part.replace(/^"|"$/g, "").trim())
      .filter(Boolean);
  }
  const roles = raw.filter((role): role is UserRole => (VALID_ROLES as string[]).includes(role));
  return roles.length > 0 ? roles : ["buyer"];
}

export function mapUserRow(row: UserRow): User {
  const level = (VALID_LEVELS as string[]).includes(row.level) ? (row.level as UserLevel) : "basic";
  const rank: LocalizedText = { fa: row.rank_fa ?? "", en: row.rank_en ?? "" };
  const avatarTone = row.avatar_tone === "amber" || row.avatar_tone === "ink" ? row.avatar_tone : "brand";
  return {
    id: row.id,
    key: "member",
    name: { fa: row.name_fa, en: row.name_en },
    initials: { fa: row.initials_fa, en: row.initials_en },
    email: row.email,
    phone: row.phone ?? "",
    roles: parseRoles(row.roles),
    level,
    wallet: Number(row.wallet ?? 0),
    monthlyIncome: Number(row.monthly_income ?? 0),
    points: Number(row.points ?? 0),
    rank,
    ordersCount: Number(row.orders_count ?? 0),
    avatarTone,
  };
}

export function isAdmin(user: Pick<User, "roles"> | null | undefined): boolean {
  return Boolean(user?.roles.includes("admin"));
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** شماره موبایل ایران را به شکل 09xxxxxxxxx نرمال می‌کند؛ در صورت نامعتبر بودن null برمی‌گرداند. */
export function normalizeIranMobile(input: string): string | null {
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+98")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length === 12) digits = "0" + digits.slice(2);
  digits = digits.replace(/\D/g, "");
  return /^09\d{9}$/.test(digits) ? digits : null;
}

export function buildInitials(name: string): { fa: string; en: string } {
  const clean = name.trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  const fa = (parts[0]?.charAt(0) ?? "؟").toUpperCase();
  const en = (clean.charAt(0) || "?").toUpperCase();
  return { fa, en };
}

export function formatIranMobileForDisplay(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  if (digits.length !== 11) return mobile;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const db = await getDb();
  const result = await db.query<UserRow>("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
  return result.rows[0] ?? null;
}

export async function findUserRowByIdentifier(identifier: string): Promise<UserRow | null> {
  const db = await getDb();
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) {
    const email = normalizeEmail(trimmed);
    const result = await db.query<UserRow>("SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1", [email]);
    return result.rows[0] ?? null;
  }
  const phone = normalizeIranMobile(trimmed);
  if (!phone) return null;
  const result = await db.query<UserRow>("SELECT * FROM users WHERE phone = $1 LIMIT 1", [phone]);
  return result.rows[0] ?? null;
}

export type CreateUserInput = {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  roles?: UserRole[];
  level?: UserLevel;
  avatarTone?: "brand" | "amber" | "ink";
};

export async function createUser(input: CreateUserInput): Promise<UserRow> {
  const db = await getDb();
  const id = `u-${randomUUID()}`;
  const initials = buildInitials(input.name);
  try {
    const result = await db.query<UserRow>(
      `INSERT INTO users (
        id, email, phone, password_hash, name_fa, name_en,
        initials_fa, initials_en, roles, level, avatar_tone, rank_fa, rank_en
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
      [
        id,
        normalizeEmail(input.email),
        input.phone,
        input.passwordHash,
        input.name,
        input.name,
        initials.fa,
        initials.en,
        input.roles ?? ["buyer"],
        input.level ?? "basic",
        input.avatarTone ?? "brand",
        "عضو جامعه کدرا",
        "Kodra community member",
      ],
    );
    return result.rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) {
      const message = String((error as { constraint?: string }).constraint ?? "");
      if (message.includes("phone")) throw new DuplicateUserError("phone");
      throw new DuplicateUserError("email");
    }
    throw error;
  }
}

export class DuplicateUserError extends Error {
  field: "email" | "phone";
  constructor(field: "email" | "phone") {
    super(field === "phone" ? "این شماره موبایل قبلاً ثبت شده است." : "این ایمیل قبلاً ثبت شده است.");
    this.name = "DuplicateUserError";
    this.field = field;
  }
}

export async function emailOrPhoneExists(email: string, phone: string): Promise<{ email: boolean; phone: boolean }> {
  const db = await getDb();
  const result = await db.query<{ email_exists: boolean; phone_exists: boolean }>(
    `SELECT
       EXISTS (SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)) AS email_exists,
       EXISTS (SELECT 1 FROM users WHERE phone = $2) AS phone_exists`,
    [normalizeEmail(email), phone],
  );
  const row = result.rows[0];
  return { email: Boolean(row?.email_exists), phone: Boolean(row?.phone_exists) };
}

/* -------------------------------------------------------------------------- */
/*                                  Sessions                                  */
/* -------------------------------------------------------------------------- */

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type SessionRecord = {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
};

export async function createSession(
  userId: string,
  options: { remember?: boolean; ip?: string | null; userAgent?: string | null } = {},
): Promise<{ token: string; expiresAt: Date; maxAgeSeconds: number }> {
  const db = await getDb();
  const token = generateSessionToken();
  const maxAgeSeconds = options.remember ? SESSION_TTL_REMEMBER_SECONDS : SESSION_TTL_DEFAULT_SECONDS;
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);

  await db.query("DELETE FROM sessions WHERE expires_at < NOW()");
  await db.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      hashSessionToken(token),
      userId,
      expiresAt.toISOString(),
      options.ip?.slice(0, 80) ?? null,
      options.userAgent?.slice(0, 400) ?? null,
    ],
  );

  return { token, expiresAt, maxAgeSeconds };
}

export async function revokeSessionByToken(token: string | null | undefined): Promise<boolean> {
  if (!token) return false;
  const db = await getDb();
  const result = await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashSessionToken(token)]);
  return result.rowCount > 0;
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  const db = await getDb();
  await db.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
}

export async function findUserBySessionToken(token: string | null | undefined): Promise<User | null> {
  if (!token || token.length < 20 || token.length > 200) return null;
  const db = await getDb();
  const result = await db.query<UserRow>(
    `SELECT u.*
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW()
      LIMIT 1`,
    [hashSessionToken(token)],
  );
  const row = result.rows[0];
  return row ? mapUserRow(row) : null;
}

/** خواندن کاربر فعلی از کوکی نشست؛ فقط در Server Components و Route Handlers قابل استفاده است. */
export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return findUserBySessionToken(token);
}

export async function getCurrentSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value ?? null;
}

export function isSecureRequest(request: Request): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  maxAgeSeconds: number,
  secure: boolean,
): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(response: NextResponse, secure: boolean): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}
