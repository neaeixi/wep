/**
 * فلترة بسيطة للرسائل المجهولة. القائمة أدناه نقطة بداية فقط — وسّعها حسب الحاجة.
 * الكلمات مكتوبة بصيغتها "المطبَّعة" (بدون تشكيل، ألف واحدة، ي بدل ى، ه بدل ة).
 */
const BLOCKED_WORDS = new Set([
  // عربي
  "حقير", "حقيره", "قذر", "قذره", "واطي", "زباله", "تافه", "تافهه", "غبي", "غبيه",
  "فاشل", "فاشله", "قبيح", "قبيحه", "كريه", "انتحر", "انتحري",
  "شرموطه", "عاهره", "منيوك", "قحبه", "ابن الحرام", "ولد الحرام", "ابن الكلب", "ابن الكلبه",
  // English
  "idiot", "stupid", "ugly", "loser", "fuck", "shit", "bitch", "kys", "kill yourself", "slut",
]);

export function normalizeArabic(input: string) {
  return input
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "") // التشكيل والتطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type ModerationResult = { ok: true } | { ok: false; reason: string };

export function checkMessage(raw: string): ModerationResult {
  const text = raw.trim();
  if (text.length < 1) return { ok: false, reason: "اكتب رسالتك أولاً" };
  if (text.length > 1000) return { ok: false, reason: "الرسالة طويلة (الحد 1000 حرف)" };

  if (/(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|io|me|sa|co|xyz|ly)\b)/i.test(text)) {
    return { ok: false, reason: "الروابط غير مسموحة في الرسائل" };
  }
  if (/(.)\1{29,}/u.test(text)) {
    return { ok: false, reason: "الرسالة تبدو عشوائية، حاول تكتبها بشكل أوضح" };
  }

  const norm = normalizeArabic(text);
  const padded = ` ${norm} `;
  for (const w of BLOCKED_WORDS) {
    if (padded.includes(` ${w} `)) {
      return { ok: false, reason: "الرسالة تحتوي كلاماً مسيئاً. خلّ رسالتك لطيفة 🤍" };
    }
  }
  return { ok: true };
}
