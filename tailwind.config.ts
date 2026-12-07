import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        mute: "rgb(var(--mute) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        rose: {
          DEFAULT: "rgb(var(--rose) / <alpha-value>)",
          soft: "rgb(var(--rose-soft) / <alpha-value>)",
        },
        sage: {
          DEFAULT: "rgb(var(--sage) / <alpha-value>)",
          soft: "rgb(var(--sage-soft) / <alpha-value>)",
        },
      },
      borderRadius: { xl2: "1.25rem" },
      boxShadow: {
        soft: "0 6px 24px -10px rgb(var(--shadow) / 0.18)",
        pop: "0 16px 44px -14px rgb(var(--shadow) / 0.38)",
      },
      fontFamily: {
        sans: ["var(--font-tajawal)", "system-ui", "sans-serif"],
      },
      keyframes: {
        pop: {
          "0%": { opacity: "0", transform: "scale(.94)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        fade: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        rise: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        beat: {
          "0%,100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.15)" },
        },
      },
      animation: {
        pop: "pop .28s cubic-bezier(.2,.9,.3,1.15) both",
        fade: "fade .2s ease both",
        rise: "rise .35s cubic-bezier(.2,.8,.3,1) both",
        beat: "beat 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
