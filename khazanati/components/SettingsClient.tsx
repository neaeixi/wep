"use client";

import { useState, useTransition } from "react";
import { clearBlocks, setAccepting, updateProfile } from "@/app/actions";
import ThemeToggle from "./ThemeToggle";
import type { ActionResult, Profile } from "@/lib/types";

export default function SettingsClient({
  profile,
  email,
  blockedCount,
}: {
  profile: Profile;
  email: string;
  blockedCount: number;
}) {
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function run(fn: () => Promise<ActionResult>, okText: string) {
    setMsg(null);
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error });
    });
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">الإعدادات</h1>

      <section className="card space-y-4 p-5">
        <h2 className="font-bold">الملف العام</h2>
        <div>
          <label className="label">الاسم الظاهر</label>
          <input className="input" value={displayName} maxLength={40} onChange={(e) => setDisplayName(e.target.value)} />
        </div>
        <div>
          <label className="label">اسم المستخدم (رابطك: /u/{username || "…"})</label>
          <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} />
          <p className="mt-1 text-xs text-mute">تغيير الاسم يغيّر رابطك العام، والرابط القديم يتوقف.</p>
        </div>
        <div>
          <label className="label">نبذة قصيرة</label>
          <textarea className="input min-h-20 resize-none" value={bio} maxLength={160} onChange={(e) => setBio(e.target.value)} />
        </div>
        <button
          className="btn-primary"
          disabled={pending}
          onClick={() =>
            run(() => updateProfile({ username, display_name: displayName, bio }), "تم حفظ الملف الشخصي ✓")
          }
        >
          حفظ
        </button>
        {msg && (
          <p className={`text-sm ${msg.ok ? "text-sage" : "text-red-600 dark:text-red-300"}`}>{msg.text}</p>
        )}
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-bold">صندوق المجهول</h2>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span>
            استقبال الرسائل
            <span className="block text-xs text-mute">أوقفه لو تبي راحة، وصفحتك تبقى ظاهرة بدون إمكانية الإرسال.</span>
          </span>
          <input
            type="checkbox"
            className="h-6 w-11 cursor-pointer accent-[rgb(var(--rose))]"
            defaultChecked={profile.accepting}
            onChange={(e) => run(() => setAccepting(e.target.checked), e.target.checked ? "الاستقبال مفعّل ✓" : "تم إيقاف الاستقبال ✓")}
          />
        </label>
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <span>
            الأجهزة المحظورة: <b>{blockedCount}</b>
          </span>
          {blockedCount > 0 && (
            <button className="btn-ghost px-4 py-1.5" disabled={pending} onClick={() => run(() => clearBlocks(), "تم إلغاء كل الحظر ✓")}>
              إلغاء الحظر عن الجميع
            </button>
          )}
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-bold">المظهر</h2>
        <ThemeToggle withLabel />
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-bold">الحساب</h2>
        <p dir="ltr" className="text-start text-sm text-mute">{email}</p>
        <form action="/auth/signout" method="post">
          <button className="btn-ghost">تسجيل الخروج</button>
        </form>
      </section>
    </div>
  );
}
