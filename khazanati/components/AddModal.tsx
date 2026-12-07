"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import AudioPlayer from "./AudioPlayer";
import AudioRecorder from "./AudioRecorder";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, EMOTIONS, KINDS, MAX_FILE_BYTES } from "@/lib/constants";
import { compressImage } from "@/lib/image";
import { formatBytes, todayLocal } from "@/lib/utils";
import type { Kind } from "@/lib/types";

const CUSTOM = "__custom";

export default function AddModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState<Kind>("text");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sender, setSender] = useState("");
  const [date, setDate] = useState(todayLocal());
  const [category, setCategory] = useState<string>("love");
  const [custom, setCustom] = useState("");
  const [emotion, setEmotion] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [pinned, setPinned] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const [capsule, setCapsule] = useState(false);
  const [unlockAt, setUnlockAt] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // معاينة الملف (وتنظيف الرابط المؤقت)
  useEffect(() => {
    if (!file || kind === "file") {
      setPreview(null);
      return;
    }
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file, kind]);

  const pickFile = useCallback(
    async (f: File | undefined | null) => {
      if (!f) return;
      setError("");
      let next = f;
      if (kind === "image") {
        if (!f.type.startsWith("image/")) return setError("اختر ملف صورة");
        next = await compressImage(f);
      } else if (kind === "audio" && !f.type.startsWith("audio/")) {
        return setError("اختر ملفاً صوتياً");
      }
      if (next.size > MAX_FILE_BYTES) return setError("الملف كبير (الحد 25 ميغابايت)");
      setFile(next);
    },
    [kind]
  );

  function changeKind(k: Kind) {
    setKind(k);
    setFile(null);
    setError("");
  }

  async function save() {
    setError("");
    const finalCategory = category === CUSTOM ? custom.trim() : category;
    if (kind === "text" && !body.trim()) return setError("اكتب نص الرسالة");
    if (kind !== "text" && !file) return setError("اختر ملفاً أو سجّل صوتاً أولاً");
    if (category === CUSTOM && !finalCategory) return setError("اكتب اسم التصنيف المخصص");
    if (capsule) {
      if (!unlockAt) return setError("حدد تاريخ فتح الكبسولة");
      if (new Date(unlockAt + "T00:00:00").getTime() <= Date.now()) return setError("تاريخ الفتح لازم يكون في المستقبل");
    }

    setSaving(true);
    const supabase = createClient();
    let path: string | null = null;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("انتهت الجلسة، سجّل دخولك من جديد");

      if (kind !== "text" && file) {
        const ext = (file.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
        path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("vault")
          .upload(path, file, { contentType: file.type || undefined, upsert: false });
        if (upErr) throw new Error("تعذّر رفع الملف، حاول مرة ثانية");
      }

      const { error: insErr } = await supabase.from("vault_items").insert({
        kind,
        body: body.trim() || null,
        file_path: path,
        file_name: file?.name ?? null,
        file_size: file?.size ?? null,
        sender_name: sender.trim() || null,
        message_date: date || todayLocal(),
        category: finalCategory,
        emotion,
        note: note.trim() || null,
        pinned,
        favorite,
        unlock_at: capsule ? new Date(unlockAt + "T00:00:00").toISOString() : null,
      });
      if (insErr) {
        if (path) await supabase.storage.from("vault").remove([path]);
        throw new Error("تعذّر الحفظ، حاول مرة ثانية");
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "صار خطأ");
      setSaving(false);
    }
  }

  const accept = kind === "image" ? "image/*" : kind === "audio" ? "audio/*" : undefined;

  return (
    <Modal title="رسالة جديدة" onClose={onClose}>
      <div className="space-y-4">
        {/* نوع المحتوى */}
        <div className="grid grid-cols-4 gap-2">
          {KINDS.map((k) => (
            <button
              key={k.key}
              type="button"
              onClick={() => changeKind(k.key)}
              className={`flex flex-col items-center gap-1 rounded-2xl border py-2.5 text-sm transition active:scale-95 ${
                kind === k.key ? "border-rose bg-rose-soft font-bold" : "border-line hover:bg-line/40"
              }`}
            >
              <span className="text-xl">{k.emoji}</span>
              {k.label}
            </button>
          ))}
        </div>

        {/* المحتوى */}
        {kind === "text" ? (
          <textarea
            className="input min-h-32 resize-y leading-relaxed"
            placeholder="اكتب أو الصق الرسالة هنا…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            autoFocus
          />
        ) : (
          <div className="space-y-3">
            {kind === "audio" && !file && <AudioRecorder onChange={setFile} />}
            {kind === "audio" && file && preview && (
              <div className="space-y-2">
                <AudioPlayer src={preview} />
                <button type="button" onClick={() => setFile(null)} className="text-sm text-mute underline">
                  إزالة واختيار غيره
                </button>
              </div>
            )}

            {!(kind === "audio" && file) && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => inputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition ${
                  dragOver ? "border-rose bg-rose-soft" : "border-line hover:bg-line/30"
                }`}
              >
                {kind === "image" && file && preview ? (
                  <div className="space-y-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="معاينة" className="mx-auto max-h-56 rounded-xl object-contain" />
                    <p className="text-xs text-mute">{formatBytes(file.size)} · اضغط لتغيير الصورة</p>
                  </div>
                ) : kind === "file" && file ? (
                  <p>
                    📎 {file.name} <span className="text-xs text-mute">({formatBytes(file.size)})</span>
                  </p>
                ) : (
                  <p className="text-mute">
                    اسحب الملف وأفلته هنا، أو <span className="font-medium text-rose">اضغط للاختيار</span>
                    {kind === "audio" && <span className="block text-xs">أو سجّل صوتك مباشرة من الأعلى</span>}
                  </p>
                )}
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              hidden
              onChange={(e) => {
                pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <textarea
              className="input min-h-16 resize-y"
              placeholder="تعليق (اختياري)"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
        )}

        {/* المرسل والتاريخ */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">من (اختياري)</label>
            <input className="input" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="اسم المرسل" />
          </div>
          <div>
            <label className="label">تاريخ الرسالة</label>
            <input type="date" className="input" value={date} max={todayLocal()} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        {/* التصنيف */}
        <div>
          <label className="label">التصنيف</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`chip ${category === c.key ? "chip-on" : ""}`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCategory(CUSTOM)}
              className={`chip ${category === CUSTOM ? "chip-on" : ""}`}
            >
              ＋ مخصص
            </button>
          </div>
          {category === CUSTOM && (
            <input
              className="input mt-2"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="اسم التصنيف"
              maxLength={24}
            />
          )}
        </div>

        {/* المشاعر */}
        <div>
          <label className="label">كيف حسّيتك؟</label>
          <div className="flex flex-wrap gap-2">
            {EMOTIONS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmotion(emotion === em ? null : em)}
                className={`grid h-10 w-10 place-items-center rounded-full border text-xl transition active:scale-90 ${
                  emotion === em ? "border-rose bg-rose-soft" : "border-line hover:bg-line/40"
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        {/* الملاحظة */}
        <div>
          <label className="label">ليش هذي الرسالة تهمني؟ (اختياري)</label>
          <textarea
            className="input min-h-16 resize-y"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="اكتب لنفسك في المستقبل…"
          />
        </div>

        {/* خيارات */}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setPinned(!pinned)} className={`chip ${pinned ? "chip-on" : ""}`}>
            ⭐ تثبيت
          </button>
          <button type="button" onClick={() => setFavorite(!favorite)} className={`chip ${favorite ? "chip-on" : ""}`}>
            ❤️ مفضلة
          </button>
          <button type="button" onClick={() => setCapsule(!capsule)} className={`chip ${capsule ? "chip-on" : ""}`}>
            ⏳ كبسولة زمنية
          </button>
        </div>
        {capsule && (
          <div className="animate-fade rounded-2xl bg-sage-soft p-3">
            <label className="label">تنفتح الرسالة بتاريخ</label>
            <input
              type="date"
              className="input"
              value={unlockAt}
              min={new Date(Date.now() + 86400000).toLocaleDateString("en-CA")}
              onChange={(e) => setUnlockAt(e.target.value)}
            />
            <p className="mt-2 text-xs text-mute">ما تقدر تشوف محتواها قبل هذا التاريخ، تذكير جميل لنفسك 🤍</p>
          </div>
        )}

        {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">{error}</p>}

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={save} disabled={saving} className="btn-primary flex-1 py-3 text-base">
            {saving ? "جارٍ الحفظ…" : "احفظ في الخزنة"}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">إلغاء</button>
        </div>
      </div>
    </Modal>
  );
}
