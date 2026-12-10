import { useId } from 'react';

/**
 * Round 360° neon tube (CAL-20): white tube with a woven diamond surface (white when off), an end cap
 * with a white feed cable on the left; on the right the tube runs out of the frame. Own drawing of the
 * typical build, same frame (60 × 14) as the strip drawings.
 */
const W = 60;
const H = 14;
const X0 = 9;
/** the tube runs out of the frame on the right: a section of a long tube, not a short piece */
const X1 = W + 0.4;
const CY = 7.4;
const R = 4.2;
const CAP = 1.6;
const MESH = 1.5;

/** diagonal mesh lines in one direction across the tube body */
function meshPath(dir: 1 | -1) {
  const top = CY - R;
  const h = 2 * R;
  let d = '';
  for (let x = X0 - h; x < X1 + h; x += MESH) {
    const a = dir === 1 ? x : x + h;
    const b = dir === 1 ? x + h : x;
    d += `M${a.toFixed(2)} ${top}L${b.toFixed(2)} ${top + h}`;
  }
  return d;
}

export function NeonDrawing({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const clip = `neon-clip-${id}`;
  const shade = `neon-shade-${id}`;
  const body = `M${X0 + CAP} ${CY - R}H${X1}V${CY + R}H${X0 + CAP}z`;
  // outline without the right edge, where the tube leaves the frame
  const outline = `M${X1} ${CY - R}H${X0 + CAP}V${CY + R}H${X1}`;
  return (
    <svg className={className} viewBox={`-0.4 0 ${W + 0.8} ${H}`} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clip}>
          <path d={body} />
        </clipPath>
        <linearGradient id={shade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.75" stopColor="#8f8f88" stopOpacity="0.12" />
          <stop offset="1" stopColor="#6f6f68" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {/* feed cable out of the left cap */}
      <path
        d={`M0 ${H - 2.2} C3 ${H - 2.2} 4 ${CY + 1.2} ${X0 + 0.3} ${CY + 1.2}`}
        fill="none"
        stroke="#c9c9c2"
        strokeWidth={1.25}
        strokeLinecap="round"
      />
      <path
        d={`M0 ${H - 2.2} C3 ${H - 2.2} 4 ${CY + 1.2} ${X0 + 0.3} ${CY + 1.2}`}
        fill="none"
        stroke="#f6f6f2"
        strokeWidth={0.9}
        strokeLinecap="round"
      />
      {/* end cap */}
      <rect x={X0} y={CY - R + 0.2} width={CAP + 0.4} height={2 * R - 0.4} rx={0.6} fill="#ecece7" stroke="#c4c4bd" strokeWidth={0.1} />
      {/* woven tube body */}
      <path d={body} fill="#f7f7f3" />
      <g clipPath={`url(#${clip})`} fill="none" stroke="#d3d3cc" strokeWidth={0.3}>
        <path d={meshPath(1)} />
        <path d={meshPath(-1)} />
        <rect x={X0} y={CY - R} width={X1 - X0} height={2 * R} fill={`url(#${shade})`} stroke="none" />
      </g>
      <path d={outline} fill="none" stroke="#c4c4bd" strokeWidth={0.12} />
    </svg>
  );
}
