/**
 * Pure URL/signature helpers for the myip.ms Whois integration.
 *
 * Security rules:
 * - Credentials never leave the server; this module only builds the outbound URL.
 * - The target is strictly validated as an IP or hostname before being embedded.
 * - MD5 is used only because the provider's signature scheme requires it; the
 *   signature is derived from the shared secret and is not stored by Kodra.
 */

import { createHash } from "node:crypto";
import net from "node:net";

export const MYIP_MS_API_BASE = "https://api.myip.ms";
export const MYIP_MS_QUERY = "whois";

export type MyipMsTargetResult =
  | { ok: true; value: string }
  | { ok: false; message: string };

const DOMAIN_RE =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export function parseWhoisTarget(raw: string): MyipMsTargetResult {
  const value = raw.trim().toLowerCase();
  if (!value) return { ok: false, message: "لطفاً یک دامنه یا IP وارد کنید." };
  if (value.length > 253) return { ok: false, message: "آدرس بیش از حد مجاز است." };
  if (net.isIP(value) !== 0) return { ok: true, value };
  if (DOMAIN_RE.test(value)) return { ok: true, value };
  return { ok: false, message: "قالب نام معتبر نیست؛ فقط دامنه یا IPv4/IPv6 مجاز است." };
}

/**
 * Provider timestamp format: gmdate("Ym-d_H:i:s") in UTC.
 * Example: 202612-29_12:34:56.
 */
export function buildMyipMsTimestamp(date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    "-",
    pad(date.getUTCDate()),
    "_",
    pad(date.getUTCHours()),
    ":",
    pad(date.getUTCMinutes()),
    ":",
    pad(date.getUTCSeconds()),
  ].join("");
}

export function buildMyipMsSignature(input: {
  apiUrl: string;
  query: string;
  apiId: string;
  apiKey: string;
  timestamp: string;
}): string {
  const apiUrl = input.apiUrl.replace(/\/+$/, "");
  const payload = `${apiUrl}/${input.query}/api_id/${input.apiId}/api_key/${input.apiKey}/timestamp/${input.timestamp}`;
  return createHash("md5").update(payload).digest("hex");
}

export type MyipMsWhoisRequest = {
  url: string;
  query: string;
  timestamp: string;
  signature: string;
};

export function buildMyipMsWhoisUrl(input: {
  apiId: string;
  apiKey: string;
  target: string;
  apiUrl?: string;
  date?: Date;
  asArray?: boolean;
}): MyipMsWhoisRequest {
  const apiUrl = (input.apiUrl ?? MYIP_MS_API_BASE).replace(/\/+$/, "");
  const target = input.target.trim().toLowerCase();
  const query = `${MYIP_MS_QUERY}/${target}`;
  const timestamp = buildMyipMsTimestamp(input.date);
  const signature = buildMyipMsSignature({
    apiUrl,
    query,
    apiId: input.apiId,
    apiKey: input.apiKey,
    timestamp,
  });
  const url =
    `${apiUrl}/${query}/api_id/${input.apiId}/api_key/${input.apiKey}` +
    `/signature/${signature}/timestamp/${timestamp}` +
    (input.asArray === false ? "" : "/asarray/yes");

  return { url, query, timestamp, signature };
}

export type MyipMsCredentials = {
  apiId: string;
  apiKey: string;
  apiUrl: string;
};

function credentialIsUsable(value: string): boolean {
  return value.length > 0 && !/[\s/?#]/.test(value);
}

/** Reads server-side credentials. Returns null when missing, malformed or not HTTPS. */
export function getMyipMsCredentials(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): MyipMsCredentials | null {
  const apiId = (env.MYIP_MS_API_ID ?? "").trim();
  const apiKey = (env.MYIP_MS_API_KEY ?? "").trim();
  if (!credentialIsUsable(apiId) || !credentialIsUsable(apiKey)) return null;

  const apiUrl = (env.MYIP_MS_API_BASE ?? MYIP_MS_API_BASE).trim().replace(/\/+$/, "");
  if (!apiUrl.startsWith("https://")) return null;

  return { apiId, apiKey, apiUrl };
}

export type MyipMsWhoisResult = {
  ok: true;
  target: string;
  query: string;
  asArray: boolean;
  data: unknown;
  cached: boolean;
  cachedAt: string | null;
  source: "myip.ms";
  fetchedAt: string;
};