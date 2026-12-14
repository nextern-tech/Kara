"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";

export function SubscriberDelete({ email }: { email: string }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/subscribers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setConfirm(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حذف انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="role-toggle">
      {confirm ? (
        <>
          <button type="button" className="button danger-btn" disabled={busy} onClick={() => void remove()}>
            {busy ? <LoaderCircle size={13} className="spin" /> : "تأیید حذف"}
          </button>
          <button type="button" className="button secondary" disabled={busy} onClick={() => setConfirm(false)}>
            انصراف
          </button>
        </>
      ) : (
        <button type="button" className="button secondary" onClick={() => setConfirm(true)}>
          <Trash2 size={13} />
          حذف
        </button>
      )}
      {error && (
        <small className="nl-err" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
