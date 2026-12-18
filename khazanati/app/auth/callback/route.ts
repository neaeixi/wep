import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// العنوان الحقيقي للموقع (خلف proxy مثل Render لا يصلح request.url)
function getOrigin(request: NextRequest) {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (host) return `${proto}://${host}`;
  return new URL(request.url).origin;
}

// رابط التفعيل / استعادة كلمة السر من البريد يرجع هنا
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = getOrigin(request);
  const code = searchParams.get("code");

  // نقبل مسارات داخلية فقط (حماية من open redirect)
  const nextParam = searchParams.get("next") ?? "/vault";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/vault";

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  // فشل الرابط (منتهي أو مستخدم أو مفتوح من متصفح ثاني)
  if (next === "/reset-password") {
    return NextResponse.redirect(`${origin}/forgot-password?error=expired`);
  }
  return NextResponse.redirect(`${origin}/login`);
}
