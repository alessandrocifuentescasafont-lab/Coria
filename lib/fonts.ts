import { Fraunces, Sora, JetBrains_Mono } from "next/font/google";

/**
 * Three-role type system:
 *  - display (Fraunces): headings, titles — carries the brand's personality
 *  - body (Sora): UI text, buttons, labels — clean and legible
 *  - mono (JetBrains Mono): stats, pearl counts, progress numbers — data feel
 *
 * Each is exposed as a CSS variable and wired into Tailwind's fontFamily
 * in tailwind.config.ts (font-display / font-body / font-mono).
 */

export const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

export const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sora",
  display: "swap",
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const fontVariables = `${fraunces.variable} ${sora.variable} ${jetbrainsMono.variable}`;
