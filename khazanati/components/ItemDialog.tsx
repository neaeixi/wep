"use client";

import { useState } from "react";
import Modal from "./Modal";
import AudioPlayer from "./AudioPlayer";
import { createClient } from "@/lib/supabase/client";
import { categoryLabel } from "@/lib/constants";
import { daysUntil, formatBytes, formatDate } from "@/lib/utils";
import type { VaultItem } from "@/lib/types";

export default function ItemDialog({
  item,
  onClose,
  onChanged,
}: {
  item: VaultItem;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [error, setError] = useState("");

  async function patch(values: Partial<Pick<VaultItem, "pinned" | "favorite">>) {
    setBusy(true);
    setError("");
    const { error } = await createClient().from("vault_items").update(values).eq("id", item.id);
    setBusy(false);
    if (error) setError("تعذّر التحديث");
    else onChanged();
  }

  async function remove() {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error } = await supabase.from("vault_items").delete().eq("id", item.id);
    if (error) {
      setBusy(false);
      setError("تعذّر الحذف");
      return;
    }
    if (item.file_path) await supabase.storage.from("vault").remove([item.file_path]);
    onChanged();
    onClose();
  }

  return (
    <Modal title={item.locked ? "كبسولة زمنية 🔒" : categoryLabel(item.category)} onClose={onClose}>
      <div className="space-y-4">
        {item.locked && item.unlock_at ? (
          <div className="rounded-2xl bg-sage-soft p-6 text-center">
            <p className="text-5xl">🔒</p>
            <p className="mt-3 font-bold">هذي الرسالة مقفلة</p>
            <p className="mt-1 text-sm text-mute" suppressHydrationWarning>
              تنفتح بتاريخ {formatDate(item.unlock_at)} (بعد {daysUntil(item.unlock_at)} يوم)
            </p>
          </div>
        ) : (
          <>
            {item.emotion && <p className="text-4xl">{item.emotion}</p>}

            {item.kind === "image" && item.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.url} alt="" className="max-h-[60dvh] w-full rounded-2xl object-contain" />
            )}
            {item.kind === "audio" && item.url && <AudioPlayer src={item.url} />}
            {item.kind === "file" && item.url && (
              <a
                href={item.url}
                download={item.file_name ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-2xl bg-bg/70 p-4 transition hover:bg-line/40"
              >
                <span className="text-3xl">📎</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.file_name ?? "ملف"}</span>
                  <span className="text-xs text-mute">{formatBytes(item.file_size)} · اضغط للتنزيل</span>
                </span>
              </a>
            )}

            {item.body && <p className="whitespace-pre-wrap text-lg leading-loose">{item.body}</p>}

            {item.note && (
              <div className="rounded-2xl bg-sage-soft p-3">
                <p className="mb-1 text-xs text-mute">ليش تهمني</p>
                <p className="whitespace-pre-wrap">{item.note}</p>
              </div>
            )}

            <p className="text-sm text-mute">
              {item.sender_name ? `من ${item.sender_name} · ` : ""}
              {formatDate(item.message_date)}
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => patch({ pinned: !item.pinned })}
                className={`chip ${item.pinned ? "chip-on" : ""}`}
              >
                ⭐ {item.pinned ? "مثبتة" : "تثبيت"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => patch({ favorite: !item.favorite })}
                className={`chip ${item.favorite ? "chip-on" : ""}`}
              >
                ❤️ {item.favorite ? "في المفضلة" : "للمفضلة"}
              </button>
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-600 dark:text-red-300">{error}</p>}

        <div className="flex items-center justify-between border-t border-line pt-3">
          {confirmDel ? (
            <div className="flex items-center gap-2">
              <span className="text-sm">متأكد؟</span>
              <button type="button" disabled={busy} onClick={remove} className="btn-danger px-4 py-1.5">
                نعم، احذف
              </button>
              <button type="button" onClick={() => setConfirmDel(false)} className="btn-ghost px-4 py-1.5">
                لا
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDel(true)} className="text-sm text-mute hover:text-red-500">
              🗑 حذف
            </button>
          )}
          <button type="button" onClick={onClose} className="btn-soft">إغلاق</button>
        </div>
      </div>
    </Modal>
  );
}
