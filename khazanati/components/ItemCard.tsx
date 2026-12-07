"use client";

import AudioPlayer from "./AudioPlayer";
import { categoryLabel } from "@/lib/constants";
import { daysUntil, formatBytes, formatDate } from "@/lib/utils";
import type { VaultItem } from "@/lib/types";

export default function ItemCard({ item, onOpen }: { item: VaultItem; onOpen: () => void }) {
  if (item.locked && item.unlock_at) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="card flex w-full animate-pop flex-col items-center gap-2 bg-sage-soft p-6 text-center transition hover:-translate-y-0.5 hover:shadow-pop"
      >
        <span className="text-4xl">🔒</span>
        <span className="font-bold">كبسولة زمنية</span>
        <span className="text-sm text-mute" suppressHydrationWarning>
          تنفتح بعد {daysUntil(item.unlock_at)} يوم · {formatDate(item.unlock_at)}
        </span>
      </button>
    );
  }

  return (
    <article
      onClick={onOpen}
      className="card animate-pop cursor-pointer space-y-3 p-4 transition hover:-translate-y-0.5 hover:shadow-pop"
    >
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="chip border-transparent bg-rose-soft">{categoryLabel(item.category)}</span>
        <span className="flex items-center gap-1.5 text-lg">
          {item.pinned && <span title="مثبتة">⭐</span>}
          {item.favorite && <span title="مفضلة">❤️</span>}
          {item.emotion && <span>{item.emotion}</span>}
        </span>
      </div>

      {item.kind === "image" && item.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.url} alt={item.body ?? "صورة"} loading="lazy" className="max-h-72 w-full rounded-2xl object-cover" />
      )}

      {item.kind === "audio" && item.url && <AudioPlayer src={item.url} />}

      {item.kind === "file" && (
        <div className="flex items-center gap-3 rounded-2xl bg-bg/70 p-3">
          <span className="text-2xl">📎</span>
          <div className="min-w-0">
            <p className="truncate font-medium">{item.file_name ?? "ملف"}</p>
            <p className="text-xs text-mute">{formatBytes(item.file_size)}</p>
          </div>
        </div>
      )}

      {item.body && (
        <p
          className={`whitespace-pre-wrap leading-relaxed ${
            item.kind === "text" ? "line-clamp-6 text-lg" : "line-clamp-3 text-base text-mute"
          }`}
        >
          {item.body}
        </p>
      )}

      {item.note && (
        <p className="line-clamp-2 rounded-xl bg-sage-soft px-3 py-2 text-sm italic">💭 {item.note}</p>
      )}

      <div className="flex items-center justify-between text-xs text-mute">
        <span>{item.sender_name ? `من: ${item.sender_name}` : ""}</span>
        <span>{formatDate(item.message_date)}</span>
      </div>
    </article>
  );
}
