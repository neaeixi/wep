"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { USERNAME_RE } from "@/lib/constants";
import type { ActionResult } from "@/lib/types";

async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("unauthorized");
  return { supabase, user };
}

function refresh() {
  revalidatePath("/inbox");
  revalidatePath("/vault");
  revalidatePath("/settings");
}

const fail = (error: string): ActionResult => ({ ok: false, error });

export async function markAllRead(): Promise<ActionResult> {
  const { supabase } = await requireUser();
  await supabase.from("anon_messages").update({ status: "read" }).eq("status", "new");
  refresh();
  return { ok: true };
}

export async function saveToVault(id: string): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  const { data: msg } = await supabase
    .from("anon_messages")
    .select("id, body, status, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!msg) return fail("الرسالة غير موجودة");
  if (msg.status === "saved") return fail("هذي الرسالة محفوظة من قبل");

  const { error } = await supabase.from("vault_items").insert({
    user_id: user.id,
    kind: "text",
    body: msg.body,
    sender_name: "مجهول",
    category: "مجهول",
    emotion: "💌",
    message_date: new Date(msg.created_at).toLocaleDateString("en-CA"),
    source_anon_id: msg.id,
  });
  if (error) return fail("تعذّر الحفظ في الخزنة");

  await supabase.from("anon_messages").update({ status: "saved" }).eq("id", id);
  refresh();
  return { ok: true };
}

export async function saveReply(id: string, reply: string, publish: boolean): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const text = reply.trim();
  if (text.length > 500) return fail("الرد طويل (الحد 500 حرف)");
  const { error } = await supabase
    .from("anon_messages")
    .update({ reply: text || null, is_public: publish })
    .eq("id", id);
  if (error) return fail("تعذّر حفظ الرد");
  refresh();
  return { ok: true };
}

export async function setPublic(id: string, isPublic: boolean): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("anon_messages").update({ is_public: isPublic }).eq("id", id);
  if (error) return fail("تعذّر التحديث");
  refresh();
  return { ok: true };
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("anon_messages").delete().eq("id", id);
  if (error) return fail("تعذّر الحذف");
  refresh();
  return { ok: true };
}

/** إبلاغ + حظر جهاز المرسل. بصمة الجهاز لا تُعرض لصاحب الصندوق أبداً، فنقرأها هنا بصلاحيات السيرفر. */
export async function reportAndBlock(id: string): Promise<ActionResult> {
  const { supabase, user } = await requireUser();

  // نتأكد أولاً أن الرسالة فعلاً لهذا المستخدم (RLS)
  const { data: mine } = await supabase.from("anon_messages").select("id").eq("id", id).maybeSingle();
  if (!mine) return fail("الرسالة غير موجودة");

  const admin = createAdmin();
  const { data: row } = await admin
    .from("anon_messages")
    .select("device_hash, cookie_hash")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!row) return fail("الرسالة غير موجودة");

  await admin
    .from("blocks")
    .upsert({ owner_id: user.id, device_hash: row.device_hash, cookie_hash: row.cookie_hash });

  await supabase
    .from("anon_messages")
    .update({ reported: true, is_public: false, status: "read" })
    .eq("id", id);
  refresh();
  return { ok: true };
}

export async function clearBlocks(): Promise<ActionResult> {
  const { user } = await requireUser();
  await createAdmin().from("blocks").delete().eq("owner_id", user.id);
  refresh();
  return { ok: true };
}

export async function setAccepting(accepting: boolean): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("profiles").update({ accepting }).eq("id", user.id);
  if (error) return fail("تعذّر التحديث");
  refresh();
  return { ok: true };
}

export async function updateProfile(input: {
  username: string;
  display_name: string;
  bio: string;
}): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  const username = input.username.trim().toLowerCase();
  if (!USERNAME_RE.test(username)) {
    return fail("اسم المستخدم من 3 إلى 24 حرفاً: حروف عربية أو إنجليزية صغيرة، أرقام، أو _");
  }
  const { error } = await supabase
    .from("profiles")
    .update({
      username,
      display_name: input.display_name.trim().slice(0, 40) || null,
      bio: input.bio.trim().slice(0, 160) || null,
    })
    .eq("id", user.id);
  if (error) {
    if (error.code === "23505") return fail("اسم المستخدم محجوز، اختر اسماً ثانياً");
    return fail("تعذّر الحفظ");
  }
  refresh();
  return { ok: true };
}
