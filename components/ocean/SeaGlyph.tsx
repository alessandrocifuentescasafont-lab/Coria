import type { SVGProps } from "react";

export type SeaGlyphName = "coral" | "turtle" | "whale" | "octopus" | "ray" | "jellyfish" | "dolphin";

type SeaGlyphProps = SVGProps<SVGSVGElement> & { name: SeaGlyphName; title?: string };

/** A small, custom-made symbol library for Coria's sea companions and coral ratings. */
export default function SeaGlyph({ name, title, ...props }: SeaGlyphProps) {
  const shared = { viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, ...props };
  const content = {
    coral: <><path d="M24 43V13M24 25 15 16M24 33 34 23M15 16v-7m0 7-6-5m25 12v-8m0 8 7-5M24 20l6-6m-6 17-7-6M17 31v-7m0 7-6 5" /><path d="M10 43h28" /></>,
    turtle: <><path d="M14 25c0-9 7-14 13-14s12 5 12 14-5 13-12 13-13-5-13-13Z" fill="currentColor" fillOpacity=".18" /><path d="M17 20h20M18 29h18M24 12v25M14 25 7 20m7 11-7 4m31-15 5-5m-5 16 5 4M27 11l4-5" /></>,
    whale: <><path d="M7 29c6-12 20-15 31-8 2-4 5-6 7-6-1 6-3 10-7 12-8 11-23 12-31 2Z" fill="currentColor" fillOpacity=".18" /><path d="M15 30c6 3 14 3 21-1M29 19c1-5 4-8 7-10M25 18c-1-4-3-7-6-9" /><circle cx="13" cy="26" r="1" fill="currentColor" stroke="none" /></>,
    octopus: <><path d="M13 26c0-9 5-15 12-15s12 6 12 15v7H13v-7Z" fill="currentColor" fillOpacity=".18" /><path d="M15 33c-2 7-6 5-7 1m12-1c-1 8-6 7-7 2m12-2c0 8-5 8-6 2m11-2c2 7 7 6 7 1m-4-1c4 6 8 3 7-2" /><circle cx="20" cy="24" r="1" fill="currentColor" stroke="none" /><circle cx="30" cy="24" r="1" fill="currentColor" stroke="none" /></>,
    ray: <><path d="M24 8c7 4 14 10 16 17-4 7-10 12-16 15-7-3-13-8-17-15 3-7 10-13 17-17Z" fill="currentColor" fillOpacity=".18" /><path d="M24 40c0 4 2 5 5 6M15 25c5 3 12 3 18 0" /><circle cx="19" cy="22" r="1" fill="currentColor" stroke="none" /><circle cx="29" cy="22" r="1" fill="currentColor" stroke="none" /></>,
    jellyfish: <><path d="M11 25c0-9 6-15 13-15s13 6 13 15c-7 3-19 3-26 0Z" fill="currentColor" fillOpacity=".18" /><path d="M15 27c-2 8 2 10 1 15m7-15c-1 6 3 8 1 15m7-15c2 7-2 9 1 15m3-15c3 5 1 9 3 12" /><path d="M15 25c6 2 12 2 18 0" /></>,
    dolphin: <><path d="M7 29c8-11 19-14 29-9l6-5-2 8c-7 11-20 13-33 6Z" fill="currentColor" fillOpacity=".18" /><path d="M24 21 28 12l3 9M35 25l8 4-7 2M14 29c7 2 14 1 21-4" /><circle cx="14" cy="26" r="1" fill="currentColor" stroke="none" /></>,
  }[name];

  return <svg {...shared} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>{title && <title>{title}</title>}{content}</svg>;
}
