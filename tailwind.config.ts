import type { Config } from "tailwindcss";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // 색은 역할 이름으로만 쓴다. 값은 sonia-ui 테마(<html data-theme>)가 정한다
      colors: {
        background: "var(--color-background)",
        surface: "var(--color-surface)",
        "surface-muted": "var(--color-surface-muted)",
        foreground: "var(--color-foreground)",
        muted: "var(--color-muted)",
        border: "var(--color-border)",
        primary: "var(--color-primary)",
        "primary-soft": "var(--color-primary-soft)",
        "on-primary": "var(--color-on-primary)",
        flame: "var(--color-flame)",
        // 이 앱에만 있는 뜻이 있는 색 (app/globals.css)
        today: "var(--app-today)",
        read: "var(--app-read)",
        "on-signal": "var(--app-on-signal)",
        sunday: "var(--app-sunday)",
        saturday: "var(--app-saturday)",
        danger: "var(--app-danger)",
        "danger-soft": "var(--app-danger-soft)",
      },
      borderColor: {
        DEFAULT: "var(--color-border)",
      },
    },
  },

  safelist: [
    "text-xs",
    "text-sm",
    "text-base",
    "text-lg",
    "text-xl",
    "text-2xl",
    "text-3xl",
    "text-4xl",
    "text-5xl",
  ],
  plugins: [],
} satisfies Config;
