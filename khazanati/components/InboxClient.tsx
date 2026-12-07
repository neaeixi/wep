"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteMessage,
  markAllRead,
  reportAndBlock,
  saveReply,
  saveToVault,
  setPublic,
} from "@/app/actions";
import { timeAgo } from "@/lib/utils";
import type { ActionResult, AnonMessage } from "@/lib/types";

type Tab = "all" | "new" | "saved" | "public" | "reported";

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "new", label: "جديدة" },
  { key: "saved", label: "محفوظة" },
  { key: "public", label: "منشورة" },
  { key: "reported", label: "مُبلَّغ عنها" },
];

export default function InboxClient({
  messages,
  username,
}: {
  messages: AnonMessage[];
  username: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("all");
  const [link, setLink] = useState(`/u/${username}`);
  const [copied, setCopied] = useState(false);
  const [replyOpen, setReplyOpen] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [confirm, setConfirm] = useState<{ id: string; kind: "del" | "block" } | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  // نتذكر أيها كانت "جديدة" عند فتح الصفحة، حتى لو علّمناها مقروءة
  const newAtLoad = useRef(new Set(messages.filter((m) => m.status === "new").map((m) => m.id)));

  useEffect(() => {
    setLink(`${location.origin}/u/${username}`);
  }, [username]);

  useEffect(() => {
    if (newAtLoad.current.size === 0) return;
    const t = setTimeout(() => {
      markAllRead().then(() => router.refresh());
    }, 2500);
    return () => clearTimeout(t);
  }, [router]);

  function run(fn: () => Promise<ActionResult>, after?: () => void) {
    setError("");
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
      else after?.();
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "خزنتي", text: "أرسل لي رسالة مجهولة 🤫", url: link });
        return;
      } catch {}
    }
    copy();
  }

  const visible = messages.filter((m) => {
    if (tab === "reported") return m.reported;
    if (m.reported) return false;
    if (tab === "new") return newAtLoad.current.has(m.id) || m.status === "new";
    if (tab === "saved") return m.status === "saved";
    if (tab === "public") return m.is_public;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* رابطك */}
      <section className="card animate-rise space-y-3 bg-gradient-to-br from-rose-soft to-card p-5">
        <h1 className="text-lg font-bold">💌 صندوق المجهول</h1>
        <p className="text-sm text-mute">شارك رابطك (في ستوري أو بالبايو)، ويكتبون لك بدون تسجيل:</p>
        <div className="flex items-center gap-2">
          <input readOnly dir="ltr" value={link} className="input flex-1 py-2 text-start text-sm" onFocus={(e) => e.target.select()} />
          <button type="button" onClick={copy} className="btn-primary px-4">
            {copied ? "تم ✓" : "نسخ"}
          </button>
        </div>
        <button type="button" onClick={share} className="btn-soft w-full sm:w-auto">
          مشاركة الرابط ↗
        </button>
      </section>

      {/* التبويبات */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`chip ${tab === t.key ? "chip-on" : ""}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">{error}</p>}

      {visible.length === 0 ? (
        <div className="py-14 text-center text-mute">
          <p className="text-5xl">📭</p>
          <p className="mt-3">{messages.length === 0 ? "ما وصلتك رسائل بعد. شارك رابطك!" : "لا توجد رسائل هنا."}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((m) => {
            const isNew = newAtLoad.current.has(m.id);
            return (
              <article key={m.id} className={`card animate-rise space-y-3 p-4 ${m.reported ? "opacity-70" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="flex-1 whitespace-pre-wrap text-lg leading-relaxed">{m.body}</p>
                  {isNew && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-rose" title="جديدة" />}
                </div>

                {m.reply && (
                  <p className="whitespace-pre-wrap rounded-2xl bg-sage-soft p-3 text-sm">↩️ {m.reply}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
                  <span suppressHydrationWarning>{timeAgo(m.created_at)}</span>
                  {m.status === "saved" && <span className="chip px-2 py-0">💾 محفوظة</span>}
                  {m.is_public && <span className="chip px-2 py-0">🌐 منشورة</span>}
                  {m.reported && <span className="chip px-2 py-0">🚫 مُبلَّغ عنها</span>}
                </div>

                {!m.reported && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="btn-soft px-3 py-1.5"
                      disabled={pending || m.status === "saved"}
                      onClick={() => run(() => saveToVault(m.id))}
                    >
                      💾 حفظ في الخزنة
                    </button>
                    <button
                      className="btn-ghost px-3 py-1.5"
                      onClick={() => {
                        setReplyOpen(replyOpen === m.id ? null : m.id);
                        setReplyText(m.reply ?? "");
                      }}
                    >
                      ↩️ رد
                    </button>
                    <button
                      className="btn-ghost px-3 py-1.5"
                      disabled={pending}
                      onClick={() => run(() => setPublic(m.id, !m.is_public))}
                    >
                      🌐 {m.is_public ? "إلغاء النشر" : "نشر"}
                    </button>
                    <button className="btn-ghost px-3 py-1.5" onClick={() => setConfirm({ id: m.id, kind: "del" })}>
                      🗑 حذف
                    </button>
                    <button className="btn-ghost px-3 py-1.5" onClick={() => setConfirm({ id: m.id, kind: "block" })}>
                      🚫 إبلاغ وحظر
                    </button>
                  </div>
                )}

                {m.reported && (
                  <button className="btn-ghost px-3 py-1.5" onClick={() => setConfirm({ id: m.id, kind: "del" })}>
                    🗑 حذف نهائياً
                  </button>
                )}

                {confirm?.id === m.id && (
                  <div className="animate-fade flex flex-wrap items-center gap-2 rounded-2xl bg-bg/70 p-3 text-sm">
                    <span>
                      {confirm.kind === "del"
                        ? "حذف الرسالة نهائياً؟"
                        : "حظر هذا المرسل ومنعه من مراسلتك مجدداً؟"}
                    </span>
                    <button
                      className="btn-danger px-4 py-1.5"
                      disabled={pending}
                      onClick={() =>
                        run(
                          () => (confirm.kind === "del" ? deleteMessage(m.id) : reportAndBlock(m.id)),
                          () => setConfirm(null)
                        )
                      }
                    >
                      تأكيد
                    </button>
                    <button className="btn-ghost px-4 py-1.5" onClick={() => setConfirm(null)}>
                      تراجع
                    </button>
                  </div>
                )}

                {replyOpen === m.id && (
                  <div className="animate-fade space-y-2 rounded-2xl bg-bg/70 p-3">
                    <textarea
                      className="input min-h-20 resize-y"
                      placeholder="اكتب ردك…"
                      value={replyText}
                      maxLength={500}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="btn-primary px-4 py-1.5"
                        disabled={pending}
                        onClick={() => run(() => saveReply(m.id, replyText, m.is_public), () => setReplyOpen(null))}
                      >
                        حفظ الرد
                      </button>
                      <button
                        className="btn-soft px-4 py-1.5"
                        disabled={pending || !replyText.trim()}
                        onClick={() => run(() => saveReply(m.id, replyText, true), () => setReplyOpen(null))}
                      >
                        🌐 احفظ وانشر في صفحتي
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
