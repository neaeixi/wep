export const CATEGORIES = [
  { key: "love", label: "حب", emoji: "💗" },
  { key: "encourage", label: "تشجيع", emoji: "🌱" },
  { key: "pride", label: "فخر", emoji: "🏅" },
  { key: "memories", label: "ذكريات", emoji: "📷" },
] as const;

export const EMOTIONS = ["🥹", "❤️", "😂", "😍", "🥰", "🤗", "😭", "✨", "🙏", "💪"];

export const KINDS = [
  { key: "text", label: "نص", emoji: "✍️" },
  { key: "image", label: "صورة", emoji: "🖼️" },
  { key: "audio", label: "صوتية", emoji: "🎙️" },
  { key: "file", label: "ملف", emoji: "📎" },
] as const;

export function categoryLabel(key: string) {
  const c = CATEGORIES.find((c) => c.key === key);
  return c ? `${c.emoji} ${c.label}` : `🏷️ ${key}`;
}

export function kindLabel(key: string) {
  const k = KINDS.find((k) => k.key === key);
  return k ? `${k.emoji} ${k.label}` : key;
}

export const USERNAME_RE = /^[a-z0-9_؀-ۿ]{3,24}$/;

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
