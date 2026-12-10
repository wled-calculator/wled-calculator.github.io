import { describe, expect, it } from 'vitest';
import { injectionPositions, LED_PITCH, stripLayout } from '../../src/app/sketch';

const STRIP_X = 310; // strip start in the sketch with a distribution

describe('sketch: LEDs between the cut points', () => {
  for (const noEnd of [false, true]) {
    for (let n = 2; n <= 12; n++) {
      it(`${n} injections${noEnd ? ', none at the end' : ''}: every segment has LEDs, none on the pads`, () => {
        const { stripW, cuts, leds } = stripLayout(STRIP_X, injectionPositions(n, noEnd));
        const inside = (a: number, b: number) => leds.filter((x) => x > a && x < b);
        // segments between two cut points are equally long, so they show the same number of LEDs
        const counts = cuts.slice(1).map((c, k) => inside(cuts[k]!, c).length);
        expect(new Set(counts).size).toBe(1);
        for (let k = 0; k + 1 < cuts.length; k++) {
          const seg = inside(cuts[k]!, cuts[k + 1]!);
          // at least one LED, and as many as the length allows (no segment left empty while another is crowded)
          expect(seg.length).toBeGreaterThanOrEqual(1);
          expect(seg.length).toBe(Math.floor((cuts[k + 1]! - cuts[k]! - 35) / LED_PITCH) + 1);
        }
        // after the last cut there are LEDs only when the strip continues
        if (noEnd) expect(inside(cuts[n - 1]!, STRIP_X + stripW).length).toBeGreaterThanOrEqual(1);
        else expect(inside(cuts[n - 1]!, STRIP_X + stripW)).toEqual([]);
        // clearance: pads right of an LED, pads plus the +V wire left of it
        for (const x of leds) for (const c of cuts) expect(x - c >= 13 || c - x >= 22).toBe(true);
        // equal pitch inside a segment
        for (let k = 0; k + 1 < cuts.length; k++) {
          const seg = inside(cuts[k]!, cuts[k + 1]!);
          for (let i = 1; i < seg.length; i++) expect(seg[i]! - seg[i - 1]!).toBeCloseTo(LED_PITCH);
        }
      });
    }
  }
});
