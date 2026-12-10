/**
 * Sealed pixel modules on a flat cable (CAL-20), e.g. 30 mm WS2818 IP68: round dark housing with two
 * diagonal mounting ears and cable clamps, clear flat cover over a white board with three 5050 LEDs.
 * Own drawing of the typical build, same frame (60 × 14) as the strip drawings.
 */
const W = 60;
const H = 14;
const CY = 7;
const PIXELS = [10, 30, 50];
const R = 5;
const COVER = 4.2;
const EAR = 1.3;
const HOUSING = '#3a3f44';
const EDGE = '#24282c';

/** flat three-core cable with a slight sag between the modules */
function cablePath(dy: number) {
  const pts = [0, ...PIXELS, W];
  let d = `M0 ${CY + dy}`;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const m = (a + b) / 2;
    d += ` Q${m} ${CY + dy + 1.1} ${b} ${CY + dy}`;
  }
  return d;
}

function Module({ x }: { x: number }) {
  const ear = (sx: number, sy: number) => {
    const ex = x + sx * R * 0.78;
    const ey = CY + sy * R * 0.78;
    const ring = (r: number) => `M${ex - r} ${ey}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
    // ear with a punched-out hole, so the background shows through
    return <path d={`${ring(EAR)}${ring(EAR * 0.45)}`} fillRule="evenodd" fill={HOUSING} stroke={EDGE} strokeWidth={0.12} />;
  };
  const led = (a: number) => {
    const lx = x + Math.cos(a) * 1.75;
    const ly = CY + Math.sin(a) * 1.75;
    return (
      <g key={a}>
        <rect x={lx - 0.95} y={ly - 0.95} width={1.9} height={1.9} rx={0.15} fill="#f7f7f3" stroke="#bdbdb5" strokeWidth={0.08} />
        <circle cx={lx} cy={ly} r={0.62} fill="#efe6c8" />
      </g>
    );
  };
  return (
    <>
      {ear(-1, -1)}
      {ear(1, 1)}
      {/* cable clamps left and right */}
      <rect x={x - R - 1.3} y={CY - 1.4} width={2} height={2.8} rx={0.4} fill={HOUSING} stroke={EDGE} strokeWidth={0.12} />
      <rect x={x + R - 0.7} y={CY - 1.4} width={2} height={2.8} rx={0.4} fill={HOUSING} stroke={EDGE} strokeWidth={0.12} />
      <circle cx={x} cy={CY} r={R} fill={HOUSING} stroke={EDGE} strokeWidth={0.15} />
      {/* clear cover over the white board */}
      <circle cx={x} cy={CY} r={COVER} fill="#eef1f2" stroke="#9aa3a8" strokeWidth={0.12} />
      <circle cx={x} cy={CY} r={COVER - 0.6} fill="#fbfbf8" />
      {[-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6].map(led)}
      <path
        d={`M${x - COVER * 0.75} ${CY - COVER * 0.3} A${COVER} ${COVER} 0 0 1 ${x - COVER * 0.2} ${CY - COVER * 0.78}`}
        fill="none"
        stroke="#fff"
        strokeWidth={0.45}
        strokeLinecap="round"
        opacity={0.9}
      />
    </>
  );
}

export function PixelDrawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`-0.4 0 ${W + 0.8} ${H}`} aria-hidden="true" focusable="false">
      <path d={cablePath(0)} fill="none" stroke="#1e2124" strokeWidth={1.5} strokeLinecap="round" />
      <path d={`${cablePath(-0.35)} ${cablePath(0.35)}`} fill="none" stroke="#454b51" strokeWidth={0.12} />
      {PIXELS.map((x) => (
        <Module key={x} x={x} />
      ))}
    </svg>
  );
}
