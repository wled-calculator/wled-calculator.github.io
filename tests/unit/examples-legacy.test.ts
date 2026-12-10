import { describe, expect, it } from 'vitest';
import { calculate } from '../../src/core/calc';
import { ledById, TABLES } from '../../src/core/data';

/**
 * Values printed in the screenshots of the legacy example pages (example*_en.jpg). The screenshots were
 * taken with older data; cases that the current legacy data no longer reproduce are listed in KNOWN.
 */
interface Shot {
  id: string;
  led: string;
  color: 'rgb' | 'rgbw';
  count: number;
  wireCm: number;
  drop: number;
  inj?: number[];
  power: string;
  current: string;
  mm2: number;
  fuse: number;
  vdrop: string;
  injections: number;
  standby: string;
  injRows?: { mm2: number; current: string; fuse: number; vdrop: string }[];
}
const SHOTS: Shot[] = [
  {
    id: '1_2',
    led: 'ws2812b-5v',
    color: 'rgb',
    count: 90,
    wireCm: 50,
    drop: 0.4,
    power: '18.48',
    current: '3.70',
    mm2: 0.34,
    fuse: 5,
    vdrop: '0.327',
    injections: 1,
    standby: '0.498',
  },
  {
    id: '1_5',
    led: 'ws2812b-5v',
    color: 'rgb',
    count: 90,
    wireCm: 150,
    drop: 0.4,
    power: '18.48',
    current: '3.70',
    mm2: 1,
    fuse: 5,
    vdrop: '0.332',
    injections: 1,
    standby: '0.498',
  },
  {
    id: '2_2/2_3',
    led: 'sk6812-rgbw-5v',
    color: 'rgbw',
    count: 152,
    wireCm: 50,
    drop: 0.4,
    inj: [20, 20],
    power: '36.99',
    current: '7.40',
    mm2: 0.75,
    fuse: 10,
    vdrop: '0.290',
    injections: 2,
    standby: '0.730',
    injRows: [
      { mm2: 0.34, current: '3.70', fuse: 5, vdrop: '0.188' },
      { mm2: 0.34, current: '3.70', fuse: 5, vdrop: '0.188' },
    ],
  },
  {
    id: '3_2/3_3',
    led: 'cob-rgb-24v',
    color: 'rgb',
    count: 4320,
    wireCm: 200,
    drop: 0.7,
    inj: [200, 1100, 200],
    power: '423.94',
    current: '17.66',
    mm2: 2.5,
    fuse: 20,
    vdrop: '0.688',
    injections: 3,
    standby: '9.994',
    injRows: [
      { mm2: 0.75, current: '4.42', fuse: 5, vdrop: '0.617' },
      { mm2: 6, current: '8.83', fuse: 10, vdrop: '0.787' },
      { mm2: 0.75, current: '4.42', fuse: 5, vdrop: '0.617' },
    ],
  },
  {
    id: '3_5/3_6',
    led: 'cob-rgb-24v',
    color: 'rgb',
    count: 2160,
    wireCm: 200,
    drop: 0.7,
    inj: [10, 10],
    power: '211.97',
    current: '8.83',
    mm2: 1.5,
    fuse: 10,
    vdrop: '0.598',
    injections: 2,
    standby: '4.997',
    injRows: [
      { mm2: 0.34, current: '4.42', fuse: 5, vdrop: '0.169' },
      { mm2: 0.34, current: '4.42', fuse: 5, vdrop: '0.169' },
    ],
  },
  {
    id: '3_8',
    led: 'cob-rgb-24v',
    color: 'rgb',
    count: 1080,
    wireCm: 200,
    drop: 0.7,
    power: '105.98',
    current: '4.42',
    mm2: 0.75,
    fuse: 5,
    vdrop: '0.617',
    injections: 1,
    standby: '2.498',
  },
  {
    id: '4_2/4_3',
    led: 'ws2811-12v',
    color: 'rgb',
    count: 600,
    wireCm: 50,
    drop: 0.9,
    inj: [50, 2000],
    power: '97.60',
    current: '8.13',
    mm2: 0.75,
    fuse: 10,
    vdrop: '0.319',
    injections: 2,
    standby: '2.200',
    injRows: [
      { mm2: 0.34, current: '4.07', fuse: 5, vdrop: '0.360' },
      { mm2: 6, current: '4.07', fuse: 5, vdrop: '0.684' },
    ],
  },
  {
    id: '4_7',
    led: 'ws2811-12v',
    color: 'rgb',
    count: 300,
    wireCm: 50,
    drop: 0.9,
    power: '48.80',
    current: '4.07',
    mm2: 0.34,
    fuse: 5,
    vdrop: '0.360',
    injections: 1,
    standby: '1.100',
  },
];

/**
 * Example 4 (WS2811 12 V, counted LEDs → density 30 LEDs/m) was calculated when the end-injection current
 * of this type was at least 4.07 A; today's legacy data (and the new data) say 4 A. Current results of
 * the legacy page itself are pinned by the parity test; owner decision: docs/calculator-abweichungen.md B1.
 */
const KNOWN: Record<string, Partial<Shot>> = {
  '4_2/4_3': {
    injections: 3,
    injRows: [
      { mm2: 0.25, current: '2.03', fuse: 3, vdrop: '0.277' },
      { mm2: 6, current: '4.07', fuse: 5, vdrop: '0.684' },
      { mm2: 0.25, current: '2.03', fuse: 3, vdrop: '0.624' },
    ],
  },
  '4_7': { injections: 2 },
};

function run(s: Shot) {
  return calculate({
    led: ledById.get(s.led)!,
    color: s.color,
    brightness: 0,
    mode: 'count',
    count: s.count,
    lengthM: 1,
    density: 0,
    wireCm: s.wireCm,
    temperature: 3,
    maxDrop: TABLES.voltageDrops.findIndex((v) => v.volts === s.drop),
    laying: 0,
    standard: 'eu',
    noEndInjection: false,
    injectionWireCm: s.inj ?? [],
  });
}

describe('legacy example screenshots', () => {
  for (const s of SHOTS)
    it(s.id, () => {
      const r = run(s);
      const got = {
        power: r.power.toFixed(2),
        current: r.current.toFixed(2),
        mm2: r.supply.ok ? r.supply.wire.mm2 : null,
        fuse: r.supply.fuse?.rating,
        vdrop: r.supply.ok ? r.supply.totalDrop.toFixed(3) : null,
        injections: r.injectionCount,
        standby: r.standby.toFixed(3),
        injRows: s.injRows
          ? r.injections.map((i) => ({
              mm2: i.wire.mm2,
              current: i.current.toFixed(2),
              fuse: i.fuse.rating,
              vdrop: i.totalDrop.toFixed(3),
            }))
          : undefined,
      };
      const want = {
        power: s.power,
        current: s.current,
        mm2: s.mm2,
        fuse: s.fuse,
        vdrop: s.vdrop,
        injections: s.injections,
        standby: s.standby,
      };
      expect(got).toEqual({ ...want, injRows: s.injRows, ...KNOWN[s.id] });
    });
});
