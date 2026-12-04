import localFont from "next/font/local";

/**
 * Three-role type system:
 *  - display (Fraunces): headings, titles — carries the brand's personality
 *  - body (Sora): UI text, buttons, labels — clean and legible
 *  - mono (JetBrains Mono): stats, pearl counts, progress numbers — data feel
 *
 * Fonts are stored locally so production builds do not depend on Google Fonts
 * being reachable during the build.
 */

export const fraunces = localFont({
  src: [
    { path: "../public/fonts/fraunces-latin.woff2", style: "normal", weight: "400 600" },
    { path: "../public/fonts/fraunces-italic-latin.woff2", style: "italic", weight: "400 600" },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

export const sora = localFont({
  src: "../public/fonts/sora-latin.woff2",
  weight: "400 700",
  variable: "--font-sora",
  display: "swap",
});

export const jetbrainsMono = localFont({
  src: "../public/fonts/jetbrains-mono-latin.woff2",
  weight: "400 500",
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const fontVariables = `${fraunces.variable} ${sora.variable} ${jetbrainsMono.variable}`;
