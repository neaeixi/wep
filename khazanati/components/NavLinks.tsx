"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/vault", label: "الخزنة", emoji: "🔐" },
  { href: "/inbox", label: "الصندوق", emoji: "💌" },
  { href: "/settings", label: "الإعدادات", emoji: "⚙️" },
];

export default function NavLinks({
  variant,
  newCount = 0,
}: {
  variant: "top" | "bottom";
  newCount?: number;
}) {
  const path = usePathname();

  if (variant === "top") {
    return (
      <nav className="hidden items-center gap-1 md:flex">
        {LINKS.map((l) => {
          const active = path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "relative rounded-full px-4 py-2 text-sm font-medium transition",
                active ? "bg-rose-soft" : "text-mute hover:bg-line/40"
              )}
            >
              {l.emoji} {l.label}
              {l.href === "/inbox" && newCount > 0 && (
                <span className="absolute -top-1 end-0 grid h-5 min-w-5 place-items-center rounded-full bg-rose px-1 text-[11px] text-white">
                  {newCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-3">
        {LINKS.map((l) => {
          const active = path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "relative flex flex-col items-center gap-0.5 py-2.5 text-xs transition",
                active ? "font-bold text-rose" : "text-mute"
              )}
            >
              <span className="text-xl">{l.emoji}</span>
              {l.label}
              {l.href === "/inbox" && newCount > 0 && (
                <span className="absolute end-[28%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose px-1 text-[10px] text-white">
                  {newCount}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
