import { describe, expect, it } from 'vitest';
import { calculate, type CalcInput } from '../../src/core/calc';
import { COLOR_IDS, LEDS, TABLES } from '../../src/core/data';
import {
  createLegacy,
  LEGACY_DATASET_A1,
  LEGACY_DATASET_RAW,
  ADDED_DENSITIES,
  legacyDensities,
  type LegacyCase,
  type LegacyOutput,
  mulberry32,
} from './legacyHarness';

/**
 * Parity with the legacy CalcResults() (AGENTS.md hard rule 2). The legacy page runs unchanged in jsdom;
 * only the typo in its dataset (deviation A1) is fixed for the main comparison. A second test pins down
 * that the typo is the only difference to the original data.
 */
const byLegacy = new Map(LEDS.map((l) => [l.legacyIndex, l]));

function toInput(c: LegacyCase): CalcInput {
  const led = byLegacy.get(c.type)!;
  return {
    led,
    color: COLOR_IDS[c.color]!,
    brightness: c.brightness,
    mode: c.mode,
    count: c.count,
    lengthM: c.lengthM,
    // the case carries the legacy density index; added densities (A6) shift the indices of some types
    density: Math.max(
      0,
      led.densities.findIndex((d) => d.ledsPerM === legacyDensities(led)[c.density]?.ledsPerM),
    ),
    wireCm: c.wireCm,
    temperature: c.temperature,
    maxDrop: c.maxDrop,
    laying: c.laying,
    standard: c.standard,
    noEndInjection: c.noEndInjection,
    injectionWireCm: c.injectionWireCm,
  };
}

/** the new result rendered the way the legacy page prints it (English) */
function expected(c: LegacyCase): Omit<LegacyOutput, 'error'> & { injectionsComparable: boolean } {
  const r = calculate(toInput(c));
  const s = r.supply;
  return {
    power: r.power.toFixed(2),
    current: r.current.toFixed(2),
    standby: r.standby.toFixed(3),
    fuse: s.ok || s.reason === 'wire' ? `${s.fuse.rating} A` : 'Too high current for one automotive mini fuse!',
    mm2: s.ok ? String(s.wire.mm2) : s.reason === 'wire' ? 'Too high current for one wire!' : '--',
    awg: s.ok ? String(s.wire.awg) : '--',
    vdrop: s.ok ? `${s.totalDrop.toFixed(3)} V${s.dropTooHigh ? ': too high, please reduce wire length!' : ''}` : '--',
    numinj: String(r.injectionCount),
    injections: r.injections.length
      ? [
          r.injections.map((i) => `${i.wireCm} cm`),
          r.injections.map((i) => `${i.wire.mm2} mm2 (AWG ${i.wire.awg})`),
          r.injections.map((i) => `${i.current.toFixed(2)} A`),
          r.injections.map((i) => `${i.fuse.rating} A`),
          r.injections.map((i) => TABLES.fuses[i.fuse.index]!.color.en),
          r.injections.map((i) => `${i.totalDrop.toFixed(3)} V${i.dropTooHigh ? '(*)' : ''}`),
        ]
      : null,
    injectionsComparable: r.injectionCount <= 12,
  };
}

const COUNTS = [1, 3, 30, 90, 152, 300, 600, 1000, 2160, 4320, 9000];
const LENGTHS = [0.5, 1, 2.5, 3, 5, 9, 18, 20];
const WIRES = [1, 20, 50, 99, 150, 300, 550, 1100, 2000, 5000];

function randomCase(rnd: () => number): LegacyCase {
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]!;
  const type = Math.floor(rnd() * LEDS.length);
  const led = byLegacy.get(type)!;
  const dens = legacyDensities(led).length;
  return {
    type,
    color: Math.floor(rnd() * 6),
    brightness: Math.floor(rnd() * 2),
    mode: dens && rnd() < 0.6 ? 'length' : 'count',
    count: pick(COUNTS),
    lengthM: pick(LENGTHS),
    density: dens ? Math.floor(rnd() * dens) : 0,
    wireCm: pick(WIRES),
    temperature: Math.floor(rnd() * TABLES.temperatures.length),
    maxDrop: Math.floor(rnd() * TABLES.voltageDrops.length),
    laying: Math.floor(rnd() * 3),
    standard: rnd() < 0.5 ? 'eu' : 'us',
    noEndInjection: rnd() < 0.3,
    injectionWireCm: Array.from({ length: 12 }, () => pick(WIRES)),
  };
}

function compare(legacy: ReturnType<typeof createLegacy>, c: LegacyCase) {
  const got = legacy.run(c);
  const exp = expected(c);
  const ctx = JSON.stringify(c);
  expect({ ...got, injections: null, error: null }, ctx).toEqual({
    power: exp.power,
    current: exp.current,
    standby: exp.standby,
    fuse: exp.fuse,
    mm2: exp.mm2,
    awg: exp.awg,
    vdrop: exp.vdrop,
    numinj: exp.numinj,
    injections: null,
    error: null,
  });
  if (exp.injectionsComparable) {
    expect(got.error, ctx).toBeNull();
    expect(got.injections, ctx).toEqual(exp.injections);
  } else {
    // legacy throws for more than 12 injections (input-wirelen13 does not exist) after printing the count
    expect(got.error, ctx).toMatch(/TypeError/);
  }
}

describe('parity with the legacy CalcResults()', () => {
  const legacy = createLegacy();

  it('every type × colour × brightness with the legacy defaults', () => {
    for (let type = 0; type < LEDS.length; type++)
      for (let color = 0; color < 6; color++)
        for (let brightness = 0; brightness < 2; brightness++)
          compare(legacy, {
            type,
            color,
            brightness,
            mode: 'count',
            count: 90,
            lengthM: 1,
            density: 0,
            wireCm: 50,
            temperature: 3,
            maxDrop: 1,
            laying: 0,
            standard: 'eu',
            noEndInjection: false,
            injectionWireCm: [],
          });
  }, 60_000);

  it('3000 random inputs (seeded)', () => {
    const rnd = mulberry32(20261129);
    for (let k = 0; k < 3000; k++) compare(legacy, randomCase(rnd));
  }, 300_000);

  it('boundaries: zero-length wire budget, huge strips, every temperature and drop', () => {
    for (let temperature = 0; temperature < TABLES.temperatures.length; temperature++)
      for (let maxDrop = 0; maxDrop < TABLES.voltageDrops.length; maxDrop++)
        for (const count of [10, 120, 400, 1300, 3000])
          for (const laying of [0, 1, 2])
            compare(legacy, {
              type: 6,
              color: 3,
              brightness: 0,
              mode: 'count',
              count,
              lengthM: 1,
              density: 2,
              wireCm: 150,
              temperature,
              maxDrop,
              laying,
              standard: laying === 1 ? 'us' : 'eu',
              noEndInjection: count === 400,
              injectionWireCm: [20, 300, 40, 900],
            });
  }, 120_000);
});

describe('deviation A1: legacy typo "21,4" in g_powers', () => {
  it('only changes results for green on types [8] and later', () => {
    const original = createLegacy(LEGACY_DATASET_RAW);
    const fixed = createLegacy(LEGACY_DATASET_A1);
    const rnd = mulberry32(7);
    let differing = 0;
    for (let k = 0; k < 1500; k++) {
      const c = randomCase(rnd);
      const a = original.run(c);
      const b = fixed.run(c);
      if (JSON.stringify(a) !== JSON.stringify(b)) {
        differing++;
        expect(c.color, JSON.stringify(c)).toBe(1);
        expect(c.type, JSON.stringify(c)).toBeGreaterThanOrEqual(7);
      }
    }
    expect(differing).toBeGreaterThan(0);
  }, 120_000);
});

describe('deviation A5: density 74 LEDs/m is 72 LEDs/m', () => {
  it('only changes results in length mode at the third density', () => {
    const before = createLegacy(LEGACY_DATASET_A1);
    const after = createLegacy();
    const rnd = mulberry32(11);
    let differing = 0;
    for (let k = 0; k < 1500; k++) {
      const c = randomCase(rnd);
      if (JSON.stringify(before.run(c)) !== JSON.stringify(after.run(c))) {
        differing++;
        expect(c.mode, JSON.stringify(c)).toBe('length');
        expect(c.density, JSON.stringify(c)).toBe(2);
      }
    }
    expect(differing).toBeGreaterThan(0);
    expect(LEDS.some((l) => l.densities.some((d) => d.ledsPerM === 74))).toBe(false);
  }, 120_000);
});

describe('deviation A6: densities added after the legacy page', () => {
  it.each(Object.entries(ADDED_DENSITIES))('%s computes the added densities', (id, added) => {
    const led = LEDS.find((l) => l.id === id)!;
    for (const ledsPerM of added) {
      const density = led.densities.findIndex((d) => d.ledsPerM === ledsPerM);
      expect(density).toBeGreaterThan(-1);
      const r = calculate({ ...toInput(randomCase(mulberry32(ledsPerM))), led, mode: 'length', lengthM: 5, density });
      expect(r.leds).toBe(Math.ceil(ledsPerM * 5));
      expect(r.injectionMaxCurrent).toBe(led.densities[density]!.injMaxCurrent);
      expect(JSON.stringify(r)).not.toMatch(/NaN/);
    }
  });
});
