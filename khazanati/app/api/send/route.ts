import { NextResponse, type NextRequest } from "next/server";
import { createHash, randomUUID } from "crypto";
import { createAdmin } from "@/lib/supabase/admin";
import { checkMessage } from "@/lib/moderation";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

const HOURLY_LIMIT_PER_OWNER = 3; // رسائل لنفس الجهاز لنفس الصاحب في الساعة
const DAILY_LIMIT_TOTAL = 20; // رسائل لنفس الجهاز لكل الأصحاب في اليوم

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const username = String(json?.username ?? "").trim().toLowerCase();
  const body = String(json?.body ?? "").trim();

  // مصيدة للبوتات: حقل مخفي لا يعبّئه إلا آلي
  if (json?.website) return NextResponse.json({ ok: true });

  const mod = checkMessage(body);
  if (!mod.ok) return NextResponse.json({ error: mod.reason }, { status: 400 });

  const admin = createAdmin();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, accepting")
    .eq("username", username)
    .maybeSingle();

  if (!profile) return NextResponse.json({ error: "الصفحة غير موجودة" }, { status: 404 });
  if (!profile.accepting) {
    return NextResponse.json({ error: "صاحب الصفحة أوقف استقبال الرسائل حالياً" }, { status: 403 });
  }

  // بصمة الجهاز: مشفّرة بملح سري، ولا يمكن عكسها لمعرفة المرسل
  const salt = process.env.ANON_SALT ?? "khazanati";
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "0.0.0.0";
  const ua = req.headers.get("user-agent") ?? "";
  const deviceHash = sha(`${salt}|ip|${ip}|${ua}`);

  let cookieId = req.cookies.get("kz_did")?.value;
  const isNewCookie = !cookieId;
  if (!cookieId) cookieId = randomUUID();
  const cookieHash = sha(`${salt}|cookie|${cookieId}`);

  const finish = (res: NextResponse) => {
    if (isNewCookie) {
      res.cookies.set("kz_did", cookieId!, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
      });
    }
    return res;
  };

  const sameDevice = `device_hash.eq.${deviceHash},cookie_hash.eq.${cookieHash}`;

  // محظور؟ نردّ بنجاح صوري حتى لا يعرف المرسل أنه محظور
  const { count: blocked } = await admin
    .from("blocks")
    .select("owner_id", { count: "exact", head: true })
    .eq("owner_id", profile.id)
    .or(sameDevice);
  if (blocked) return finish(NextResponse.json({ ok: true }));

  // تحديد المعدّل
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const dayAgo = new Date(Date.now() - 86400_000).toISOString();

  const { count: hourly } = await admin
    .from("anon_messages")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", profile.id)
    .gte("created_at", hourAgo)
    .or(sameDevice);
  if ((hourly ?? 0) >= HOURLY_LIMIT_PER_OWNER) {
    return finish(NextResponse.json({ error: "أرسلت رسائل كثيرة لهذا الشخص، جرّب بعد قليل" }, { status: 429 }));
  }

  const { count: daily } = await admin
    .from("anon_messages")
    .select("id", { count: "exact", head: true })
    .gte("created_at", dayAgo)
    .or(sameDevice);
  if ((daily ?? 0) >= DAILY_LIMIT_TOTAL) {
    return finish(NextResponse.json({ error: "وصلت للحد اليومي للرسائل، جرّب بكرة" }, { status: 429 }));
  }

  const { error } = await admin.from("anon_messages").insert({
    owner_id: profile.id,
    body,
    device_hash: deviceHash,
    cookie_hash: cookieHash,
  });
  if (error) return finish(NextResponse.json({ error: "تعذّر الإرسال، حاول مرة ثانية" }, { status: 500 }));

  return finish(NextResponse.json({ ok: true }));
}
