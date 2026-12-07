import { NextResponse, type NextRequest } from "next/server";
import { createAdmin } from "@/lib/supabase/admin";
import { USERNAME_RE } from "@/lib/constants";

// يتحقق أن اسم المستخدم متاح قبل التسجيل
export async function GET(request: NextRequest) {
  const u = (request.nextUrl.searchParams.get("u") ?? "").trim().toLowerCase();
  if (!USERNAME_RE.test(u)) return NextResponse.json({ available: false });

  const admin = createAdmin();
  const { data } = await admin.from("profiles").select("id").eq("username", u).maybeSingle();
  return NextResponse.json({ available: !data });
}
