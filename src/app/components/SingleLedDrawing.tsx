/**
 * Single through-hole LED such as APA106 (CAL-20): frosted white housing (white when off), dome, collar
 * and four legs of different length. Own drawing of the typical build, same frame (60 × 14) as the
 * strip drawings.
 */
const W = 60;
const H = 14;
const LEDS = [12, 24, 36, 48];
const R = 1.7;
const DOME_TOP = 0.5;
const BODY_BOTTOM = 6.4;
const COLLAR = 0.7;
/** leg lengths below the collar, left to right (the longest is the supply leg) */
const LEGS = [5.2, 6, 6.6, 6];

function Led({ x }: { x: number }) {
  const collarY = BODY_BOTTOM;
  const legTop = collarY + COLLAR;
  const legPitch = (2 * R) / 4.4;
  return (
    <>
      {LEGS.map((len, i) => (
        <rect
          key={i}
          x={x - 1.5 * legPitch + i * legPitch - 0.17}
          y={legTop}
          width={0.34}
          height={Math.min(len, H - legTop - 0.1)}
          fill="#b7bbc0"
        />
      ))}
      {/* collar */}
      <rect x={x - R - 0.35} y={collarY} width={2 * R + 0.7} height={COLLAR} rx={0.15} fill="#e9e9e4" stroke="#c4c4bd" strokeWidth={0.1} />
      {/* frosted body with dome */}
      <path
        d={`M${x - R} ${BODY_BOTTOM} V${DOME_TOP + R} a${R} ${R} 0 0 1 ${2 * R} 0 V${BODY_BOTTOM} z`}
        fill="#f4f4f0"
        stroke="#c4c4bd"
        strokeWidth={0.1}
      />
      <rect x={x + R * 0.45} y={DOME_TOP + R} width={R * 0.5} height={BODY_BOTTOM - DOME_TOP - R - 0.2} fill="#e2e2dc" />
      <rect x={x - R * 0.7} y={DOME_TOP + R * 0.8} width={0.45} height={BODY_BOTTOM - DOME_TOP - R * 1.2} rx={0.2} fill="#fff" />
    </>
  );
}

export function SingleLedDrawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`-0.4 0 ${W + 0.8} ${H}`} aria-hidden="true" focusable="false">
      {LEDS.map((x) => (
        <Led key={x} x={x} />
      ))}
    </svg>
  );
}
