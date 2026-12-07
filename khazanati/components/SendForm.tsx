"use client";

import { useState } from "react";

export default function SendForm({ username, displayName }: { username: string; displayName: string }) {
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, body, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "تعذّر الإرسال، حاول مرة ثانية");
        setState("idle");
        return;
      }
      setBody("");
      setState("sent");
    } catch {
      setError("تعذّر الاتصال، تأكد من الإنترنت");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="card animate-pop p-8 text-center">
        <p className="animate-beat text-6xl">💌</p>
        <h2 className="mt-4 text-xl font-bold">وصلت رسالتك!</h2>
        <p className="mt-1 text-mute">{displayName} ما راح يعرف إنها منك 🤫</p>
        <button type="button" onClick={() => setState("idle")} className="btn-soft mt-5">
          أرسل رسالة ثانية
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card animate-rise space-y-3 p-4">
      <textarea
        className="input min-h-36 resize-none text-lg leading-relaxed"
        placeholder="اكتب رسالتك المجهولة هنا…"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={1000}
        required
      />
      {/* حقل مخفي للبوتات */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -start-[9999px] h-0 w-0 opacity-0"
      />
      {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-mute tabular-nums">{body.length}/1000</span>
        <button className="btn-primary px-8 py-3 text-base" disabled={state === "sending" || !body.trim()}>
          {state === "sending" ? "جارٍ الإرسال…" : "إرسال 🤫"}
        </button>
      </div>
      <p className="text-center text-xs text-mute">رسالتك مجهولة تماماً. كن لطيفاً 🤍</p>
    </form>
  );
}
