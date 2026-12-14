import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ApiError } from "./security";

// Server-component guard for /account/* pages; preserves safe return destination.
export async function requireSession(returnTo?: string) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login");
  }
  return session;
}

// Server-component guard shared by every /admin/* page.
export async function requireAdmin(returnTo = "/admin") {
  const session = await requireSession(returnTo);
  if (session.user.role !== "admin") redirect("/account");
  return session;
}

// API route guards with proper 401 vs 403 HTTP semantics.
export async function requireApiSession() {
  const session = await auth();
  if (!session?.user?.id) throw new ApiError(401, "ابتدا وارد حساب کاربری خود شوید.", "UNAUTHORIZED");
  return session;
}

export async function requireApiAdmin() {
  const session = await requireApiSession();
  if (session.user.role !== "admin") throw new ApiError(403, "دسترسی مدیریت لازم است.", "FORBIDDEN");
  return session;
}
