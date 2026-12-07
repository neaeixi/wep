"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AddModal from "./AddModal";
import ItemCard from "./ItemCard";
import ItemDialog from "./ItemDialog";
import { CATEGORIES, KINDS, categoryLabel } from "@/lib/constants";
import { formatMonth, hashString } from "@/lib/utils";
import type { VaultItem } from "@/lib/types";

export default function VaultClient({ items }: { items: VaultItem[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [kind, setKind] = useState("all");
  const [month, setMonth] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [daily, setDaily] = useState<VaultItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(CATEGORIES.map((c) => c.key));
    items.forEach((i) => set.add(i.category));
    return [...set];
  }, [items]);

  const months = useMemo(
    () => [...new Set(items.map((i) => i.message_date.slice(0, 7)))].sort().reverse(),
    [items]
  );

  // رسالة اليوم: ثابتة طوال اليوم (نحفظ اختيار اليوم في المتصفح)
  useEffect(() => {
    const pool = items.filter((i) => !i.locked);
    if (!pool.length) {
      setDaily(null);
      return;
    }
    const today = new Date().toLocaleDateString("en-CA");
    try {
      const saved = JSON.parse(localStorage.getItem("kz_daily") ?? "null");
      if (saved?.date === today) {
        const found = pool.find((i) => i.id === saved.id);
        if (found) {
          setDaily(found);
          return;
        }
      }
    } catch {}
    const pick = pool[hashString(today + pool.length) % pool.length];
    setDaily(pick);
    try {
      localStorage.setItem("kz_daily", JSON.stringify({ date: today, id: pick.id }));
    } catch {}
  }, [items]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => {
        if (cat !== "all" && i.category !== cat) return false;
        if (kind !== "all" && i.kind !== kind) return false;
        if (month !== "all" && i.message_date.slice(0, 7) !== month) return false;
        if (favOnly && !i.favorite) return false;
        if (q) {
          if (i.locked) return false;
          const hay = [i.body, i.sender_name, i.note, i.file_name, i.category].filter(Boolean).join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) ||
          b.message_date.localeCompare(a.message_date) ||
          b.created_at.localeCompare(a.created_at)
      );
  }, [items, query, cat, kind, month, favOnly]);

  const open = items.find((i) => i.id === openId) ?? null;
  const filtering = query || cat !== "all" || kind !== "all" || month !== "all" || favOnly;

  return (
    <div className="space-y-5">
      {/* رسالة اليوم */}
      {daily && (
        <section
          onClick={() => setOpenId(daily.id)}
          className="card animate-rise cursor-pointer overflow-hidden bg-gradient-to-br from-rose-soft to-card p-5 transition hover:shadow-pop"
        >
          <p className="mb-2 text-sm font-medium text-mute">✨ رسالة اليوم</p>
          <p className="line-clamp-4 whitespace-pre-wrap text-xl leading-relaxed">
            {daily.body ?? (daily.kind === "image" ? "🖼️ صورة" : daily.kind === "audio" ? "🎙️ رسالة صوتية" : `📎 ${daily.file_name ?? "ملف"}`)}
          </p>
          {daily.sender_name && <p className="mt-2 text-sm text-mute">— {daily.sender_name}</p>}
        </section>
      )}

      {/* البحث والفلاتر */}
      {items.length > 0 && (
        <section className="space-y-3">
          <input
            type="search"
            className="input"
            placeholder="🔎 ابحث في خزنتك…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <button className={`chip ${cat === "all" ? "chip-on" : ""}`} onClick={() => setCat("all")}>
              الكل
            </button>
            {categories.map((c) => (
              <button key={c} className={`chip ${cat === c ? "chip-on" : ""}`} onClick={() => setCat(c)}>
                {categoryLabel(c)}
              </button>
            ))}
            <button className={`chip ${favOnly ? "chip-on" : ""}`} onClick={() => setFavOnly(!favOnly)}>
              ❤️ المفضلة
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select className="input py-2.5" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">كل الأنواع</option>
              {KINDS.map((k) => (
                <option key={k.key} value={k.key}>
                  {k.emoji} {k.label}
                </option>
              ))}
            </select>
            <select className="input py-2.5" value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="all">كل التواريخ</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {formatMonth(m)}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      {/* الشبكة */}
      {items.length === 0 ? (
        <div className="card mx-auto mt-6 max-w-sm animate-pop p-8 text-center">
          <p className="text-6xl">🫶</p>
          <h2 className="mt-4 text-xl font-bold">خزنتك فاضية… لسا</h2>
          <p className="mt-2 leading-relaxed text-mute">
            اضغط زر <span className="font-bold text-rose">+</span> وأضف أول رسالة حلوة وصلتك.
          </p>
        </div>
      ) : list.length === 0 ? (
        <p className="py-12 text-center text-mute">ما لقينا شيء يطابق بحثك 🔍</p>
      ) : (
        <>
          {filtering && <p className="text-sm text-mute">{list.length} نتيجة</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((item) => (
              <ItemCard key={item.id} item={item} onOpen={() => setOpenId(item.id)} />
            ))}
          </div>
        </>
      )}

      {/* زر الإضافة العائم */}
      <button
        type="button"
        onClick={() => setAdding(true)}
        aria-label="إضافة رسالة"
        className="fixed bottom-24 start-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-rose text-3xl leading-none text-white shadow-pop transition hover:scale-105 active:scale-95 md:bottom-8"
      >
        +
      </button>

      {adding && (
        <AddModal
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            router.refresh();
          }}
        />
      )}
      {open && <ItemDialog item={open} onClose={() => setOpenId(null)} onChanged={() => router.refresh()} />}
    </div>
  );
}
