import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import VaultClient from "@/components/VaultClient";
import type { VaultItem } from "@/lib/types";

export const metadata: Metadata = { title: "الخزنة" };
export const dynamic = "force-dynamic";

export default async function VaultPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase
    .from("vault_items")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const now = Date.now();
  const rows = data ?? [];

  // روابط موقّعة مؤقتة (ساعة) للملفات — ولا نرسل شيئاً من محتوى الكبسولات المقفلة
  const paths = rows
    .filter((r) => r.file_path && !(r.unlock_at && new Date(r.unlock_at).getTime() > now))
    .map((r) => r.file_path as string);
  const urlByPath = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("vault").createSignedUrls(paths, 3600);
    signed?.forEach((s) => {
      if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
    });
  }

  const items: VaultItem[] = rows.map((r) => {
    const locked = !!r.unlock_at && new Date(r.unlock_at).getTime() > now;
    if (locked) {
      return {
        ...r,
        body: null,
        note: null,
        sender_name: null,
        file_path: null,
        file_name: null,
        file_size: null,
        url: null,
        locked: true,
      } as VaultItem;
    }
    return { ...r, url: r.file_path ? urlByPath.get(r.file_path) ?? null : null, locked: false } as VaultItem;
  });

  return <VaultClient items={items} />;
}
