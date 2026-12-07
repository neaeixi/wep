"use client";

import { useEffect, useRef, useState } from "react";
import AudioPlayer from "./AudioPlayer";

const MIMES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
const MAX_SECONDS = 300;

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  return MIMES.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}
const extFor = (mime: string) => (mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm");
const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

export default function AudioRecorder({ onChange }: { onChange: (f: File | null) => void }) {
  const [state, setState] = useState<"idle" | "rec" | "done">("idle");
  const [secs, setSecs] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  function stop() {
    if (timer.current) clearInterval(timer.current);
    const rec = recRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }

  async function start() {
    setError("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("متصفحك لا يدعم التسجيل الصوتي. جرّب رفع ملف صوتي بدلاً من ذلك.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = pickMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = rec.mimeType || mime || "audio/webm";
        const blob = new Blob(chunks.current, { type });
        const file = new File([blob], `تسجيل صوتي.${extFor(type)}`, { type });
        setUrl(URL.createObjectURL(blob));
        setState("done");
        onChange(file);
      };
      rec.start();
      recRef.current = rec;
      setSecs(0);
      setState("rec");
      const startedAt = Date.now();
      timer.current = setInterval(() => {
        const s = Math.floor((Date.now() - startedAt) / 1000);
        setSecs(s);
        if (s >= MAX_SECONDS) stop();
      }, 500);
    } catch {
      setError("ما قدرنا نوصل للمايكروفون. اسمح للموقع باستخدامه من إعدادات المتصفح.");
    }
  }

  function redo() {
    setUrl(null);
    setState("idle");
    setSecs(0);
    onChange(null);
  }

  if (state === "done" && url) {
    return (
      <div className="space-y-2">
        <AudioPlayer src={url} />
        <button type="button" onClick={redo} className="text-sm text-mute underline">
          إعادة التسجيل
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {state === "rec" ? (
        <button
          type="button"
          onClick={stop}
          className="flex w-full items-center justify-center gap-3 rounded-2xl border border-red-300/60 bg-red-500/10 py-3 text-red-600 dark:text-red-300"
        >
          <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
          <span dir="ltr" className="tabular-nums">{fmt(secs)}</span>
          <span>إيقاف التسجيل</span>
        </button>
      ) : (
        <button type="button" onClick={start} className="btn-soft w-full py-3">
          🎙️ ابدأ التسجيل
        </button>
      )}
      {error && <p className="text-sm text-red-600 dark:text-red-300">{error}</p>}
    </div>
  );
}
