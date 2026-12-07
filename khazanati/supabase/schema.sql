-- ============================================================
-- خزنتي — مخطط قاعدة البيانات
-- شغّل هذا الملف كاملاً مرة واحدة في Supabase → SQL Editor
-- ============================================================

create extension if not exists pgcrypto;

-- ========== الملفات الشخصية ==========
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text,
  bio text,
  accepting boolean not null default true,
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_؀-ۿ]{3,24}$')
);
create unique index if not exists profiles_username_key on public.profiles (username);

-- إنشاء ملف شخصي تلقائياً عند تسجيل مستخدم جديد
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uname text;
  fallback text;
begin
  fallback := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
  uname := lower(coalesce(new.raw_user_meta_data->>'username', ''));
  if uname !~ '^[a-z0-9_؀-ۿ]{3,24}$' then
    uname := fallback;
  end if;
  begin
    insert into public.profiles (id, username, display_name) values (new.id, uname, uname);
  exception when unique_violation then
    insert into public.profiles (id, username, display_name) values (new.id, fallback, uname);
  end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ========== عناصر الخزنة ==========
create table if not exists public.vault_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('text', 'image', 'audio', 'file')),
  body text,
  file_path text,
  file_name text,
  file_size bigint,
  sender_name text,
  message_date date not null default current_date,
  category text not null default 'love',
  emotion text,
  note text,
  pinned boolean not null default false,
  favorite boolean not null default false,
  unlock_at timestamptz,               -- الكبسولة الزمنية
  source_anon_id uuid,                 -- لو انحفظت من صندوق المجهول
  created_at timestamptz not null default now()
);
create index if not exists vault_items_user_idx on public.vault_items (user_id, message_date desc);

alter table public.vault_items enable row level security;

drop policy if exists "vault_own_all" on public.vault_items;
create policy "vault_own_all" on public.vault_items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ========== صندوق المجهول ==========
create table if not exists public.anon_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  device_hash text not null,           -- بصمة مشفّرة (IP + متصفح) لتحديد المعدّل والحظر
  cookie_hash text not null,           -- بصمة مشفّرة لكوكي الجهاز
  status text not null default 'new' check (status in ('new', 'read', 'saved')),
  reply text check (reply is null or char_length(reply) <= 500),
  is_public boolean not null default false,
  reported boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists anon_owner_idx on public.anon_messages (owner_id, created_at desc);
create index if not exists anon_device_idx on public.anon_messages (device_hash, created_at);
create index if not exists anon_cookie_idx on public.anon_messages (cookie_hash, created_at);

alter table public.anon_messages enable row level security;

-- لا توجد سياسة إدخال للزوار: الإرسال يمر عبر /api/send على السيرفر فقط (مع الفلترة وتحديد المعدّل)
drop policy if exists "anon_owner_select" on public.anon_messages;
create policy "anon_owner_select" on public.anon_messages
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists "anon_owner_update" on public.anon_messages;
create policy "anon_owner_update" on public.anon_messages
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "anon_owner_delete" on public.anon_messages;
create policy "anon_owner_delete" on public.anon_messages
  for delete to authenticated using (owner_id = auth.uid());

-- صلاحيات على مستوى الأعمدة: صاحب الصندوق لا يرى بصمة المرسل أبداً، ولا يعدّل نص الرسالة
revoke all on public.anon_messages from anon, authenticated;
grant select (id, owner_id, body, status, reply, is_public, reported, created_at)
  on public.anon_messages to authenticated;
grant update (status, reply, is_public, reported) on public.anon_messages to authenticated;
grant delete on public.anon_messages to authenticated;

-- ========== الحظر ==========
create table if not exists public.blocks (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  device_hash text not null,
  cookie_hash text not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, device_hash, cookie_hash)
);
alter table public.blocks enable row level security;
revoke all on public.blocks from anon, authenticated;
-- لا توجد سياسات: الجدول يُدار من السيرفر فقط

-- ========== التخزين (صور / صوت / ملفات) ==========
insert into storage.buckets (id, name, public, file_size_limit)
values ('vault', 'vault', false, 26214400)  -- 25MB
on conflict (id) do nothing;

drop policy if exists "vault_files_select" on storage.objects;
create policy "vault_files_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "vault_files_insert" on storage.objects;
create policy "vault_files_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'vault' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "vault_files_update" on storage.objects;
create policy "vault_files_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "vault_files_delete" on storage.objects;
create policy "vault_files_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = auth.uid()::text);
