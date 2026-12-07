import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// رابط التفعيل من البريد يرجع هنا
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/vault`);
  }
  return NextResponse.redirect(`${origin}/login`);
}
