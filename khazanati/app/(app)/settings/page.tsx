import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import SettingsClient from "@/components/SettingsClient";
import type { Profile } from "@/lib/types";

export const metadata: Metadata = { title: "الإعدادات" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, accepting")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/login");

  const { count } = await createAdmin()
    .from("blocks")
    .select("owner_id", { count: "exact", head: true })
    .eq("owner_id", user.id);

  return <SettingsClient profile={profile as Profile} email={user.email ?? ""} blockedCount={count ?? 0} />;
}
