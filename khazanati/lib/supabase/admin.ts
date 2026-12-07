import { createClient } from "@supabase/supabase-js";

/**
 * عميل بصلاحيات الخدمة (يتجاوز RLS). للسيرفر فقط:
 * - الصفحة العامة /u/[username]
 * - إرسال الرسائل المجهولة
 * - جدول الحظر
 * لا تستورده أبداً في ملف "use client".
 */
export function createAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
