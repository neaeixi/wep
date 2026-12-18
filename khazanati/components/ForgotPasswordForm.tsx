"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordForm() {
  const params = useSearchParams();
  const expired = params.get("error") === "expired";

  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    expired ? "الرابط منتهي أو غير صالح. اطلب رابطاً جديداً (وافتحه من نفس المتصفح)." : ""
  );
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) {
        const m = error.message.toLowerCase();
        if (m.includes("rate limit") || m.includes("seconds")) {
          setError("محاولات كثيرة، انتظر دقيقة ثم جرّب مرة ثانية");
        } else if (m.includes("valid email") || m.includes("invalid email")) {
          setError("البريد الإلكتروني غير صحيح");
        } else {
          setError("صار خطأ، حاول مرة ثانية");
        }
        return;
      }
      // رسالة موحّدة سواء البريد موجود أو لا (ما نكشف الحسابات)
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-2xl font-bold">
        <span className="animate-beat">🔐</span> خزنتي
      </Link>

      <form onSubmit={onSubmit} className="card animate-pop space-y-4 p-6">
        <h1 className="text-xl font-bold">نسيت كلمة السر؟</h1>

        {sent ? (
          <p className="rounded-xl bg-sage-soft px-3 py-2 text-sm">
            إذا كان البريد مسجّلاً عندنا، أرسلنا لك رابط لتعيين كلمة سر جديدة 💌
            <br />
            افتح الرسالة من نفس المتصفح (وتفقّد البريد المزعج لو ما وصلت).
          </p>
        ) : (
          <>
            <p className="text-sm text-mute">اكتب بريدك وبنرسل لك رابط لتعيين كلمة سر جديدة.</p>
            <div>
              <label className="label" htmlFor="email">البريد الإلكتروني</label>
              <input
                id="email"
                type="email"
                dir="ltr"
                className="input text-start"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">{error}</p>
            )}

            <button className="btn-primary w-full py-3 text-base" disabled={busy}>
              {busy ? "لحظة…" : "أرسل الرابط"}
            </button>
          </>
        )}

        <p className="text-center text-sm text-mute">
          <Link href="/login" className="font-medium text-rose">الرجوع لتسجيل الدخول</Link>
        </p>
      </form>
    </div>
  );
}
