import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AuthShell } from "@/components/auth-shell";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ساخت حساب", robots: { index: false } };
export default async function RegisterPage() {
  if ((await auth())?.user) redirect("/account");
  return <AuthShell initial="register" />;
}
