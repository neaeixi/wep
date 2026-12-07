"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle({ withLabel }: { withLabel?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="تبديل الوضع الليلي"
      className={
        withLabel
          ? "btn-ghost"
          : "grid h-10 w-10 place-items-center rounded-full border border-line transition hover:bg-line/40 active:scale-95"
      }
    >
      <span suppressHydrationWarning>{dark ? "☀️" : "🌙"}</span>
      {withLabel && <span suppressHydrationWarning>{dark ? "الوضع النهاري" : "الوضع الليلي"}</span>}
    </button>
  );
}
