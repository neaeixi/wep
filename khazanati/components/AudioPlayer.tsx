"use client";

import { useRef, useState } from "react";

function fmt(s: number) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export default function AudioPlayer({ src }: { src: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);

  function toggle() {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  }

  // تسجيلات المتصفح (webm) تعطي مدة Infinity حتى نقفز لنهاية الملف
  function onMeta() {
    const a = ref.current;
    if (!a) return;
    if (a.duration === Infinity || isNaN(a.duration)) {
      a.currentTime = 1e101;
      const fix = () => {
        a.removeEventListener("timeupdate", fix);
        setDur(isFinite(a.duration) ? a.duration : 0);
        a.currentTime = 0;
        setCur(0);
      };
      a.addEventListener("timeupdate", fix);
    } else {
      setDur(a.duration);
    }
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const a = ref.current;
    if (!a || !dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    // الواجهة RTL: الشريط يبدأ من اليمين
    const frac = Math.min(1, Math.max(0, (r.right - e.clientX) / r.width));
    a.currentTime = frac * dur;
    setCur(a.currentTime);
  }

  const pct = dur ? Math.min(100, (cur / dur) * 100) : 0;

  return (
    <div
      className="flex items-center gap-3 rounded-full bg-rose-soft px-3 py-2"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rose text-sm text-white transition active:scale-90"
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <div className="h-2 flex-1 cursor-pointer rounded-full bg-line" onClick={seek}>
        <div className="h-full rounded-full bg-rose transition-[width] duration-150" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-11 shrink-0 text-center text-xs tabular-nums text-mute" dir="ltr">
        {fmt(playing || cur ? cur : dur)}
      </span>
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onLoadedMetadata={onMeta}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          if (t < 1e6) setCur(t);
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCur(0);
        }}
      />
    </div>
  );
}
