"use client";
import { type FormEvent, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Kicker } from "./brand";
import { TrackButton } from "./controls";
import { loginSchema, passwordSchema, registerSchema } from "@/lib/validation";
import { safeRedirectPath } from "@/lib/format";

export function AuthForm({
  token,
  initial = "login",
  nextPath,
}: {
  token?: string;
  initial?: "login" | "register" | "forgot";
  nextPath?: string;
}) {
  const [resetToken] = useState(token);
  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">(token ? "reset" : initial);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const router = useRouter();
  const destination = safeRedirectPath(nextPath, "/account");

  // Strip the one-time reset token from the browser URL bar and history immediately.
  useEffect(() => {
    if (token && typeof window !== "undefined" && window.location.search.includes("reset=")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [token]);

  const change = (next: typeof mode) => {
    setMode(next);
    setError("");
    setNotice("");
    setVisible(false);
  };

  const title = {
    login: "ورود به حساب کاربری",
    register: "ساخت حساب اونیکس",
    forgot: "بازیابی گذرواژه",
    reset: "انتخاب گذرواژه تازه",
  }[mode];

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      if (mode === "forgot" || mode === "reset") {
        if (mode === "reset") {
          const parsed = passwordSchema.safeParse(fields.password);
          if (!parsed.success) throw new Error(parsed.error.issues[0].message);
        }
        const res = await fetch("/api/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "forgot"
              ? { action: "request", email: fields.email }
              : { action: "reset", token: resetToken, password: fields.password },
          ),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (mode === "reset") {
          setMode("login");
          router.replace("/login");
          setNotice("گذرواژه تغییر کرد. با گذرواژه تازه وارد شوید.");
        } else {
          setNotice("اگر حساب فعالی با این ایمیل وجود داشته باشد، پیوند بازیابی برای آن ارسال می‌شود.");
        }
      } else {
        const valid = (mode === "register" ? registerSchema : loginSchema).safeParse(fields);
        if (!valid.success) throw new Error(valid.error.issues[0].message);
        if (mode === "register") {
          const res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(valid.data),
          });
          const body = await res.json();
          if (!res.ok) throw new Error(body.error);
        }
        const result = await signIn("credentials", {
          email: fields.email,
          password: fields.password,
          redirect: false,
          redirectTo: destination,
        });
        if (!result || result.error) {
          if (mode === "register") setMode("login");
          throw new Error("ورود انجام نشد. ایمیل و گذرواژه را بررسی کنید یا در صورت تکرار، چند دقیقه دیگر تلاش کنید.");
        }
        router.replace(destination);
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "ارتباط با سرور برقرار نشد. دوباره تلاش کنید."
          : err instanceof Error
            ? err.message
            : "انجام درخواست ممکن نیست.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form">
      <Kicker>فضای همکاری اونیکس</Kicker>
      <h1>{title}</h1>
      <p>
        {mode === "forgot"
          ? "ایمیل حساب‌تان را برای دریافت پیوند بازیابی وارد کنید."
          : mode === "reset"
            ? "گذرواژه‌ای با حداقل ۱۰ نویسه (ترکیب حروف و عدد یا نماد) انتخاب کنید."
            : "درخواست‌های همکاری خود را در یک‌جا مدیریت و پیگیری کنید."}
      </p>
      {(mode === "login" || mode === "register") && (
        <div className="dialog-tabs">
          <button type="button" onClick={() => change("login")} className={mode === "login" ? "selected" : ""}>
            ورود
          </button>
          <button type="button" onClick={() => change("register")} className={mode === "register" ? "selected" : ""}>
            ساخت حساب
          </button>
        </div>
      )}
      <form className="form-stack" onSubmit={submit} key={mode} noValidate>
        {mode === "register" && (
          <>
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hp-field"
            />
            <label>
              نام و نام خانوادگی
              <input name="name" required autoComplete="name" minLength={2} maxLength={100} placeholder="نام شما" />
            </label>
          </>
        )}
        {mode !== "reset" && (
          <label>
            ایمیل
            <input
              name="email"
              dir="ltr"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="name@company.com"
            />
          </label>
        )}
        {mode !== "forgot" && (
          <label>
            گذرواژه
            <div className="password-wrap">
              <input
                name="password"
                dir="ltr"
                type={visible ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={mode === "login" ? 1 : 10}
                maxLength={128}
                placeholder={mode === "login" ? "••••••••••" : "حداقل ۱۰ نویسه (حروف + عدد/نماد)"}
              />
              <button
                type="button"
                aria-label={visible ? "پنهان کردن گذرواژه" : "نمایش گذرواژه"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>
        )}
        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div className="form-notice" role="status">
            {notice}
          </div>
        )}
        <button type="submit" className="button primary full" disabled={busy}>
          {busy ? (
            <LoaderCircle size={16} className="spin" />
          ) : (
            <>
              {mode === "login"
                ? "ورود به پنل"
                : mode === "register"
                  ? "ساخت حساب و ورود"
                  : mode === "forgot"
                    ? "ارسال پیوند بازیابی"
                    : "ذخیره گذرواژه تازه"}
              <ArrowLeft size={16} />
            </>
          )}
        </button>
      </form>
      <div className="auth-links">
        {mode === "login" ? (
          <button type="button" onClick={() => change("forgot")}>
            گذرواژه را فراموش کرده‌ام
          </button>
        ) : (
          <button type="button" onClick={() => change("login")}>
            بازگشت به ورود
          </button>
        )}
        <TrackButton />
      </div>
    </div>
  );
}
