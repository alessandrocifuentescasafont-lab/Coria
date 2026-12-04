type WaveDividerProps = {
  height?: number;
  color?: string;
  opacity?: number;
  className?: string;
};

/**
 * WaveDivider
 *
 * The signature section-break element: a single wandering wave path,
 * not a decorative repeat pattern. Use sparingly — between a hero and
 * the next section, or above a footer — never stacked back to back.
 */
export default function WaveDivider({
  height = 60,
  color = "var(--coria-seafoam)",
  opacity = 0.15,
  className = "",
}: WaveDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden leading-[0] ${className}`}
      style={{ height }}
    >
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        className="h-full w-[140%]"
      >
        <path
          d="M0,40 C150,90 350,0 600,40 C850,80 1050,10 1200,50 L1200,120 L0,120 Z"
          fill={color}
          opacity={opacity}
        />
      </svg>
    </div>
  );
}
