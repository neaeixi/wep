"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { USERNAME_RE } from "@/lib/constants";

function translate(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "البريد أو كلمة السر غير صحيحة";
  if (m.includes("already registered")) return "هذا البريد مسجّل مسبقاً، جرّب تسجيل الدخول";
  if (m.includes("email not confirmed")) return "فعّل بريدك أولاً من الرسالة اللي وصلتك";
  if (m.includes("password should be")) return "كلمة السر قصيرة (8 أحرف على الأقل)";
  if (m.includes("rate limit")) return "محاولات كثيرة، انتظر قليلاً ثم جرّب";
  if (m.includes("valid email") || m.includes("invalid email")) return "البريد الإلكتروني غير صحيح";
  return "صار خطأ، حاول مرة ثانية";
}

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const isSignup = mode === "signup";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    const supabase = createClient();

    try {
      if (isSignup) {
        const uname = username.trim().toLowerCase();
        if (!USERNAME_RE.test(uname)) {
          setError("اسم المستخدم من 3 إلى 24 حرفاً: حروف عربية أو إنجليزية صغيرة، أرقام، أو _");
          return;
        }
        if (password.length < 8) {
          setError("كلمة السر لازم تكون 8 أحرف على الأقل");
          return;
        }
        const check = await fetch(`/api/username?u=${encodeURIComponent(uname)}`).then((r) => r.json());
        if (!check.available) {
          setError("اسم المستخدم محجوز، اختر اسماً ثانياً");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: uname },
            emailRedirectTo: `${location.origin}/auth/callback`,
          },
        });
        if (error) {
          setError(translate(error.message));
          return;
        }
        if (data.session) {
          router.push("/vault");
          router.refresh();
        } else {
          setInfo("أرسلنا لك رسالة تفعيل على بريدك. افتحها ثم ارجع لتسجيل الدخول 💌");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          setError(translate(error.message));
          return;
        }
        router.push("/vault");
        router.refresh();
      }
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
        <h1 className="text-xl font-bold">{isSignup ? "أنشئ خزنتك" : "أهلاً بعودتك"}</h1>

        {isSignup && (
          <div>
            <label className="label" htmlFor="username">اسم المستخدم (يظهر في رابطك العام)</label>
            <input
              id="username"
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="مثال: سارة"
              autoComplete="username"
              required
            />
          </div>
        )}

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

        <div>
          <label className="label" htmlFor="password">كلمة السر</label>
          <input
            id="password"
            type="password"
            dir="ltr"
            className="input text-start"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 8 : undefined}
            required
          />
          {!isSignup && (
            <div className="mt-2 text-end">
              <Link href="/forgot-password" className="text-sm font-medium text-rose">
                نسيت كلمة السر؟
              </Link>
            </div>
          )}
        </div>

        {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">{error}</p>}
        {info && <p className="rounded-xl bg-sage-soft px-3 py-2 text-sm">{info}</p>}

        <button className="btn-primary w-full py-3 text-base" disabled={busy}>
          {busy ? "لحظة…" : isSignup ? "إنشاء الحساب" : "دخول"}
        </button>

        <p className="text-center text-sm text-mute">
          {isSignup ? (
            <>عندك حساب؟ <Link href="/login" className="font-medium text-rose">سجّل دخولك</Link></>
          ) : (
            <>جديد هنا؟ <Link href="/signup" className="font-medium text-rose">أنشئ حساباً</Link></>
          )}
        </p>
      </form>
    </div>
  );
}
