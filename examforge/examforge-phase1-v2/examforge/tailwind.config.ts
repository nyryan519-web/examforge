import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    bg: "hsl(var(--bg))", surface: "hsl(var(--surface))", line: "hsl(var(--line))",
    fg: "hsl(var(--fg))", muted: "hsl(var(--muted))", accent: "hsl(var(--accent))" } } },
} satisfies Config;
