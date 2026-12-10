import { describe, expect, it } from 'vitest';
import { colorsFor, LEDS, TABLES } from '../../src/core/data';
import { ledsFileSchema, tablesSchema } from '../../src/core/schema';
import tablesJson from '../../data/tables.json';
import ledsJson from '../../data/leds.json';
import { LEGACY_DATASET_FIXED, legacyDensities } from './legacyHarness';

/** data/leds.json and data/tables.json carry the legacy numbers unchanged (hard rule 2) */
const legacy = JSON.parse(LEGACY_DATASET_FIXED);
const L = legacy.leds;

/** deviation A2: densities without label and injection current are dropped (legacy showed "undefined") */
const TRUNCATED = new Set(['ws2805-rgbcct-12v', 'ws2805-rgbcct-24v', 'sk9822-5v', 'ws2818-12v', 'tm1814-rgbw-12v']);

describe('LED data', () => {
  it('matches the schema with all cross checks', () => {
    expect(ledsFileSchema.parse(ledsJson).leds).toHaveLength(27);
    expect(tablesSchema.safeParse(tablesJson).success).toBe(true);
  });

  it('has every legacy type in legacy order', () => {
    expect(LEDS.map((l) => l.legacyIndex)).toEqual(L.types.map((_: string, i: number) => i));
    expect(LEDS.map((l) => l.legacyName)).toEqual(L.types);
  });

  it('keeps voltages, power values and standby power', () => {
    for (const l of LEDS) {
      const i = l.legacyIndex;
      expect(l.voltage).toBe(L.voltages[i]);
      expect(l.powerPer150).toEqual({
        r: L.r_powers[i],
        g: L.g_powers[i],
        b: L.b_powers[i],
        rgb: L.rgb_powers[i],
        w: L.w_powers[i],
        rgbw: L.rgbw_powers[i],
        off: L.power_off[i],
      });
    }
  });

  it('keeps densities and injection currents', () => {
    for (const l of LEDS) {
      const i = l.legacyIndex;
      const dens = L.ledspm[i] as number[];
      if (dens.length === 0) {
        expect(l.densities).toEqual([]);
        expect(l.injMaxCurrent).toBe(L.curr_inj[i][0]);
        continue;
      }
      const n = TRUNCATED.has(l.id) ? 2 : dens.length;
      // densities added later (deviation A6) are checked in parity.test.ts
      expect(legacyDensities(l).map((d) => d.ledsPerM)).toEqual(dens.slice(0, n));
      expect(legacyDensities(l).map((d) => d.injMaxCurrent)).toEqual(L.curr_inj[i].slice(0, n));
      if (TRUNCATED.has(l.id)) {
        expect(L.ledspm_labels[i]).toHaveLength(2);
        expect(L.curr_inj[i]).toHaveLength(2);
      }
    }
  });

  it('offers white only where the strip has a white channel', () => {
    for (const l of LEDS) expect(colorsFor(l).includes('w')).toBe(L.w_powers[l.legacyIndex] > 0);
  });

  it('rejects broken entries', () => {
    const bad = structuredClone(ledsJson);
    bad.leds[1]!.id = bad.leds[0]!.id;
    expect(ledsFileSchema.safeParse(bad).success).toBe(false);
    const noInj = structuredClone(ledsJson);
    noInj.leds[21]!.injMaxCurrent = null;
    expect(ledsFileSchema.safeParse(noInj).success).toBe(false);
  });
});

describe('tables', () => {
  it('keep fuses, wires, temperatures, drops, brightness', () => {
    expect(TABLES.fuses.map((f) => f.rating)).toEqual(legacy.fuses.ratings);
    expect(TABLES.fuses.map((f) => f.voltageDropMv)).toEqual(legacy.fuses.voltage_drops);
    expect(TABLES.fuses.map((f) => f.color)).toEqual(
      legacy.fuses.colors_de.map((de: string, i: number) => ({ de, en: legacy.fuses.colors_en[i] })),
    );
    for (const [k, src] of [
      ['eu', legacy.wires],
      ['us', legacy.wires_us],
    ] as const) {
      const w = TABLES.wires[k];
      expect(w.map((x) => x.mm2)).toEqual(src.crosssections);
      expect(w.map((x) => x.awg)).toEqual(src.awgs);
      for (let lay = 0; lay < 3; lay++) expect(w.map((x) => x.maxCurrent[lay])).toEqual(src.max_currents[lay]);
    }
    expect(TABLES.temperatures.map((t) => t.celsius)).toEqual(legacy.tempcoeff.temps);
    expect(TABLES.temperatures.map((t) => t.factor)).toEqual(legacy.tempcoeff.factors);
    expect(TABLES.voltageDrops.map((v) => v.volts)).toEqual(legacy.vdrop.values);
    expect(TABLES.brightness.map((b) => b.factor)).toEqual(legacy.light_factors.factors);
  });
});
