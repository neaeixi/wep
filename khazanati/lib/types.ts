export type Kind = "text" | "image" | "audio" | "file";

export type VaultItem = {
  id: string;
  kind: Kind;
  body: string | null;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  sender_name: string | null;
  message_date: string; // YYYY-MM-DD
  category: string;
  emotion: string | null;
  note: string | null;
  pinned: boolean;
  favorite: boolean;
  unlock_at: string | null;
  created_at: string;
  // تُحسب على السيرفر:
  url: string | null;
  locked: boolean;
};

export type AnonMessage = {
  id: string;
  body: string;
  status: "new" | "read" | "saved";
  reply: string | null;
  is_public: boolean;
  reported: boolean;
  created_at: string;
};

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  accepting: boolean;
};

export type ActionResult = { ok: true } | { ok: false; error: string };
