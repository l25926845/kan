import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";
import scrollbar from "tailwind-scrollbar";

export default {
  content: ["./src/**/*.tsx"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta-sans), Plus Jakarta Sans"],
      },
      boxShadow: {
        "3xl-dark": "0px 16px 70px rgba(0, 0, 0, 0.5)",
        "3xl-light":
          "rgba(0, 0, 0, 0.12) 0px 4px 30px, rgba(0, 0, 0, 0.04) 0px 3px 17px, rgba(0, 0, 0, 0.04) 0px 2px 8px, rgba(0, 0, 0, 0.04) 0px 1px 1px",
        sm: "0 1px 2px rgb(0 0 0 / 0.03), 0 1px 3px 1px rgb(0 0 0 / 0.04)",
        md: "0 2px 4px -1px rgb(0 0 0 / 0.03), 0 6px 14px -3px rgb(0 0 0 / 0.06)",
        lg: "0 4px 8px -2px rgb(0 0 0 / 0.04), 0 14px 30px -6px rgb(0 0 0 / 0.09)",
        xl: "0 8px 18px -4px rgb(0 0 0 / 0.05), 0 22px 44px -8px rgb(0 0 0 / 0.1)",
        glow: "0 0 0 1px rgb(var(--accent-500) / 0.12), 0 8px 24px -6px rgb(var(--accent-500) / 0.35)",
        "glow-lg":
          "0 0 0 1px rgb(var(--accent-500) / 0.15), 0 16px 40px -8px rgb(var(--accent-500) / 0.45)",
      },
      animation: {
        "border-spin": "border-spin 4s linear infinite",
        "fade-down": "fade-down 0.5s ease-out",
        "fade-in": "fade-in 0.5s ease-out",
        scroll: "scroll 40s linear infinite",
      },

      keyframes: {
        "border-spin": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "fade-down": {
          "0%": {
            opacity: "0",
            transform: "translateY(-20px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
        "fade-in": {
          "0%": {
            opacity: "0",
          },
          "100%": {
            opacity: "1",
          },
        },
        scroll: {
          "0%": {
            transform: "translateX(0)",
          },
          "100%": {
            transform: "translateX(calc(-50% - 1.5rem))",
          },
        },
      },
      colors: {
        "dark-50": "#151519",
        "dark-100": "#1b1b20",
        "dark-200": "#222228",
        "dark-300": "#27272e",
        "dark-400": "#2d2d35",
        "dark-500": "#33333c",
        "dark-600": "#3d3d48",
        "dark-700": "#4f4f5c",
        "dark-800": "#6f6f80",
        "dark-900": "#7d7d90",
        "dark-950": "#b9b9cc",
        "dark-1000": "#ececf2",
        "light-50": "hsl(220deg 14% 98.8%)",
        "light-100": "hsl(220deg 14% 97.3%)",
        "light-200": "hsl(220deg 14% 95.3%)",
        "light-300": "hsl(220deg 14% 92.9%)",
        "light-400": "hsl(220deg 14% 91%)",
        "light-500": "hsl(220deg 14% 88.6%)",
        "light-600": "hsl(220deg 14% 85.9%)",
        "light-700": "hsl(220deg 12% 78%)",
        "light-800": "hsl(220deg 10% 56.1%)",
        "light-900": "hsl(220deg 10% 52.2%)",
        "light-950": "hsl(220deg 10% 43.5%)",
        "light-1000": "hsl(220deg 14% 9%)",
        // Accent palette is driven by CSS variables so the accent theme can be
        // swapped at runtime (see globals.css [data-accent] rules).
        "accent-50": "rgb(var(--accent-50) / <alpha-value>)",
        "accent-100": "rgb(var(--accent-100) / <alpha-value>)",
        "accent-200": "rgb(var(--accent-200) / <alpha-value>)",
        "accent-300": "rgb(var(--accent-300) / <alpha-value>)",
        "accent-400": "rgb(var(--accent-400) / <alpha-value>)",
        "accent-500": "rgb(var(--accent-500) / <alpha-value>)",
        "accent-600": "rgb(var(--accent-600) / <alpha-value>)",
        "accent-700": "rgb(var(--accent-700) / <alpha-value>)",
        "accent-800": "rgb(var(--accent-800) / <alpha-value>)",
        "accent-900": "rgb(var(--accent-900) / <alpha-value>)",
      },
      screens: {
        "2xl": "1600px",
      },
    },
  },
  plugins: [forms, scrollbar],
} satisfies Config;
