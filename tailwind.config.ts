import type { Config } from "tailwindcss";

/**
 * Design tokens implement the approved Phase C design system.
 * These values are intentionally restrained (research-instrument
 * aesthetic, not a SaaS dashboard) — see docs/architecture.md.
 *
 * Colors are exposed as Tailwind utilities that read CSS custom
 * properties defined in app/globals.css, so the same token set
 * drives both the light and dark themes without duplication.
 */
const config: Config = {
  // Theming is handled entirely via CSS custom properties switched by
  // `prefers-color-scheme` and a `[data-theme]` override in globals.css
  // (see the Theme section of docs/architecture.md) — components never
  // use Tailwind's `dark:` variant, so no `darkMode` strategy is needed.
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./experiments/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--color-bg)",
        "bg-subtle": "var(--color-bg-subtle)",
        panel: "var(--color-panel)",
        "panel-elevated": "var(--color-panel-elevated)",
        border: "var(--color-border)",
        "border-strong": "var(--color-border-strong)",
        text: "var(--color-text)",
        "text-muted": "var(--color-text-muted)",
        "text-faint": "var(--color-text-faint)",
        navy: "var(--color-navy)",
        "navy-dark": "var(--color-navy-dark)",
        accent: "var(--color-accent)",
        success: "var(--color-success)",
        "success-bg": "var(--color-success-bg)",
        error: "var(--color-error)",
        "error-bg": "var(--color-error-bg)",
        warning: "var(--color-warning)",
        "warning-bg": "var(--color-warning-bg)",
        predicted: "var(--color-predicted-series)",
      },
      fontSize: {
        display: ["28px", { lineHeight: "1.2", fontWeight: "600" }],
        h1: ["20px", { lineHeight: "1.3", fontWeight: "600" }],
        h2: ["15px", { lineHeight: "1.4", fontWeight: "600" }],
        body: ["13px", { lineHeight: "1.5", fontWeight: "400" }],
        meta: ["11.5px", { lineHeight: "1.4", fontWeight: "500" }],
        numeric: ["13px", { lineHeight: "1.4", fontWeight: "700" }],
      },
      spacing: {
        // 4px-base scale per Phase C §4
        1: "4px",
        2: "8px",
        3: "12px",
        4: "16px",
        6: "24px",
        8: "32px",
        12: "48px",
      },
      borderRadius: {
        control: "6px",
        panel: "10px",
      },
      boxShadow: {
        resting: "0 1px 3px rgba(0, 0, 0, 0.06)",
        raised: "0 2px 8px rgba(0, 0, 0, 0.10)",
      },
      transitionDuration: {
        interaction: "180ms",
      },
    },
  },
  plugins: [],
};

export default config;
