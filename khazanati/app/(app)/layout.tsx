import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavLinks from "@/components/NavLinks";
import ThemeToggle from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { count } = await supabase
    .from("anon_messages")
    .select("id", { count: "exact", head: true })
    .eq("status", "new")
    .eq("reported", false);

  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-4 pb-28 md:pb-12">
      <header className="sticky top-0 z-30 -mx-4 mb-5 flex items-center justify-between bg-bg/85 px-4 py-3 backdrop-blur">
        <Link href="/vault" className="flex items-center gap-2 text-xl font-bold">
          <span className="animate-beat">🔐</span> خزنتي
        </Link>
        <NavLinks variant="top" newCount={count ?? 0} />
        <ThemeToggle />
      </header>
      <main>{children}</main>
      <NavLinks variant="bottom" newCount={count ?? 0} />
    </div>
  );
}
