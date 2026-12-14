"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

export function RoleToggle({
  id,
  role,
  status,
  self,
}: {
  id: string;
  role: "member" | "admin";
  status: "active" | "suspended";
  self: boolean;
}) {
  const [pending, setPending] = useState<"role" | "status" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  if (self) return <span className="muted-note">حساب شما</span>;

  const nextRole = role === "admin" ? "member" : "admin";
  const nextStatus = status === "active" ? "suspended" : "active";

  async function apply(kind: "role" | "status") {
    setBusy(true);
    setError("");
    try {
      const payload = kind === "role" ? { role: nextRole } : { status: nextStatus };
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setPending(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="role-toggle">
      {pending ? (
        <>
          <button
            type="button"
            className={`button ${pending === "status" && nextStatus === "suspended" ? "danger-btn" : "primary"}`}
            disabled={busy}
            onClick={() => void apply(pending)}
          >
            {busy ? <LoaderCircle size={13} className="spin" /> : "تأیید"}
          </button>
          <button type="button" className="button secondary" disabled={busy} onClick={() => setPending(null)}>
            انصراف
          </button>
        </>
      ) : (
        <>
          <button type="button" className="button secondary" onClick={() => setPending("role")}>
            {nextRole === "admin" ? "ارتقا به مدیر" : "لغو دسترسی مدیر"}
          </button>
          <button type="button" className="button secondary" onClick={() => setPending("status")}>
            {nextStatus === "suspended" ? "تعلیق" : "فعال‌سازی"}
          </button>
        </>
      )}
      {error && (
        <small className="nl-err" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
