import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        bg: {
          DEFAULT: "#0b0c0e",
          elev: "#111316",
          card: "#15171b",
        },
        line: "#23262c",
        ink: {
          DEFAULT: "#e7e9ee",
          dim: "#9aa0aa",
          mute: "#6b7280",
        },
        accent: {
          DEFAULT: "#5b8def",
          hover: "#7aa2ff",
        },
        status: {
          todo: "#9aa0aa",
          progress: "#5b8def",
          review: "#b48cf2",
          done: "#43c293",
        },
        priority: {
          low: "#6b7280",
          medium: "#9aa0aa",
          high: "#f5a524",
          urgent: "#ef4444",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
