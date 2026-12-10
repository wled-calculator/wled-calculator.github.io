import { type ColorId, type LedType, type Tables, TABLES } from './data';

/**
 * Power, fuse, wire and power-injection calculation. This is a faithful port of CalcResults() from
 * the legacy page (tests/fixtures/legacy/index.html); tests/unit/parity.test.ts runs the legacy code
 * in jsdom and compares thousands of inputs. Do not change a formula without the owner's approval
 * (AGENTS.md, hard rule 2); deliberate deviations are listed in docs/calculator-abweichungen.md.
 */

/** max. continuous load of a fuse relative to its rating (legacy fuse_load_factor) */
export const FUSE_LOAD_FACTOR = 0.9;
/** copper resistivity at 20 °C in Ω·mm²/m */
export const RHO_CU = 0.01786;
/** resistance at the max. conductor temperature of PVC cables (70 °C), alpha = 0.0039 1/K */
export const TEMP_RESISTANCE_FACTOR = 1 + 0.0039 * (70 - 20);
/** more injections than this are not planned in detail (legacy MAX_INJ) */
export const MAX_INJECTIONS = 12;

export type WireStandard = 'eu' | 'us';
export type InjectionPosition = 'start' | 'middle' | 'end';

export interface CalcInput {
  led: LedType;
  color: ColorId;
  /** index into TABLES.brightness (0 = 100 %, 1 = 50 %) */
  brightness: number;
  /** "length": LEDs = ceil(density × length); "count": LEDs given directly */
  mode: 'length' | 'count';
  count: number;
  lengthM: number;
  /** index into led.densities; also selects the injection current in "count" mode (legacy behaviour) */
  density: number;
  /** supply wire from the PSU to the strip, in cm */
  wireCm: number;
  /** index into TABLES.temperatures */
  temperature: number;
  /** index into TABLES.voltageDrops */
  maxDrop: number;
  /** index into TABLES.layings (0 surface, 1 conduit, 2 insulated wall) */
  laying: number;
  standard: WireStandard;
  /** "no end injection": the strip is fed at the start and in the middle only */
  noEndInjection: boolean;
  /** wire length of each injection in cm (index 0 = injection 1); missing entries default to 50 cm × n */
  injectionWireCm: readonly number[];
}

export interface FuseChoice {
  index: number;
  rating: number;
  /** voltage drop over the fuse at the given current, in V */
  drop: number;
}

export interface WireChoice {
  index: number;
  mm2: number;
  awg: number;
  /** voltage drop over both conductors (+ and GND), in V */
  drop: number;
}

export interface InjectionResult {
  n: number;
  position: InjectionPosition;
  wireCm: number;
  current: number;
  fuse: FuseChoice;
  wire: WireChoice;
  /** fuse + wire drop */
  totalDrop: number;
  dropTooHigh: boolean;
  /** not in the legacy page: current above the largest fuse, or largest fuse above the thickest wire */
  fuseOverload: boolean;
  wireOverload: boolean;
}

export type SupplyResult =
  | { ok: true; fuse: FuseChoice; wire: WireChoice; totalDrop: number; dropTooHigh: boolean }
  /** "fuse": current too high for one automotive fuse; "wire": fuse too large for the thickest wire */
  | { ok: false; reason: 'fuse'; fuse: null }
  | { ok: false; reason: 'wire'; fuse: FuseChoice };

export interface CalcResult {
  leds: number;
  voltage: number;
  /** supply wire length in cm as used (integer, legacy parseInt) */
  wireCm: number;
  power: number;
  current: number;
  standby: number;
  maxDropV: number;
  supply: SupplyResult;
  /** max. current of one end injection for this type and density */
  injectionMaxCurrent: number;
  injectionCount: number;
  /** detailed injection planning is offered for 2…MAX_INJECTIONS injections */
  injectionPlanning: boolean;
  injections: InjectionResult[];
}

/** number of physical LEDs from the input (legacy: parseInt for the count, ceil for the length) */
export function ledCount(i: Pick<CalcInput, 'led' | 'mode' | 'count' | 'lengthM' | 'density'>): number {
  const d = i.led.densities[i.density];
  if (i.mode === 'length' && d) return Math.ceil(d.ledsPerM * i.lengthM);
  return Math.trunc(i.count);
}

const tempDerating = (celsius: number) => 1 + (25 - celsius) / 650;

/** smallest fuse whose derated rating carries current / FUSE_LOAD_FACTOR (legacy loop, largest if none) */
export function chooseFuse(current: number, celsius: number, t: Tables = TABLES): FuseChoice {
  let index = t.fuses.length - 1;
  for (let i = index - 1; i >= 0; i--) {
    if (current / FUSE_LOAD_FACTOR <= t.fuses[i]!.rating * tempDerating(celsius)) index--;
  }
  const f = t.fuses[index]!;
  return { index, rating: f.rating, drop: ((f.voltageDropMv / f.rating) * current) / 1000 };
}

/** two conductors of the given length (m) and cross-section (mm²) at 70 °C */
export const wireDrop = (current: number, lengthM: number, mm2: number) =>
  ((2 * current * RHO_CU * lengthM) / mm2) * TEMP_RESISTANCE_FACTOR;

/** thinnest wire that carries the fuse rating (derated) and keeps the drop within the budget (legacy loop) */
export function chooseWire(
  current: number,
  lengthM: number,
  fuseRating: number,
  allowedDrop: number,
  laying: number,
  tempFactor: number,
  standard: WireStandard,
  t: Tables = TABLES,
): WireChoice {
  const wires = t.wires[standard];
  let index = wires.length - 1;
  for (let i = index - 1; i >= 0; i--) {
    const w = wires[i]!;
    if (fuseRating <= w.maxCurrent[laying]! * tempFactor && wireDrop(current, lengthM, w.mm2) <= allowedDrop) index--;
  }
  const w = wires[index]!;
  return { index, mm2: w.mm2, awg: w.awg, drop: wireDrop(current, lengthM, w.mm2) };
}

/** number of injections (legacy formula; a middle injection carries twice the current of an end injection) */
export function injectionCount(current: number, maxPerInjection: number, noEndInjection: boolean): number {
  const single = noEndInjection ? 1 : 2;
  if (current <= maxPerInjection) return 1;
  if (current <= maxPerInjection * 2) return 2;
  return single + Math.ceil((current - maxPerInjection * single) / (maxPerInjection * 2));
}

export function injectionPosition(n: number, count: number, noEndInjection: boolean): InjectionPosition {
  if (n === 1) return 'start';
  return n < count || noEndInjection ? 'middle' : 'end';
}

/** share of the total current carried by injection n (end injections 1 part, middle injections 2 parts) */
export function injectionCurrent(current: number, n: number, count: number, noEndInjection: boolean): number {
  const single = noEndInjection ? 1 : 2;
  const parts = count === 1 ? 1 : single + Math.max(count - single, 0) * 2;
  const base = current / parts;
  return injectionPosition(n, count, noEndInjection) === 'middle' ? base * 2 : base;
}

export const defaultInjectionWireCm = (n: number) => 50 * n;

export function calculate(input: CalcInput, t: Tables = TABLES): CalcResult {
  const { led } = input;
  const voltage = led.voltage;
  const leds = ledCount(input);
  const factor = t.brightness[input.brightness]!.factor;
  const power = (led.powerPer150[input.color] / 150) * leds * factor;
  const standby = (led.powerPer150.off / 150) * leds;
  const current = power / voltage;
  const celsius = t.temperatures[input.temperature]!.celsius;
  const tempFactor = t.temperatures[input.temperature]!.factor;
  const maxDropV = t.voltageDrops[input.maxDrop]!.volts;
  const wireM = Math.trunc(input.wireCm) / 100;
  const wires = t.wires[input.standard];
  const largestFuse = t.fuses[t.fuses.length - 1]!;

  let supply: SupplyResult;
  if (current / FUSE_LOAD_FACTOR > largestFuse.rating * tempDerating(celsius)) {
    supply = { ok: false, reason: 'fuse', fuse: null };
  } else {
    const fuse = chooseFuse(current, celsius, t);
    if (fuse.rating > wires[wires.length - 1]!.maxCurrent[input.laying]! * tempFactor) {
      supply = { ok: false, reason: 'wire', fuse };
    } else {
      const wire = chooseWire(current, wireM, fuse.rating, maxDropV - fuse.drop, input.laying, tempFactor, input.standard, t);
      const totalDrop = wire.drop + fuse.drop;
      supply = { ok: true, fuse, wire, totalDrop, dropTooHigh: totalDrop > maxDropV };
    }
  }

  // legacy: the density index also applies in "count" mode; types without densities use their single value
  const injectionMaxCurrent = led.densities[input.density]?.injMaxCurrent ?? led.injMaxCurrent ?? led.densities[0]!.injMaxCurrent;
  const count = injectionCount(current, injectionMaxCurrent, input.noEndInjection);

  const injections: InjectionResult[] = [];
  if (count <= MAX_INJECTIONS) {
    for (let n = 1; n <= count; n++) {
      const wireCm = input.injectionWireCm[n - 1] ?? defaultInjectionWireCm(n);
      const lengthM = Math.trunc(wireCm) / 100;
      const cur = injectionCurrent(current, n, count, input.noEndInjection);
      const fuse = chooseFuse(cur, celsius, t);
      const wire = chooseWire(cur, lengthM, fuse.rating, maxDropV - fuse.drop, input.laying, tempFactor, input.standard, t);
      const totalDrop = wire.drop + fuse.drop;
      injections.push({
        n,
        position: injectionPosition(n, count, input.noEndInjection),
        wireCm,
        current: cur,
        fuse,
        wire,
        totalDrop,
        dropTooHigh: totalDrop > maxDropV,
        fuseOverload: cur / FUSE_LOAD_FACTOR > largestFuse.rating * tempDerating(celsius),
        wireOverload: fuse.rating > wires[wires.length - 1]!.maxCurrent[input.laying]! * tempFactor,
      });
    }
  }

  return {
    leds,
    voltage,
    wireCm: Math.trunc(input.wireCm),
    power,
    current,
    standby,
    maxDropV,
    supply,
    injectionMaxCurrent,
    injectionCount: count,
    injectionPlanning: count > 1 && count <= MAX_INJECTIONS,
    injections,
  };
}

/**
 * Power supply hint (new, not in the legacy page; proposal V, see docs/anforderungen/20-calculator.md
 * CAL-24): LED current plus about 0.5 A for the controller (as in the legacy examples), rounded up.
 */
export const CONTROLLER_CURRENT_A = 0.5;
export function psuMinimum(current: number, voltage: number) {
  const amps = current + CONTROLLER_CURRENT_A;
  return { amps, watts: amps * voltage };
}
