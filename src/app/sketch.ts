/** colour of an automotive blade fuse by rating (ISO 8820-3), index = TABLES.fuses order */
export const FUSE_FILL = ['#9e9e9e', '#8e44ad', '#f48fb1', '#c8a77a', '#8d5524', '#e53935', '#1e88e5', '#fdd835', '#f5f5f5', '#43a047'];

/** relative position (0…1) of each injection along the strip, matching the current split of the core */
export function injectionPositions(count: number, noEnd: boolean): number[] {
  if (count === 1) return [0];
  if (noEnd) return Array.from({ length: count }, (_, k) => (k === 0 ? 0 : (2 * k) / (2 * count - 1)));
  return Array.from({ length: count }, (_, k) => k / (count - 1));
}

/** LED pitch on the sketch and the clearance an LED keeps to a cut point (pads right, +V wire left of them) */
export const LED_PITCH = 19;
const CLEAR_RIGHT = 13; // pad half width, gap, LED half width
const CLEAR_LEFT = 22; // the +V wire rises 12 px left of the pads, plus gap and LED half width
const EDGE = 11; // strip border to the first LED centre

/**
 * x positions of the LEDs on the sketch: every segment between two cut points (and before the first
 * or after the last, if there is room) gets as many LEDs as fit at LED_PITCH, centred in the segment,
 * so the strip looks evenly populated whatever the split of the current.
 */
export function ledPositions(stripX: number, stripW: number, cuts: number[]): number[] {
  const sorted = [...cuts].sort((a, b) => a - b);
  const bounds = [{ x: stripX, cut: false }, ...sorted.map((x) => ({ x, cut: true })), { x: stripX + stripW, cut: false }];
  const out: number[] = [];
  for (let k = 0; k + 1 < bounds.length; k++) {
    const a = bounds[k]!;
    const b = bounds[k + 1]!;
    const lo = a.x + (a.cut ? CLEAR_RIGHT : EDGE);
    const hi = b.x - (b.cut ? CLEAR_LEFT : EDGE);
    if (hi < lo) continue;
    const count = Math.floor((hi - lo) / LED_PITCH) + 1;
    const first = (lo + hi) / 2 - ((count - 1) * LED_PITCH) / 2;
    for (let i = 0; i < count; i++) out.push(first + i * LED_PITCH);
  }
  return out;
}

/** base width of the sketch; it grows when many cut points need room for an LED in between */
export const SKETCH_W = 560;
const SEG_MIN = 56; // smallest distance between two cut points: pads, +V wire and at least one LED
const PAD_EDGE = 10; // cut point at a strip end: pads this far inside the border

/**
 * Strip on the sketch for the injection positions `pos` (0…1): its width, the x of every cut point and
 * the LEDs. The positions are spread over the strip minus a small border, so pads at the strip ends sit
 * just inside it and segments of equal length stay equal on the sketch (same number of LEDs).
 */
export function stripLayout(stripX: number, pos: number[]): { stripW: number; cuts: number[]; leds: number[] } {
  const minStep = Math.min(1, ...pos.slice(1).map((p, k) => p - pos[k]!));
  const stripW = Math.max(SKETCH_W - stripX - 6, Math.ceil(SEG_MIN / minStep) + 2 * PAD_EDGE);
  const cuts = pos.map((p) => stripX + PAD_EDGE + p * (stripW - 2 * PAD_EDGE));
  return { stripW, cuts, leds: ledPositions(stripX, stripW, cuts) };
}
