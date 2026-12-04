import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import OceanBackground from "@/components/ocean/OceanBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Coria",
    template: "%s · Coria",
  },
  description:
    "Track everything you read, watch, and listen to — rated in corals, kept in the Vault, shared in the Currents.",
};

export const viewport: Viewport = {
  themeColor: "#071422",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="relative min-h-screen font-body text-pearl antialiased">
        {/* Ambient backdrop sits behind everything at z-0 */}
        <OceanBackground />
        {/* All real content renders above it */}
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
