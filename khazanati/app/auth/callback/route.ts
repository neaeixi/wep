import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// رابط التفعيل / استعادة كلمة السر من البريد يرجع هنا
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // نقبل مسارات داخلية فقط (حماية من open redirect)
  const nextParam = searchParams.get("next") ?? "/vault";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/vault";

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  // فشل الرابط (منتهي أو مفتوح من متصفح ثاني)
  if (next === "/reset-password") {
    return NextResponse.redirect(`${origin}/forgot-password?error=expired`);
  }
  return NextResponse.redirect(`${origin}/login`);
}
