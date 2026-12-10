/**
 * 12 mm pixel string (CAL-20): three-core green cable, each pixel a dark translucent cylinder with the
 * driver board inside and a milky dome (F8 LED); the pixels point up and down alternately, as the cable
 * hangs between them. Own drawing of the typical build, same frame (60 × 14) as the strip drawings.
 */
const W = 60;
const H = 14;
const PIXELS = [9, 23, 37, 51];
/** cable height where it enters an up pixel (bottom) and a down pixel (top) */
const UP_CABLE = 10.2;
const DOWN_CABLE = 3.8;
const GLAND = 1;
const BODY = 5.6;
const R = 1.8;

/** cable through the pixel bases: up pixels take it at the bottom, down pixels at the top */
function cablePath() {
  const pts = PIXELS.map((x, i) => [x, i % 2 ? DOWN_CABLE : UP_CABLE] as const);
  let d = `M0 ${H / 2}`;
  let [px, py] = [0, H / 2];
  for (const [x, y] of [...pts, [W, H / 2] as const]) {
    const dx = (x - px) / 2;
    d += ` C${px + dx} ${py} ${x - dx} ${y} ${x} ${y}`;
    [px, py] = [x, y];
  }
  return d;
}

function Pixel({ x, up }: { x: number; up: boolean }) {
  // gland at the cable, then the body, then the dome, away from the cable
  const dir = up ? -1 : 1;
  const cable = up ? UP_CABLE : DOWN_CABLE;
  const glandY = up ? cable - 0.15 - GLAND : cable + 0.15;
  const bodyY = up ? glandY - BODY : glandY + GLAND;
  const domeY = up ? bodyY : bodyY + BODY;
  return (
    <>
      <rect x={x - R * 0.7} y={glandY} width={R * 1.4} height={GLAND} rx={0.3} fill="#1d2a24" />
      {/* translucent body with the driver board inside */}
      <rect x={x - R} y={bodyY} width={2 * R} height={BODY} rx={0.5} fill="#4a5752" />
      <rect x={x - R * 0.5} y={bodyY + 0.8} width={R} height={BODY - 1.6} rx={0.15} fill="#2b3a33" />
      <rect x={x - R + 0.3} y={bodyY + 0.3} width={0.45} height={BODY - 0.6} rx={0.2} fill="#fff" opacity={0.2} />
      {/* milky dome of the F8 LED */}
      <path d={`M${x - R} ${domeY} a${R} ${R * 1.1} 0 0 ${up ? 1 : 0} ${2 * R} 0 z`} fill="#f3f3ef" stroke="#c9c9c2" strokeWidth={0.1} />
      <ellipse cx={x - R * 0.35} cy={domeY + dir * R * 0.55} rx={0.35} ry={0.5} fill="#fff" opacity={0.9} />
    </>
  );
}

export function StringDrawing({ className }: { className?: string }) {
  const d = cablePath();
  return (
    <svg className={className} viewBox={`-0.4 0 ${W + 0.8} ${H}`} aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="#1f5a3a" strokeWidth={1.3} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#3f8a5f" strokeWidth={0.35} strokeLinecap="round" transform="translate(0 -0.3)" />
      {PIXELS.map((x, i) => (
        <Pixel key={x} x={x} up={i % 2 === 0} />
      ))}
    </svg>
  );
}
