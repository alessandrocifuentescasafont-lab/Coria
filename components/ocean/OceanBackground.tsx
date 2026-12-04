/**
 * OceanBackground
 *
 * Fixed, full-viewport ambient backdrop: a deep radial gradient with two
 * slow-moving light washes (a drifting seafoam current along the bottom,
 * a pulsing coral glow upper-right). Pure CSS animation — no JS, no
 * canvas — so it costs nothing to render and respects
 * prefers-reduced-motion via the global rule in globals.css.
 *
 * Render once near the root of the authenticated shell, behind all content:
 *
 *   <div className="relative min-h-screen">
 *     <OceanBackground />
 *     <div className="relative z-10">{children}</div>
 *   </div>
 */
export default function OceanBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 20% 0%, var(--coria-trench), var(--coria-abyss) 55%, var(--coria-abyss-deep))",
      }}
    >
      {/* Drifting current along the bottom edge */}
      <div
        className="absolute -bottom-10 left-0 h-56 w-[200%] animate-drift"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(111,191,163,0.08), transparent 65%)",
        }}
      />
      {/* Pulsing coral glow, upper right */}
      <div
        className="absolute right-[-10%] top-[20%] h-[400px] w-[400px] animate-glow rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,122,99,0.06), transparent 70%)",
        }}
      />
    </div>
  );
}
