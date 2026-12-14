import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AuthShell } from "@/components/auth-shell";
import { safeRedirectPath } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ورود", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const destination = safeRedirectPath(next, "/account");
  if ((await auth())?.user) redirect(destination);
  return <AuthShell initial="login" nextPath={destination} />;
}
