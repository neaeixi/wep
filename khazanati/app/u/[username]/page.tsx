import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdmin } from "@/lib/supabase/admin";
import SendForm from "@/components/SendForm";
import ThemeToggle from "@/components/ThemeToggle";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: { username: string } };

function parse(raw: string) {
  try {
    return decodeURIComponent(raw).toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
}

async function getProfile(username: string) {
  const { data } = await createAdmin()
    .from("profiles")
    .select("id, username, display_name, bio, accepting")
    .eq("username", username)
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const profile = await getProfile(parse(params.username));
  if (!profile) return { title: "غير موجودة" };
  const name = profile.display_name || profile.username;
  return { title: `رسالة مجهولة لـ ${name}`, description: "اكتب رسالة مجهولة، بدون تسجيل." };
}

export default async function PublicPage({ params }: Params) {
  const profile = await getProfile(parse(params.username));
  if (!profile) notFound();

  const name = profile.display_name || profile.username;

  // نختار أعمدة محددة فقط: لا بصمات ولا بيانات خاصة
  const { data: posts } = await createAdmin()
    .from("anon_messages")
    .select("id, body, reply, created_at")
    .eq("owner_id", profile.id)
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 py-5">
      <header className="mb-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span>🔐</span> خزنتي
        </Link>
        <ThemeToggle />
      </header>

      <section className="mb-6 animate-rise text-center">
        <div className="mx-auto mb-3 grid h-20 w-20 place-items-center rounded-full bg-rose-soft text-3xl font-bold text-rose shadow-soft">
          {[...name][0]?.toUpperCase()}
        </div>
        <h1 className="text-2xl font-bold">{name}</h1>
        {profile.bio && <p className="mt-1 text-mute">{profile.bio}</p>}
        <p className="mt-3 text-lg">أرسل لي رسالة مجهولة 🤫</p>
      </section>

      {profile.accepting ? (
        <SendForm username={profile.username} displayName={name} />
      ) : (
        <div className="card p-6 text-center text-mute">
          <p className="text-4xl">🌙</p>
          <p className="mt-2">{name} أوقف استقبال الرسائل حالياً.</p>
        </div>
      )}

      {posts && posts.length > 0 && (
        <section className="mt-10 space-y-4">
          <h2 className="text-lg font-bold">💬 ردود منشورة</h2>
          {posts.map((p) => (
            <article key={p.id} className="card animate-rise space-y-3 p-4">
              <p className="whitespace-pre-wrap rounded-2xl bg-bg/70 p-3 leading-relaxed">{p.body}</p>
              {p.reply && (
                <p className="whitespace-pre-wrap rounded-2xl bg-rose-soft p-3 leading-relaxed">
                  <span className="mb-1 block text-xs font-medium text-mute">↩️ رد {name}</span>
                  {p.reply}
                </p>
              )}
              <p className="text-xs text-mute">{formatDate(p.created_at)}</p>
            </article>
          ))}
        </section>
      )}

      <footer className="mt-12 pb-6 text-center text-sm text-mute">
        <Link href="/signup" className="font-medium text-rose">
          اصنع صندوقك الخاص ←
        </Link>
      </footer>
    </div>
  );
}
