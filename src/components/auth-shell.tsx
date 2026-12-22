import Image from "next/image";
import { AuthForm } from "./auth-form";

export function AuthShell({
  initial,
  token,
  nextPath,
}: {
  initial?: "login" | "register" | "forgot";
  token?: string;
  nextPath?: string;
}) {
  return (
    <section className="auth-page grid-paper">
      <div className="auth-surface">
        <AuthForm key={initial} initial={initial} token={token} nextPath={nextPath} />
        <div className="auth-art">
          <Image width={390} height={390} src="/images/kara-module-render.avif" alt="ساختار لایه‌ای فناوری اونیکس" />
          <h2>زیرساخت همکاری</h2>
          <span className="mono" dir="ltr">
            kara / CLIENT WORKSPACE
          </span>
        </div>
      </div>
    </section>
  );
}
