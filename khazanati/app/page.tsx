import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ThemeToggle from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

const FEATURES = [
  { emoji: "💗", title: "خزنة لكلامهم الحلو", text: "احفظ الرسائل والصور والتسجيلات الصوتية اللي تفرّحك، ورجّع لها وقت ما تحتاج." },
  { emoji: "🔒", title: "خاصة تماماً", text: "بياناتك لك وحدك. حتى قاعدة البيانات نفسها ترفض أي حساب غير حسابك." },
  { emoji: "💌", title: "صندوق المجهول", text: "رابط عام تشاركه، ويكتبون لك بدون تسجيل. تحفظ، تنشر، ترد، أو تحظر." },
  { emoji: "⏳", title: "كبسولة زمنية", text: "اقفل رسالة وتنفتح في التاريخ اللي تحدده." },
];

export default async function Home() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/vault");

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-5">
      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xl font-bold">
          <span className="animate-beat">🔐</span> خزنتي
        </span>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost">دخول</Link>
          <ThemeToggle />
        </div>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center py-14 text-center">
        <div className="mb-6 grid h-24 w-24 animate-pop place-items-center rounded-[2rem] bg-rose-soft text-5xl shadow-soft">
          🔐
        </div>
        <h1 className="animate-rise text-4xl font-bold leading-tight sm:text-5xl">
          مكان آمن لكل <span className="text-rose">كلمة حلوة</span> وصلتك
        </h1>
        <p className="mt-4 max-w-md animate-rise text-lg leading-relaxed text-mute [animation-delay:80ms]">
          خزنتي مساحة هادئة وخاصة تحفظ فيها رسائلك المفضّلة، وترجع لها كل ما احتجت تبتسم.
        </p>
        <div className="mt-8 flex animate-rise flex-wrap justify-center gap-3 [animation-delay:160ms]">
          <Link href="/signup" className="btn-primary px-8 py-3 text-base">ابدأ خزنتك</Link>
          <Link href="/login" className="btn-ghost px-8 py-3 text-base">عندي حساب</Link>
        </div>
      </section>

      <section className="grid gap-4 pb-10 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="card p-5">
            <div className="mb-2 text-3xl">{f.emoji}</div>
            <h3 className="mb-1 text-lg font-bold">{f.title}</h3>
            <p className="leading-relaxed text-mute">{f.text}</p>
          </div>
        ))}
      </section>

      <footer className="pb-4 text-center text-sm text-mute">صُنعت بحب 🤍</footer>
    </div>
  );
}
