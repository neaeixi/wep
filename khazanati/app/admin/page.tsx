import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const COOKIE_NAME = "khazanati_admin_session";
const SESSION_VALUE = "khazanati-admin-session-v1";

const KIND_LABELS: Record<string, string> = {
  text: "نص",
  image: "صورة",
  audio: "صوتية",
  file: "ملف",
};

function sessionSignature() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(SESSION_VALUE).digest("hex");
}

function isAdminSessionValid() {
  const expected = sessionSignature();
  const actual = cookies().get(COOKIE_NAME)?.value;
  if (!expected || !actual) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function loginAdmin(formData: FormData) {
  "use server";

  const submitted = String(formData.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!expected || !secret) {
    redirect("/admin?error=config");
  }

  const a = Buffer.from(expected);
  const b = Buffer.from(submitted);
  const valid = a.length === b.length && timingSafeEqual(a, b);
  if (!valid) redirect("/admin?error=invalid");

  const signature = createHmac("sha256", secret).update(SESSION_VALUE).digest("hex");
  cookies().set(COOKIE_NAME, signature, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect("/admin");
}

async function logoutAdmin() {
  "use server";
  cookies().delete(COOKIE_NAME);
  redirect("/admin");
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  if (!isAdminSessionValid()) {
    const configMissing = !process.env.ADMIN_PASSWORD || !process.env.ADMIN_SESSION_SECRET;
    return (
      <main dir="rtl" className="mx-auto flex min-h-dvh max-w-md items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-line bg-card p-6 shadow-sm">
          <div className="mb-5 text-3xl">🔐</div>
          <h1 className="text-2xl font-bold">لوحة إدارة خزنتي</h1>
          <p className="mt-2 text-sm text-mute">هذه الصفحة مخصصة للإدارة فقط. سجّل الدخول للمتابعة.</p>
          {configMissing ? (
            <p className="mt-5 rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
              إعدادات الإدارة غير مكتملة. أضف ADMIN_PASSWORD و ADMIN_SESSION_SECRET في متغيرات البيئة على السيرفر.
            </p>
          ) : null}
          {searchParams?.error === "invalid" ? (
            <p className="mt-5 rounded-xl bg-red-500/10 p-3 text-sm text-red-600">كلمة المرور غير صحيحة.</p>
          ) : null}
          <form action={loginAdmin} className="mt-6 space-y-4">
            <label className="block text-sm font-medium" htmlFor="admin-password">كلمة مرور الإدارة</label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-line bg-bg px-4 py-3 outline-none focus:ring-2 focus:ring-rose"
              placeholder="أدخل كلمة المرور"
            />
            <button
              type="submit"
              disabled={configMissing}
              className="w-full rounded-xl bg-rose px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              دخول لوحة الإدارة
            </button>
          </form>
          <a href="/login" className="mt-5 inline-block text-sm text-mute underline">العودة لتسجيل الدخول</a>
        </div>
      </main>
    );
  }

  const admin = createAdmin();
  const allUsers: Array<{ id: string; email?: string; created_at?: string }> = [];
  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw new Error("تعذّر تحميل الحسابات من Supabase");
    const batch = data.users ?? [];
    allUsers.push(...batch.map((user) => ({
      id: user.id,
      email: user.email ?? "",
      created_at: user.created_at,
    })));
    if (batch.length < 100) break;
    page += 1;
  }

  const { data: profiles } = await admin
    .from("profiles")
    .select("id, username, display_name");
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const emailById = new Map(allUsers.map((user) => [user.id, user.email ?? ""]));

  // آخر الرسائل المحفوظة في الخزنة للحسابات
  const { data: savedVaultItems, error: vaultError } = await admin
    .from("vault_items")
    .select("id, user_id, kind, body, file_name, sender_name, message_date, category, emotion, note, pinned, favorite, unlock_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (vaultError) throw new Error("تعذّر تحميل الرسائل المحفوظة للخزنة");

  // رسائل صندوق المجهول الواردة لجميع الحسابات — لا نعرض بصمات المرسلين أو بياناتهم التقنية.
  const { data: inboxMessages, error: inboxError } = await admin
    .from("anon_messages")
    .select("id, owner_id, body, status, is_public, reported, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (inboxError) throw new Error("تعذّر تحميل رسائل الحسابات");

  const now = Date.now();

  return (
    <main dir="rtl" className="mx-auto min-h-dvh max-w-6xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-mute">خزنتي / الإدارة</p>
          <h1 className="mt-1 text-3xl font-bold">الحسابات المسجلة</h1>
          <p className="mt-2 text-sm text-mute">عرض للقراءة فقط — لا يمكن تعديل حسابات الأعضاء من هذه الصفحة.</p>
        </div>
        <form action={logoutAdmin}>
          <button className="rounded-xl border border-line px-4 py-2 text-sm font-semibold hover:bg-card" type="submit">
            تسجيل خروج الإدارة
          </button>
        </form>
      </header>

      <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-sm text-mute">إجمالي الحسابات</p>
          <p className="mt-2 text-3xl font-bold">{allUsers.length}</p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-sm text-mute">آخر الرسائل المحفوظة بالخزنة</p>
          <p className="mt-2 text-3xl font-bold">{(savedVaultItems ?? []).length}</p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-sm text-mute">الخصوصية</p>
          <p className="mt-2 text-sm">كلمات المرور وبصمات المرسلين لا تظهر هنا.</p>
        </div>
      </section>

      <div className="overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full min-w-[680px] text-right text-sm">
          <thead className="bg-bg text-mute">
            <tr>
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">البريد الإلكتروني</th>
              <th className="px-4 py-3 font-semibold">اسم المستخدم</th>
              <th className="px-4 py-3 font-semibold">الاسم الظاهر</th>
              <th className="px-4 py-3 font-semibold">تاريخ التسجيل</th>
            </tr>
          </thead>
          <tbody>
            {allUsers.map((user, index) => {
              const profile = profileById.get(user.id);
              return (
                <tr key={user.id} className="border-t border-line">
                  <td className="px-4 py-3 text-mute">{index + 1}</td>
                  <td className="px-4 py-3" dir="ltr">{user.email || "—"}</td>
                  <td className="px-4 py-3">{profile?.username || "—"}</td>
                  <td className="px-4 py-3">{profile?.display_name || "—"}</td>
                  <td className="px-4 py-3 text-mute">
                    {user.created_at
                      ? new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium" }).format(new Date(user.created_at))
                      : "—"}
                  </td>
                </tr>
              );
            })}
            {allUsers.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-mute">لا توجد حسابات حتى الآن.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <section className="mt-10 space-y-4">
        <div>
          <h2 className="text-2xl font-bold">آخر الرسائل المحفوظة في الخزنة للحسابات</h2>
          <p className="mt-1 text-sm text-mute">أحدث العناصر المحفوظة في خزائن الأعضاء للدعم والإشراف المصرّح به فقط.</p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[840px] text-right text-sm">
            <thead className="bg-bg text-mute">
              <tr>
                <th className="px-4 py-3 font-semibold">صاحب الحساب</th>
                <th className="px-4 py-3 font-semibold">النوع والتصنيف</th>
                <th className="px-4 py-3 font-semibold">المرسل والمشاعر</th>
                <th className="px-4 py-3 font-semibold">المحتوى / المرفق</th>
                <th className="px-4 py-3 font-semibold">تاريخ الحفظ</th>
              </tr>
            </thead>
            <tbody>
              {(savedVaultItems ?? []).map((item) => {
                const profile = profileById.get(item.user_id);
                const isLockedCapsule = item.unlock_at ? new Date(item.unlock_at).getTime() > now : false;
                const previewText = isLockedCapsule
                  ? "🔒 كبسولة زمنية مقفلة حتى موعد فتحها"
                  : item.body || item.file_name || "مرفق بدون نص";

                return (
                  <tr key={item.id} className="border-t border-line align-top">
                    <td className="px-4 py-3">
                      <div dir="ltr" className="font-medium">{emailById.get(item.user_id) || "—"}</div>
                      <div className="text-xs text-mute">{profile?.username || profile?.display_name || "—"}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div>{KIND_LABELS[item.kind] ?? item.kind} · {item.category}</div>
                      <div className="mt-1 flex flex-wrap gap-1 text-xs text-mute">
                        {item.pinned ? <span>⭐ مثبتة</span> : null}
                        {item.favorite ? <span>❤️ مفضلة</span> : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{item.emotion ? `${item.emotion} ` : ""}{item.sender_name || "غير محدد"}</div>
                      {!isLockedCapsule && item.note ? (
                        <div className="mt-1 text-xs text-mute">ملاحظة: {item.note}</div>
                      ) : null}
                    </td>
                    <td className="max-w-md whitespace-pre-wrap break-words px-4 py-3">{previewText}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-mute">
                      {item.created_at
                        ? new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))
                        : "—"}
                    </td>
                  </tr>
                );
              })}
              {(savedVaultItems ?? []).length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-mute">لا توجد رسائل محفوظة في الخزائن حتى الآن.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-mute">يعرض آخر 200 عنصر محفوظ في الخزائن فقط، ولا يتم عرض كلمات المرور أو بصمات المرسلين.</p>
      </section>

      <section className="mt-10 space-y-4">
        <div>
          <h2 className="text-2xl font-bold">رسائل صناديق الحسابات</h2>
          <p className="mt-1 text-sm text-mute">عرض رسائل صندوق المجهول الواردة للحسابات. هذه الرسائل خاصة؛ استخدم الصلاحية للدعم والإشراف المصرّح به فقط.</p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[760px] text-right text-sm">
            <thead className="bg-bg text-mute">
              <tr>
                <th className="px-4 py-3 font-semibold">صاحب الحساب</th>
                <th className="px-4 py-3 font-semibold">اسم المستخدم</th>
                <th className="px-4 py-3 font-semibold">محتوى الرسالة</th>
                <th className="px-4 py-3 font-semibold">الحالة</th>
                <th className="px-4 py-3 font-semibold">تاريخ الاستلام</th>
              </tr>
            </thead>
            <tbody>
              {(inboxMessages ?? []).map((message) => {
                const profile = profileById.get(message.owner_id);
                return (
                  <tr key={message.id} className="border-t border-line align-top">
                    <td className="px-4 py-3" dir="ltr">{emailById.get(message.owner_id) || "—"}</td>
                    <td className="px-4 py-3">{profile?.username || "—"}</td>
                    <td className="max-w-xl whitespace-pre-wrap break-words px-4 py-3">{message.body}</td>
                    <td className="px-4 py-3">{message.reported ? "مُبلّغ عنها" : message.status === "saved" ? "محفوظة" : message.status === "read" ? "مقروءة" : "جديدة"}{message.is_public ? " · منشورة" : ""}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-mute">{message.created_at ? new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium", timeStyle: "short" }).format(new Date(message.created_at)) : "—"}</td>
                  </tr>
                );
              })}
              {(inboxMessages ?? []).length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-mute">لا توجد رسائل حتى الآن.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-mute">يعرض آخر 500 رسالة فقط. لا يتم عرض بصمات المرسلين أو كلمات المرور.</p>
      </section>

      <p className="mt-4 text-xs text-mute">يتم جلب البيانات من Supabase على السيرفر فقط، ولا تُرسل مفاتيح الإدارة إلى المتصفح.</p>
    </main>
  );
}