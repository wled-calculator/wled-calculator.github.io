import { useTranslation } from 'react-i18next';
import type { Lang } from '../../shared';
import type { CalcResult } from '../../core/calc';
import type { ColorId } from '../../core/data';
import { fmt, fmtM, fmtMm2 } from '../format';
import { FUSE_FILL, injectionPositions, SKETCH_W, stripLayout } from '../sketch';

/** Small blade fuse in its real colour (CAL-25): users recognise the fuse in the shop drawer. */
export function FuseIcon({ index, size = 22 }: { index: number; size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 20 23" aria-hidden="true" focusable="false" className="wled-fuse">
      <rect x="1" y="1" width="18" height="12" rx="2" fill={FUSE_FILL[index]} stroke="#455a64" strokeWidth="1" />
      <rect x="4" y="13" width="4" height="9" fill="#b0bec5" stroke="#607d8b" strokeWidth="0.6" />
      <rect x="12" y="13" width="4" height="9" fill="#b0bec5" stroke="#607d8b" strokeWidth="0.6" />
    </svg>
  );
}

/** light colour of LED i of `count`: RGB(W) strips show a rainbow, single-colour strips their colour */
function ledLight(color: ColorId, i: number, count: number): string {
  switch (color) {
    case 'r':
      return '#e53935';
    case 'g':
      return '#43a047';
    case 'b':
      return '#1e88e5';
    case 'w':
      return '#ffe9a8';
    default:
      return `hsl(${Math.round((i * 330) / Math.max(1, count - 1))} 90% 55%)`;
  }
}

/** geometry shared by all parts of the sketch */
const STRIP_Y = 30;
const STRIP_H = 32;
const PAD_P = STRIP_Y + 7.5; // centre of the +V pad (top row of a cut point)
const PAD_N = STRIP_Y + STRIP_H - 7.5; // centre of the −V pad (bottom row)
const ROW0 = 96; // +V of the supply wire and of injection L1
const ROW_GAP = 32; // distance between two injections
const PAIR_GAP = 9; // +V above, −V below
const UP_DX = 12; // the +V wire rises this far left of the pads, then turns into the top pad
const rowY = (k: number) => ROW0 + k * ROW_GAP;

/** horizontal line from x1 to x2 at y that jumps over the vertical lines at `hops` (not connected) */
function hopPath(x1: number, x2: number, y: number, hops: number[]): string {
  let d = `M${x1} ${y}`;
  for (const h of hops) d += ` L${h - 4} ${y} A4 4 0 0 1 ${h + 4} ${y}`;
  return `${d} L${x2} ${y}`;
}

/**
 * Blade fuse in its real colour, sitting on a wire at height y: the coloured body with its two metal
 * blades, which touch the wire at `fuseContacts(x, w)`. The wire is interrupted between the blades.
 */
function BladeFuse({ x, y, w, index }: { x: number; y: number; w: number; index: number }) {
  const s = w / 24;
  return (
    <g>
      <rect x={x + 3 * s} y={y - 8 * s} width={4 * s} height={8 * s} className="wled-d-blade" />
      <rect x={x + 17 * s} y={y - 8 * s} width={4 * s} height={8 * s} className="wled-d-blade" />
      <rect x={x} y={y - 21 * s} width={w} height={13 * s} rx={2 * s} fill={FUSE_FILL[index]} stroke="#455a64" />
    </g>
  );
}
const fuseContacts = (x: number, w: number) => [x + (5 * w) / 24, x + (19 * w) / 24] as const;

/** solder pads of one cut point (or strip end) at x = c: +V top, data middle, −V bottom */
function Pads({ c }: { c: number }) {
  return (
    <g>
      <rect x={c - 4} y={PAD_P - 3.5} width="8" height="7" rx="1" className="wled-d-pad" />
      <rect x={c - 3} y={STRIP_Y + STRIP_H / 2 - 2.5} width="6" height="5" rx="1" className="wled-d-pad-data" />
      <rect x={c - 4} y={PAD_N - 3.5} width="8" height="7" rx="1" className="wled-d-pad" />
    </g>
  );
}

/**
 * The wire pair (+V and −V) from (x0, y) to the pads at c: −V rises straight into the bottom pad,
 * +V rises left of the pads and turns into the top pad, like a soldered wire. `gap` interrupts +V
 * for a fuse.
 */
function WirePair({ x0, y, c, bad, gap }: { x0: number; y: number; c: number; bad: boolean; gap?: readonly [number, number] | undefined }) {
  const dash = bad ? ' wled-d-badline' : '';
  const xp = c - UP_DX;
  const start = gap ? gap[1] : x0;
  return (
    <g>
      {gap && <line x1={x0} y1={y} x2={gap[0]} y2={y} className="wled-d-pos" />}
      <polyline points={`${start},${y} ${xp},${y} ${xp},${PAD_P} ${c},${PAD_P}`} className={`wled-d-pos${dash}`} />
      <polyline points={`${x0},${y + PAIR_GAP} ${c},${y + PAIR_GAP} ${c},${PAD_N}`} className={`wled-d-gnd${dash}`} />
    </g>
  );
}

/**
 * System sketch as SVG (CAL-05, CAL-26): replaces the legacy System*.jpg pictures with a drawing that
 * shows the real numbers, in the UI language, for 1 to 12 injections. Every connection is a pair of
 * wires (+V red, −V in the text colour) soldered to the pads of a cut point between two LEDs or at the
 * strip end; the distribution shows its +V and −V bus bars.
 */
export function Diagram({ r, color, noEnd }: { r: CalcResult; color: ColorId; noEnd: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const multi = r.injectionPlanning;
  const n = multi ? r.injections.length : 1;
  const distX = 200;
  const distW = 84;
  const busP = distX + 10; // +V bus bar
  const busN = distX + distW - 14; // −V bus bar
  const stripX = multi ? 310 : 236;
  const { stripW, cuts, leds } = stripLayout(stripX, injectionPositions(n, noEnd));
  const W = stripX + stripW + 6;
  const supplyEnd = multi ? distX : stripX;
  const y0 = rowY(0);
  const yLast = rowY(n - 1);
  const dimY = y0 + PAIR_GAP + 40;
  const H = Math.max(yLast + PAIR_GAP + 18, dimY + 22);
  const supplyOk = r.supply.ok;
  const mainLabel = supplyOk ? `${fmtMm2(r.supply.wire.mm2, lang)} · AWG ${r.supply.wire.awg}` : t('diagram.noSingleWire');
  const fuse = r.supply.fuse;
  const mainFuseX = 122;
  const mainFuseW = 26;
  const mainGap = fuse ? fuseContacts(mainFuseX, mainFuseW) : undefined;
  const fuseX = distX + 17;
  const fuseW = 20;
  const [fuseIn, fuseOut] = fuseContacts(fuseX, fuseW);

  return (
    <figure className="wled-diagram mb-0">
      <div className="wled-diagram-scroll" tabIndex={0} role="group" aria-label={t('diagram.scroll')}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-labelledby="diagram-title"
          className="w-100 h-auto"
          style={{ minWidth: Math.round((440 * W) / SKETCH_W) }}
        >
          <title id="diagram-title">{multi ? t('diagram.altMulti', { count: n }) : t('diagram.altSingle', { wire: mainLabel })}</title>
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="wled-d-arrow" />
            </marker>
          </defs>

          {/* LED strip: one row of LEDs, pads at the cut points */}
          <rect x={stripX} y={STRIP_Y} width={stripW} height={STRIP_H} rx="3" className="wled-d-strip" />
          {leds.map((x, i) => (
            <g key={i}>
              <rect x={x - 7} y={STRIP_Y + STRIP_H / 2 - 7} width="14" height="14" rx="2" className="wled-d-chip" />
              <circle cx={x} cy={STRIP_Y + STRIP_H / 2} r="5" fill={ledLight(color, i, leds.length)} />
              {color === 'rgbw' && <circle cx={x} cy={STRIP_Y + STRIP_H / 2} r="1.8" fill="#fff" />}
            </g>
          ))}
          <text x={stripX + stripW / 2} y={STRIP_Y - 8} textAnchor="middle" className="wled-d-label">
            {t('diagram.strip', { count: r.leds, formatted: fmt(r.leds, lang, 0) })}
          </text>
          {!multi && r.injectionCount > 1 && (
            <text x={stripX + (stripW + 40) / 2} y={STRIP_Y + STRIP_H + 20} textAnchor="middle" className="wled-d-small wled-d-bad">
              {t('diagram.needsInjections', { count: r.injectionCount })}
            </text>
          )}

          {/* power supply with +V and −V terminals on the right */}
          <rect x="6" y={y0 - 26} width="88" height="60" rx="10" className="wled-d-psu" />
          <text x="50" y={y0 - 3} textAnchor="middle" className="wled-d-psu-text">
            {t('diagram.psu')}
          </text>
          <text x="50" y={y0 + 17} textAnchor="middle" className="wled-d-psu-text">
            {r.voltage} V
          </text>
          <text x="98" y={y0 - 5} className="wled-d-small">
            +V
          </text>
          <text x="98" y={y0 + PAIR_GAP + 17} className="wled-d-small">
            −V
          </text>

          {/* supply wire: through the distribution box up to its +V and −V bus bars, or straight to the strip */}
          {multi ? (
            <>
              <rect x={distX} y={y0 - 26} width={distW} height={yLast - y0 + PAIR_GAP + 40} rx="6" className="wled-d-dist" />
              <text x={distX + distW / 2} y={y0 - 34} textAnchor="middle" className="wled-d-small">
                {t('diagram.distribution')}
              </text>
              <line x1="94" y1={y0} x2={mainGap ? mainGap[0] : busP} y2={y0} className="wled-d-pos" />
              {mainGap && <line x1={mainGap[1]} y1={y0} x2={busP} y2={y0} className="wled-d-pos" />}
              <path d={hopPath(94, busN, y0 + PAIR_GAP, [busP])} className="wled-d-gnd" />
            </>
          ) : (
            <WirePair x0={94} y={y0} c={cuts[0]!} bad={false} gap={mainGap} />
          )}
          {fuse && (
            <>
              <BladeFuse x={mainFuseX} y={y0} w={mainFuseW} index={fuse.index} />
              <text x={mainFuseX + mainFuseW / 2} y={y0 - 27} textAnchor="middle" className="wled-d-small">
                {fmt(fuse.rating, lang, 1, 0)} A
              </text>
            </>
          )}

          {/* dimension of the supply wire (arrow tips end exactly at both ends); numbers are in the caption below */}
          <line x1="94" y1={dimY} x2={supplyEnd} y2={dimY} className="wled-d-dim" markerStart="url(#arr)" markerEnd="url(#arr)" />
          <text x={(94 + supplyEnd) / 2} y={dimY + 17} textAnchor="middle" className="wled-d-small">
            L
          </text>

          {multi && (
            <>
              {/* distribution: +V bus → one fuse per injection; −V bus → straight out */}
              <line x1={busP} y1={y0} x2={busP} y2={yLast} className="wled-d-pos wled-d-bus" />
              <line x1={busN} y1={y0 + PAIR_GAP} x2={busN} y2={yLast + PAIR_GAP} className="wled-d-gnd wled-d-bus" />
              {r.injections.map((inj, k) => {
                const y = rowY(k);
                return (
                  <g key={inj.n}>
                    <line x1={busP} y1={y} x2={fuseIn} y2={y} className="wled-d-pos" />
                    <path d={hopPath(fuseOut, distX + distW, y, k > 0 ? [busN] : [])} className="wled-d-pos" />
                    <line x1={busN} y1={y + PAIR_GAP} x2={distX + distW} y2={y + PAIR_GAP} className="wled-d-gnd" />
                    <circle cx={busP} cy={y} r="3" className="wled-d-node-pos" />
                    <circle cx={busN} cy={y + PAIR_GAP} r="3" className="wled-d-node-gnd" />
                    <BladeFuse x={fuseX} y={y} w={fuseW} index={inj.fuse.index} />
                    <WirePair x0={distX + distW} y={y} c={cuts[k]!} bad={inj.dropTooHigh || inj.wireOverload} />
                    <text x={distX + distW + 6} y={y - 5} className="wled-d-small">
                      L{inj.n}
                    </text>
                  </g>
                );
              })}
            </>
          )}

          {/* pads last, so the wire ends sit under the solder */}
          {cuts.map((c, k) => (
            <Pads key={k} c={c} />
          ))}
        </svg>
      </div>
      <figcaption className="small text-body-secondary mt-1">
        {t(multi ? 'diagram.captionMulti' : 'diagram.caption', {
          m: fmtM(r.wireCm, lang),
          wire: mainLabel,
          fuse: fuse ? `${fmt(fuse.rating, lang, 1, 0)} A` : '–',
        })}
      </figcaption>
    </figure>
  );
}
