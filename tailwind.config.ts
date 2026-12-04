import type { Config } from "tailwindcss";

/**
 * Coria design tokens.
 * Deep-sea minimalist luxury × cozy ocean-core.
 * Keep this in sync with app/globals.css (CSS custom properties) —
 * the Tailwind names below are the single source of truth for the palette.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        abyss: "#071422",
        "abyss-deep": "#040B14",
        trench: "#0F2A40",
        "trench-light": "#173A55",
        glass: "rgba(255,255,255,0.045)",
        "glass-border": "rgba(255,255,255,0.09)",
        seafoam: "#6FBFA3",
        "seafoam-deep": "#4E9C82",
        sand: "#E9DFC7",
        "sand-dim": "#B9AF8F",
        coral: "#FF7A63",
        "coral-deep": "#E8543E",
        pearl: "#F6F1E7",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "serif"],
        body: ["var(--font-sora)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      borderRadius: {
        card: "20px",
        modal: "24px",
      },
      boxShadow: {
        glow: "0 0 22px rgba(246,241,231,0.4)",
        "coral-glow": "0 6px 20px rgba(232,84,62,0.25)",
      },
      keyframes: {
        drift: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        rise: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        glow: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        drift: "drift 40s linear infinite",
        rise: "rise 0.4s ease both",
        glow: "glow 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
