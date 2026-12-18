"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("كلمة السر لازم تكون 8 أحرف على الأقل");
      return;
    }
    if (password !== confirm) {
      setError("كلمتا السر غير متطابقتين");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        const m = error.message.toLowerCase();
        if (m.includes("different from the old")) setError("كلمة السر الجديدة لازم تختلف عن القديمة");
        else if (m.includes("session")) setError("انتهت الجلسة. اطلب رابط استعادة جديد.");
        else if (m.includes("password should be")) setError("كلمة السر قصيرة (8 أحرف على الأقل)");
        else setError("صار خطأ، حاول مرة ثانية");
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.push("/vault");
        router.refresh();
      }, 1500);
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
        <h1 className="text-xl font-bold">كلمة سر جديدة</h1>

        {done ? (
          <p className="rounded-xl bg-sage-soft px-3 py-2 text-sm">تم تغيير كلمة السر ✅ جاري تحويلك لخزنتك…</p>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="password">كلمة السر الجديدة</label>
              <input
                id="password"
                type="password"
                dir="ltr"
                className="input text-start"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="confirm">تأكيد كلمة السر</label>
              <input
                id="confirm"
                type="password"
                dir="ltr"
                className="input text-start"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">{error}</p>
            )}

            <button className="btn-primary w-full py-3 text-base" disabled={busy}>
              {busy ? "لحظة…" : "حفظ كلمة السر"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
