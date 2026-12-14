"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { LoaderCircle, LogOut, Trash2 } from "lucide-react";
import { nameSchema, passwordSchema } from "@/lib/validation";

async function apiCall(method: "PATCH" | "DELETE", body: unknown) {
  const res = await fetch("/api/account", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  return {
    busy,
    error,
    notice,
    run: async (fn: () => Promise<string>) => {
      setBusy(true);
      setError("");
      setNotice("");
      try {
        setNotice(await fn());
      } catch (e) {
        setError(e instanceof TypeError ? "ارتباط با سرور برقرار نشد." : e instanceof Error ? e.message : "خطا");
      } finally {
        setBusy(false);
      }
    },
  };
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const a = useAction();
  const router = useRouter();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = nameSchema.safeParse(new FormData(e.currentTarget).get("name"));
    if (!v.success) {
      void a.run(async () => {
        throw new Error(v.error.issues[0].message);
      });
      return;
    }
    void a.run(async () => {
      await apiCall("PATCH", { action: "profile", name: v.data });
      router.refresh();
      return "نام شما به‌روزرسانی شد.";
    });
  };
  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <label>
        ایمیل
        <input value={email} dir="ltr" disabled readOnly />
      </label>
      <label>
        نام و نام خانوادگی
        <input name="name" defaultValue={name} maxLength={100} required autoComplete="name" />
      </label>
      {a.error && (
        <p className="form-error" role="alert">
          {a.error}
        </p>
      )}
      {a.notice && (
        <p className="form-notice" role="status">
          {a.notice}
        </p>
      )}
      <button type="submit" className="button primary" disabled={a.busy}>
        {a.busy ? <LoaderCircle className="spin" size={15} /> : "ذخیره تغییرات"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const a = useAction();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next = String(f.get("next") || "");
    void a.run(async () => {
      const v = passwordSchema.safeParse(next);
      if (!v.success) throw new Error(v.error.issues[0].message);
      if (next !== f.get("confirm")) throw new Error("تکرار گذرواژه با گذرواژه جدید یکسان نیست.");
      await apiCall("PATCH", { action: "password", current: f.get("current"), next });
      setTimeout(() => signOut({ redirectTo: "/login" }), 1200);
      return "گذرواژه تغییر کرد. برای امنیت، همه نشست‌ها بسته شد؛ دوباره وارد شوید.";
    });
  };
  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <label>
        گذرواژه فعلی
        <input name="current" type="password" dir="ltr" autoComplete="current-password" required maxLength={128} />
      </label>
      <label>
        گذرواژه جدید <span>(حداقل ۱۰ نویسه، حروف + عدد/نماد)</span>
        <input
          name="next"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={128}
        />
      </label>
      <label>
        تکرار گذرواژه جدید
        <input name="confirm" type="password" dir="ltr" autoComplete="new-password" required maxLength={128} />
      </label>
      {a.error && (
        <p className="form-error" role="alert">
          {a.error}
        </p>
      )}
      {a.notice && (
        <p className="form-notice" role="status">
          {a.notice}
        </p>
      )}
      <button type="submit" className="button primary" disabled={a.busy}>
        {a.busy ? <LoaderCircle className="spin" size={15} /> : "تغییر گذرواژه"}
      </button>
    </form>
  );
}

export function SessionsForm() {
  const a = useAction();
  const [confirm, setConfirm] = useState(false);
  const revoke = () => {
    void a.run(async () => {
      await apiCall("PATCH", { action: "revoke_sessions" });
      setTimeout(() => signOut({ redirectTo: "/login" }), 900);
      return "همه نشست‌ها باطل شدند. در حال انتقال به صفحه ورود…";
    });
  };
  return (
    <div className="form-stack">
      <p className="muted-copy">
        اگر روی دستگاه دیگری وارد شده‌اید یا به دسترسی مشکوک هستید، با این گزینه تمام نشست‌های فعال (از جمله همین
        مرورگر) فوراً نامعتبر می‌شوند.
      </p>
      {a.error && (
        <p className="form-error" role="alert">
          {a.error}
        </p>
      )}
      {a.notice && (
        <p className="form-notice" role="status">
          {a.notice}
        </p>
      )}
      {confirm ? (
        <div className="admin-confirm">
          <span>از همه دستگاه‌ها خارج شوید؟</span>
          <button type="button" className="button primary" disabled={a.busy} onClick={revoke}>
            {a.busy ? <LoaderCircle className="spin" size={14} /> : "تأیید خروج"}
          </button>
          <button type="button" className="button secondary" disabled={a.busy} onClick={() => setConfirm(false)}>
            انصراف
          </button>
        </div>
      ) : (
        <button type="button" className="button secondary" onClick={() => setConfirm(true)}>
          <LogOut size={15} />
          خروج از همه دستگاه‌ها
        </button>
      )}
    </div>
  );
}

export function DeleteAccountForm() {
  const a = useAction();
  const [open, setOpen] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") || "");
    void a.run(async () => {
      if (!password) throw new Error("گذرواژه فعلی را وارد کنید.");
      await apiCall("DELETE", { password });
      setTimeout(() => signOut({ redirectTo: "/" }), 900);
      return "حساب کاربری حذف شد. در حال خروج…";
    });
  };
  return (
    <div className="form-stack">
      <p className="muted-copy">
        با حذف حساب، اطلاعات ورود شما به‌طور دائم پاک می‌شود و پیوند مالکیت از درخواست‌های قبلی برداشته می‌شود. این
        عملیات بازگشت‌پذیر نیست.
      </p>
      {!open ? (
        <button type="button" className="button danger-btn" onClick={() => setOpen(true)}>
          <Trash2 size={15} />
          حذف حساب کاربری
        </button>
      ) : (
        <form className="form-stack" onSubmit={submit} noValidate>
          <label>
            برای تأیید، گذرواژه فعلی را وارد کنید
            <input name="password" type="password" dir="ltr" autoComplete="current-password" required maxLength={128} />
          </label>
          {a.error && (
            <p className="form-error" role="alert">
              {a.error}
            </p>
          )}
          {a.notice && (
            <p className="form-notice" role="status">
              {a.notice}
            </p>
          )}
          <div className="admin-confirm">
            <button type="submit" className="button danger-btn" disabled={a.busy}>
              {a.busy ? <LoaderCircle className="spin" size={14} /> : "حذف دائمی حساب"}
            </button>
            <button type="button" className="button secondary" disabled={a.busy} onClick={() => setOpen(false)}>
              انصراف
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
