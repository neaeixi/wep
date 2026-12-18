import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/vault/:path*", "/inbox/:path*", "/settings/:path*", "/reset-password", "/login", "/signup"],
};
