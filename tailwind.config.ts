import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep navy — primary brand, buttons, active states
        navy: {
          50:  "#f0f4f8",
          100: "#d9e5f0",
          200: "#b3ccdf",
          400: "#5b84a8",
          600: "#2d5f8a",
          700: "#1e3d5c",
          800: "#162d44",
          900: "#0f1f2e",
        },
        // Warm stone — backgrounds
        stone: {
          50:  "#fafaf9",
          100: "#f5f5f3",
          200: "#e8e7e4",
        },
        // Legacy brand alias (keeps old classes working during transition)
        brand: {
          50:  "#f0f4f8",
          100: "#d9e5f0",
          200: "#b3ccdf",
          300: "#8ab3cc",
          400: "#5b84a8",
          500: "#1e3d5c",
          600: "#162d44",
          700: "#0f1f2e",
        },
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: "none",
            color: "#374151",
            a: { color: "#1e3d5c" },
            "h1,h2,h3,h4": { fontWeight: "600", color: "#111827" },
            "th": { backgroundColor: "#f9fafb", fontWeight: "600" },
            "td,th": { paddingTop: "6px", paddingBottom: "6px" },
          },
        },
      },
    },
  },
  plugins: [],
};

export default config;
