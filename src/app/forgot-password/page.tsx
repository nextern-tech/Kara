import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
export const metadata: Metadata = { title: "بازیابی گذرواژه", robots: { index: false } };
export default function ForgotPasswordPage() {
  return <AuthShell initial="forgot" />;
}
