import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import InboxClient from "@/components/InboxClient";
import type { AnonMessage } from "@/lib/types";

export const metadata: Metadata = { title: "صندوق المجهول" };
export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", user.id).single();

  // أعمدة محددة: صلاحيات القاعدة تمنع قراءة بصمة المرسل أصلاً
  const { data } = await supabase
    .from("anon_messages")
    .select("id, body, status, reply, is_public, reported, created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(300);

  return <InboxClient messages={(data ?? []) as AnonMessage[]} username={profile?.username ?? ""} />;
}
