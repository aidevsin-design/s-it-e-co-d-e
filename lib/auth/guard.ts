import type { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "./users";
import { apiError } from "@/lib/http/api";
import type { User } from "@/lib/types";

export type AuthResult =
  | { user: User; error: null }
  | { user: null; error: NextResponse };

export async function requireUser(): Promise<AuthResult> {
  const user = await getCurrentUser();
  if (!user) return { user: null, error: apiError(401, "برای این عملیات باید وارد حساب کاربری شوید.") };
  return { user, error: null };
}

export async function requireAdmin(): Promise<AuthResult> {
  const user = await getCurrentUser();
  if (!user) return { user: null, error: apiError(401, "برای دسترسی به این بخش باید وارد حساب مدیر شوید.") };
  if (!isAdmin(user)) return { user: null, error: apiError(403, "شما اجازه دسترسی به این بخش را ندارید.") };
  return { user, error: null };
}
