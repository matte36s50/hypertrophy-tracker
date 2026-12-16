import type { Config } from "tailwindcss";

// Design tokens for the "Light + Green" design, plus a matching dark theme.
// Values live as CSS variables in app/globals.css; the dark set switches on
// automatically when the phone is in dark mode.
const config: Config = {
  darkMode: "media",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Each colour reads a CSS variable (RGB channels) set in globals.css, so
      // the same class names serve both the light and the dark theme, and
      // opacity modifiers like bg-warn/10 keep working.
      colors: {
        bg: "rgb(var(--c-bg) / <alpha-value>)", // app background behind cards
        surface: "rgb(var(--c-surface) / <alpha-value>)", // card background
        "surface-2": "rgb(var(--c-surface-2) / <alpha-value>)", // inset rows, inputs
        "surface-3": "rgb(var(--c-surface-3) / <alpha-value>)", // bar tracks, icon chips
        border: "rgb(var(--c-border) / <alpha-value>)", // default 1px border
        "border-strong": "rgb(var(--c-border-strong) / <alpha-value>)", // dashed outlines
        text: "rgb(var(--c-text) / <alpha-value>)", // primary text / numbers
        "text-2": "rgb(var(--c-text-2) / <alpha-value>)", // secondary text
        "text-3": "rgb(var(--c-text-3) / <alpha-value>)", // tertiary labels
        accent: "rgb(var(--c-accent) / <alpha-value>)", // primary buttons, fills
        "accent-text": "rgb(var(--c-accent-text) / <alpha-value>)", // accent text
        "accent-soft": "var(--c-accent-soft)", // accent tint backgrounds
        "accent-contrast": "rgb(var(--c-accent-contrast) / <alpha-value>)", // on accent
        good: "rgb(var(--c-accent) / <alpha-value>)", // "in range" status
        warn: "rgb(var(--c-warn) / <alpha-value>)", // below MEV / near MRV
        "warn-text": "rgb(var(--c-warn-text) / <alpha-value>)",
        bad: "rgb(var(--c-bad) / <alpha-value>)", // over MRV, delete
        "bad-text": "rgb(var(--c-bad-text) / <alpha-value>)",
        // Ski session types (calendar colour key).
        "ski-strength": "rgb(var(--c-ski-strength) / <alpha-value>)",
        "ski-power": "rgb(var(--c-ski-power) / <alpha-value>)",
        "ski-endurance": "rgb(var(--c-ski-endurance) / <alpha-value>)",
        // Snore tab: streak flame and streak freezes.
        streak: "rgb(var(--c-streak) / <alpha-value>)",
        freeze: "rgb(var(--c-freeze) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        card: "18px",
        btn: "14px",
        row: "13px",
        input: "12px",
        chip: "11px",
        badge: "9px",
      },
      boxShadow: {
        // Card elevation (light theme only).
        card: "var(--shadow-card)",
        // Dropdowns / popovers.
        pop: "0 12px 32px rgba(0,0,0,0.25)",
        // Bottom sheets.
        sheet: "0 -8px 40px rgba(0,0,0,0.35)",
      },
      keyframes: {
        sheetUp: {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        // Confetti pieces falling for the workout-complete celebration.
        confetti: {
          "0%": { transform: "translateY(-20px) rotate(0deg)", opacity: "1" },
          "100%": {
            transform: "translateY(320px) rotate(540deg)",
            opacity: "0",
          },
        },
        // Trophy / badge pop on the celebration sheet.
        popIn: {
          "0%": { transform: "scale(0.5)", opacity: "0" },
          "60%": { transform: "scale(1.12)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        sheetUp: "sheetUp .26s cubic-bezier(.22,.9,.3,1)",
        confetti: "confetti 1.4s ease-in forwards",
        popIn: "popIn .5s cubic-bezier(.22,.9,.3,1) both",
      },
    },
  },
  plugins: [],
};

export default config;
