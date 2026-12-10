import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

/**
 * Runs the legacy calculator (tests/fixtures/legacy/index.html, unchanged copy of the live page) in
 * jsdom so the parity tests can compare the new core against the original CalcResults().
 */
const FIXTURES = join(process.cwd(), 'tests/fixtures/legacy');
export const LEGACY_HTML = readFileSync(join(FIXTURES, 'index.html'), 'utf8');
export const LEGACY_DATASET_RAW = readFileSync(join(FIXTURES, 'dataset.json'), 'utf8');
/** legacy typo "21,4" in g_powers shifts every green value from type [8] on (deviation A1) */
export const LEGACY_DATASET_A1 = LEGACY_DATASET_RAW.replace('23.6, 21,4,', '23.6, 21.4,');
/** density "74" LEDs/m was a mix-up with 72 LEDs/m (deviation A5, owner 2026-11-30); labels stay untouched */
export const LEGACY_DATASET_FIXED = LEGACY_DATASET_A1.replace(/"ledspm": \[.*\],/, (row) => row.replace(/\b74\b/g, '72'));

/**
 * Densities added after the legacy page (deviation A6, owner 2026-11-30): offered on the market; power is
 * measured per LED, so only the end-injection current is new. The legacy page cannot compute them.
 */
export const ADDED_DENSITIES: Readonly<Record<string, readonly number[]>> = {
  'sk9822-5v': [144],
  'apa102-5v': [144],
  'ws2818-12v': [72, 96],
  'ws2805-rgbcct-24v': [84],
  'ws2814-rgbw-24v': [84],
  'ws2811-24v': [84],
  'tm1814-rgbw-12v': [96],
};

/** the densities of a type that the legacy page also offers, in legacy order */
export const legacyDensities = <D extends { ledsPerM: number }>(l: { id: string; densities: readonly D[] }) =>
  l.densities.filter((d) => !(ADDED_DENSITIES[l.id] ?? []).includes(d.ledsPerM));

export interface LegacyCase {
  type: number;
  color: number;
  brightness: number;
  mode: 'length' | 'count';
  count: number;
  lengthM: number;
  density: number;
  wireCm: number;
  temperature: number;
  maxDrop: number;
  laying: number;
  standard: 'eu' | 'us';
  noEndInjection: boolean;
  injectionWireCm: number[];
}

export interface LegacyOutput {
  power: string;
  current: string;
  standby: string;
  fuse: string;
  mm2: string;
  awg: string;
  vdrop: string;
  numinj: string;
  /** rows of the injection table: [wire length, cross-section, current, fuse, fuse colour, drop] per injection */
  injections: string[][] | null;
  error: string | null;
}

export function createLegacy(dataset = LEGACY_DATASET_FIXED) {
  const html = LEGACY_HTML.replace(/<script src="https:[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://wled-calculator.github.io/?lang=english' });
  const w = dom.window as unknown as Record<string, unknown> & { eval: (s: string) => unknown; document: Document };
  w.fetch = () => Promise.resolve();
  w.XMLHttpRequest = class {
    readyState = 0;
    status = 0;
    responseText = '';
    onreadystatechange: (() => void) | null = null;
    open() {}
    send() {
      this.readyState = 4;
      this.status = 200;
      this.responseText = dataset;
      this.onreadystatechange?.call(this);
    }
  };
  w.console = { ...console, log: () => {} };
  const script = /<script>([\s\S]*?)<\/script>/.exec(LEGACY_HTML)![1]!;
  w.eval(script);
  (w.onload as () => void)();
  const doc = w.document;
  const el = <T extends HTMLElement>(id: string) => doc.getElementById(id) as T;

  function run(c: LegacyCase): LegacyOutput {
    el<HTMLSelectElement>('select-leds').value = String(c.type);
    try {
      // switching the type recalculates with the previous inputs, which may throw (> 12 injections)
      (w.SelectLEDType as () => void)();
    } catch {
      /* the real calculation below decides */
    }
    el<HTMLSelectElement>('select-colors').selectedIndex = c.color;
    el<HTMLSelectElement>('select-brightness').value = String(c.brightness);
    el<HTMLInputElement>('radioNum').checked = c.mode === 'count';
    el<HTMLInputElement>('radioLen').checked = c.mode === 'length';
    el<HTMLInputElement>('input-numberofleds').value = String(c.count);
    el<HTMLSelectElement>('select-ledspermeter').selectedIndex = c.density;
    el<HTMLInputElement>('input-striplength').value = String(c.lengthM);
    el<HTMLInputElement>('input-wirelen').value = String(c.wireCm);
    el<HTMLSelectElement>('select-temp').value = String(c.temperature);
    el<HTMLSelectElement>('select-vdrop').value = String(c.maxDrop);
    el<HTMLSelectElement>('select-systems').value = String(c.laying);
    el<HTMLSelectElement>('select-wire-cs').value = c.standard === 'eu' ? 'wires' : 'wires_us';
    el<HTMLInputElement>('switchNoEndInj').checked = c.noEndInjection;
    for (let i = 1; i <= 12; i++) el<HTMLInputElement>(`input-wirelen${i}`).value = String(c.injectionWireCm[i - 1] ?? 50 * i);
    let error: string | null = null;
    try {
      (w.CalcResults as () => void)();
    } catch (e) {
      error = String(e);
    }
    const txt = (id: string) => el(id).textContent ?? '';
    const rows = [...doc.querySelectorAll('#InjResultsBody tr')].map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
    );
    return {
      power: txt('power_result'),
      current: txt('current_result'),
      standby: txt('poweroff_result'),
      fuse: txt('fuse_result'),
      mm2: txt('mm2_result'),
      awg: txt('awg_result'),
      vdrop: txt('vdrop_result'),
      numinj: txt('numinj_result'),
      injections: error ? null : rows,
      error,
    };
  }
  return { run, window: w };
}

/** small deterministic PRNG for reproducible random cases */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
