import { type CalcInput, defaultInjectionWireCm, MAX_INJECTIONS, type WireStandard } from '../core/calc';
import { type ColorId, colorsFor, COLOR_IDS, hasDensities, LEDS, ledById, type LedType, TABLES } from '../core/data';

/**
 * UI state of the calculator. Everything the result depends on is mirrored in the URL (CAL-03), so a
 * calculation can be shared as a link and survives a reload. Values (not indices) go into the URL so
 * links stay valid when tables grow.
 */
export type Step = 'type' | 'amount' | 'color' | 'supply' | 'injections';
export const STEPS: readonly Step[] = ['type', 'amount', 'color', 'supply', 'injections'];

export interface CalcState {
  led: string | null;
  mode: 'length' | 'count';
  lengthM: number;
  count: number;
  /** LEDs per metre of the chosen density (null for types without densities) */
  ledsPerM: number | null;
  color: ColorId;
  brightness: number;
  wireCm: number;
  standard: WireStandard;
  /** index into TABLES.voltageDrops, or "auto" = recommended for the strip voltage (CAL-23) */
  maxDrop: number | 'auto';
  temperature: number;
  laying: number;
  noEndInjection: boolean;
  injectionWireCm: number[];
}

/** legacy defaults: 1 m strip, 90 LEDs, RGB white, 100 %, 50 cm wire, 25 °C, surface */
export function defaultState(standard: WireStandard): CalcState {
  return {
    led: null,
    mode: 'length',
    lengthM: 1,
    count: 90,
    ledsPerM: null,
    color: 'rgb',
    brightness: 0,
    wireCm: 50,
    standard,
    maxDrop: 'auto',
    temperature: TABLES.temperatures.findIndex((t) => t.celsius === 25),
    laying: 0,
    noEndInjection: false,
    injectionWireCm: [],
  };
}

/** recommended max. drop for the strip voltage: the entries marked "recommended" in the legacy list */
const RECOMMENDED_DROP: Record<number, number> = { 5: 0.4, 12: 0.9, 24: 1.8 };
export function recommendedDropIndex(voltage: number): number {
  const i = TABLES.voltageDrops.findIndex((v) => v.volts === RECOMMENDED_DROP[voltage]);
  return i >= 0 ? i : 1;
}

/** default type shown in the results before a type is chosen (first entry, WS2812B 5 V) */
export const fallbackLed = () => LEDS[0]!;

/** state after choosing a type: keep amounts, pick a valid density and colour (legacy: first density) */
export function withLed(s: CalcState, led: LedType): CalcState {
  const dens = led.densities.map((d) => d.ledsPerM);
  const ledsPerM = dens.length ? (s.ledsPerM !== null && dens.includes(s.ledsPerM) ? s.ledsPerM : dens[0]!) : null;
  return {
    ...s,
    led: led.id,
    ledsPerM,
    mode: dens.length ? s.mode : 'count',
    color: colorsFor(led).includes(s.color) ? s.color : 'rgb',
  };
}

export function toCalcInput(s: CalcState): CalcInput {
  const led = (s.led && ledById.get(s.led)) || fallbackLed();
  const density = Math.max(
    0,
    led.densities.findIndex((d) => d.ledsPerM === s.ledsPerM),
  );
  return {
    led,
    color: s.color,
    brightness: s.brightness,
    mode: hasDensities(led) ? s.mode : 'count',
    count: s.count,
    lengthM: s.lengthM,
    density,
    wireCm: s.wireCm,
    temperature: s.temperature,
    maxDrop: s.maxDrop === 'auto' ? recommendedDropIndex(led.voltage) : s.maxDrop,
    laying: s.laying,
    standard: s.standard,
    noEndInjection: s.noEndInjection,
    injectionWireCm: Array.from({ length: MAX_INJECTIONS }, (_, i) => s.injectionWireCm[i] ?? defaultInjectionWireCm(i + 1)),
  };
}

const LAYING_KEYS = ['surface', 'conduit', 'wall'] as const;

export function stateToQuery(s: CalcState): string {
  const p = new URLSearchParams();
  if (!s.led) return '';
  p.set('led', s.led);
  if (s.mode === 'length' && s.ledsPerM !== null) p.set('m', String(s.lengthM));
  else p.set('n', String(s.count));
  if (s.ledsPerM !== null) p.set('d', String(s.ledsPerM));
  p.set('c', s.color);
  if (s.brightness !== 0) p.set('br', TABLES.brightness[s.brightness]!.label.replace('%', ''));
  p.set('w', String(s.wireCm));
  p.set('std', s.standard);
  if (s.maxDrop !== 'auto') p.set('vd', String(TABLES.voltageDrops[s.maxDrop]!.volts));
  const t = TABLES.temperatures[s.temperature]!.celsius;
  if (t !== 25) p.set('t', String(t));
  if (s.laying !== 0) p.set('lay', LAYING_KEYS[s.laying]!);
  if (s.noEndInjection) p.set('ne', '1');
  if (s.injectionWireCm.length) p.set('inj', s.injectionWireCm.join('.'));
  return p.toString();
}

const num = (v: string | null, min: number, max: number): number | null => {
  if (v === null || v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

/** parse a shared link; invalid or unknown values fall back to the defaults (never throws) */
export function queryToState(search: string, base: CalcState): CalcState {
  const p = new URLSearchParams(search);
  const led = ledById.get(p.get('led') ?? '');
  if (!led) return base;
  let s = withLed({ ...base }, led);
  const m = num(p.get('m'), 0.01, 10000);
  const n = num(p.get('n'), 1, 1_000_000);
  if (m !== null && hasDensities(led)) s = { ...s, mode: 'length', lengthM: m };
  else if (n !== null) s = { ...s, mode: 'count', count: Math.trunc(n) };
  const raw = num(p.get('d'), 1, 10000);
  // links from before 2026-11-30 may carry 74 LEDs/m, which was a mix-up with 72 (deviation A5)
  const d = raw === 74 ? 72 : raw;
  if (d !== null && led.densities.some((x) => x.ledsPerM === d)) s.ledsPerM = d;
  const c = p.get('c') as ColorId | null;
  if (c && (COLOR_IDS as readonly string[]).includes(c) && colorsFor(led).includes(c)) s.color = c;
  const br = TABLES.brightness.findIndex((b) => b.label === `${p.get('br')}%`);
  if (br >= 0) s.brightness = br;
  const w = num(p.get('w'), 1, 100000);
  if (w !== null) s.wireCm = Math.trunc(w);
  const std = p.get('std');
  if (std === 'eu' || std === 'us') s.standard = std;
  const vd = TABLES.voltageDrops.findIndex((v) => String(v.volts) === p.get('vd'));
  if (vd >= 0) s.maxDrop = vd;
  const t = TABLES.temperatures.findIndex((x) => String(x.celsius) === p.get('t'));
  if (t >= 0) s.temperature = t;
  const lay = LAYING_KEYS.indexOf(p.get('lay') as (typeof LAYING_KEYS)[number]);
  if (lay >= 0) s.laying = lay;
  s.noEndInjection = p.get('ne') === '1';
  const inj = (p.get('inj') ?? '')
    .split('.')
    .filter(Boolean)
    .map((x) => num(x, 1, 100000))
    .slice(0, MAX_INJECTIONS);
  if (inj.length && inj.every((x) => x !== null)) s.injectionWireCm = inj.map((x) => Math.trunc(x!));
  return s;
}
