import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculate, injectionCount, injectionCurrent, injectionPosition, psuMinimum } from '../../src/core/calc';
import { ledById } from '../../src/core/data';
import { matches, PRODUCTS, productHints } from '../../src/core/products';
import { productsFileSchema } from '../../src/core/productSchema';
import { injectionPositions } from '../../src/app/sketch';
import { legacyLangQuery } from '../../src/app/legacy';
import { defaultState, queryToState, recommendedDropIndex, stateToQuery, toCalcInput, withLed } from '../../src/app/state';
import { parseInline, parseMarkdown } from '../../src/examples/markdown';
import de from '../../src/app/locales/de.json';
import en from '../../src/app/locales/en.json';

const led = (id: string) => ledById.get(id)!;

describe('legacy fixtures', () => {
  it('are unchanged copies of the live page (SHA256SUMS)', () => {
    const dir = join(process.cwd(), 'tests/fixtures/legacy');
    for (const line of readFileSync(join(dir, 'SHA256SUMS'), 'utf8').trim().split('\n')) {
      const [hash, name] = line.split(/\s+\*?/);
      expect(
        createHash('sha256')
          .update(readFileSync(join(dir, name!)))
          .digest('hex'),
        name,
      ).toBe(hash);
    }
  });
});

describe('injections', () => {
  it('count follows the legacy formula, with and without end injection', () => {
    expect(injectionCount(4, 4, false)).toBe(1);
    expect(injectionCount(8, 4, false)).toBe(2);
    expect(injectionCount(8.1, 4, false)).toBe(3);
    expect(injectionCount(16, 4, false)).toBe(3);
    expect(injectionCount(16.1, 4, false)).toBe(4);
    expect(injectionCount(8.1, 4, true)).toBe(2);
    expect(injectionCount(12, 4, true)).toBe(2);
    expect(injectionCount(12.1, 4, true)).toBe(3);
  });

  it('middle injections carry twice the current of end injections; the sum is the total', () => {
    for (const [count, noEnd] of [
      [2, false],
      [3, false],
      [5, false],
      [2, true],
      [4, true],
    ] as const) {
      const parts = Array.from({ length: count }, (_, k) => injectionCurrent(12, k + 1, count, noEnd));
      expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(12, 10);
      for (let k = 0; k < count; k++)
        expect(parts[k]! / parts[0]!).toBeCloseTo(injectionPosition(k + 1, count, noEnd) === 'middle' ? 2 : 1, 10);
    }
  });

  it('the sketch places injections where the current split assumes them', () => {
    expect(injectionPositions(1, false)).toEqual([0]);
    expect(injectionPositions(3, false)).toEqual([0, 0.5, 1]);
    // no end injection: start feeds 1 part, each middle 2 parts → centres at 2k/(2n-1)
    expect(injectionPositions(2, true)).toEqual([0, 2 / 3]);
  });
});

describe('state and shared links (CAL-03)', () => {
  it('round-trips every field through the URL', () => {
    const s = {
      ...withLed(defaultState('eu'), led('ws2805-rgbcct-24v')),
      mode: 'length' as const,
      lengthM: 7.5,
      ledsPerM: 60,
      color: 'rgbw' as const,
      brightness: 1,
      wireCm: 230,
      standard: 'us' as const,
      maxDrop: 2,
      temperature: 6,
      laying: 2,
      noEndInjection: true,
      injectionWireCm: [30, 400, 90],
    };
    expect(queryToState(stateToQuery(s), defaultState('eu'))).toEqual(s);
  });

  it('reads old links with 74 LEDs/m as 72 LEDs/m (deviation A5)', () => {
    const s = queryToState('led=ws2812b-5v&m=2&d=74', defaultState('eu'));
    expect(s.ledsPerM).toBe(72);
    expect(toCalcInput(s).density).toBe(2);
  });

  it('ignores broken or foreign values instead of failing', () => {
    const base = defaultState('eu');
    expect(queryToState('led=nope&m=3', base)).toEqual(base);
    const s = queryToState('led=ws2812b-5v&m=-1&n=abc&d=33&c=w&w=0&std=xx&vd=9&t=99&lay=roof&inj=1.x', base);
    expect(s.led).toBe('ws2812b-5v');
    expect(s.ledsPerM).toBe(30);
    expect(s.color).toBe('rgb');
    expect(s.wireCm).toBe(50);
    expect(s.standard).toBe('eu');
    expect(s.maxDrop).toBe('auto');
    expect(s.injectionWireCm).toEqual([]);
  });

  it('choosing a type keeps amounts and picks a valid density and colour', () => {
    let s = withLed({ ...defaultState('eu'), ledsPerM: 144, color: 'rgbw' }, led('sk6812-rgbw-5v'));
    expect(s.ledsPerM).toBe(144);
    s = withLed(s, led('ws2805-rgbcct-12v'));
    expect(s.ledsPerM).toBe(30);
    s = withLed(s, led('ws2812b-5v'));
    expect(s.color).toBe('rgb');
    s = withLed(s, led('apa106-5v'));
    expect(s.mode).toBe('count');
    expect(s.ledsPerM).toBeNull();
  });

  it('"auto" drop uses the entries marked recommended in the legacy list (CAL-23)', () => {
    expect(recommendedDropIndex(5)).toBe(1);
    expect(recommendedDropIndex(12)).toBe(4);
    expect(recommendedDropIndex(24)).toBe(5);
    const input = toCalcInput(withLed(defaultState('eu'), led('ws2815-12v')));
    expect(input.maxDrop).toBe(4);
  });

  it('maps the legacy ?lang=deutsch|english', () => {
    expect(legacyLangQuery('?lang=deutsch')).toBe('?lang=de');
    expect(legacyLangQuery('?lang=English&x=1')).toBe('?lang=en&x=1');
    expect(legacyLangQuery('?lang=de')).toBeNull();
    expect(legacyLangQuery('')).toBeNull();
  });
});

describe('power supply hint (CAL-24)', () => {
  it('adds 0.5 A for the controller', () => {
    expect(psuMinimum(3.7, 5)).toEqual({ amps: 4.2, watts: 21 });
  });
});

describe('product hints (CAL-30)', () => {
  const r = (q: string) => calculate(toCalcInput(queryToState(q, defaultState('eu'))));

  it('data file is valid and every link points to the shop over https', () => {
    expect(productsFileSchema.safeParse(PRODUCTS).success).toBe(true);
    for (const p of PRODUCTS.products) expect(p.url).toMatch(/^https:\/\/shop\.myhome-control\.de\//);
  });

  it('shows at most two matching hints, in data order', () => {
    const small = productHints(r('led=ws2812b-5v&m=3&d=30&c=rgb&w=50&vd=0.4'));
    expect(small.map((p) => p.id)).toEqual(['controller-v43', 'fuses']);
    const inj = productHints(r('led=ws2812b-5v&m=10&d=60&c=rgb&w=150&vd=0.4'));
    expect(inj[0]!.id).toBe('fuse-board');
    expect(inj.length).toBeLessThanOrEqual(2);
  });

  it('never suggests parts outside their ratings', () => {
    const big = r('led=ws2815-12v&m=20&d=144&c=rgb&w=300');
    expect(big.current).toBeGreaterThan(20);
    const ids = productHints(big).map((p) => p.id);
    expect(ids).not.toContain('controller-v43');
    expect(ids).not.toContain('switch-board');
    const fuseBoard = PRODUCTS.products.find((p) => p.id === 'fuse-board')!;
    expect(matches(fuseBoard, r('led=ws2812b-5v&m=3&d=30&c=rgb&w=50'))).toBe(false);
  });
});

describe('examples content (CAL-06)', () => {
  it('parses headings with legacy anchors, calculations and images', () => {
    for (const src of [readFileSync('content/examples.de.md', 'utf8'), readFileSync('content/examples.en.md', 'utf8')]) {
      const blocks = parseMarkdown(src);
      expect(blocks.filter((b) => b.kind === 'h2').map((b) => (b.kind === 'h2' ? b.id : ''))).toEqual([
        'Example1',
        'Example2',
        'Example3',
        'Example4',
      ]);
      const calcs = blocks.filter((b) => b.kind === 'calc');
      expect(calcs).toHaveLength(8);
      for (const c of calcs) if (c.kind === 'calc') expect(queryToState(c.query, defaultState('eu')).led, c.query).not.toBeNull();
      const images = blocks.filter((b) => b.kind === 'image').map((b) => (b.kind === 'image' ? b.name : ''));
      expect(images).toHaveLength(14);
      for (const name of images) expect(() => readFileSync(`public/examples/${name}.webp`)).not.toThrow();
    }
  });

  it('German and English examples use the same calculations', () => {
    const q = (f: string) => parseMarkdown(readFileSync(f, 'utf8')).flatMap((b) => (b.kind === 'calc' ? [b.query] : []));
    expect(q('content/examples.de.md')).toEqual(q('content/examples.en.md'));
  });

  it('inline markup', () => {
    expect(parseInline('a **b** [c](https://x.y) d')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'bold', text: 'b' },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'c', url: 'https://x.y' },
      { kind: 'text', text: ' d' },
    ]);
  });
});

describe('translations', () => {
  const keys = (o: object, p = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v as object, `${p}${k}.`) : [`${p}${k}`]));
  it('German and English have the same keys', () => {
    expect(keys(de).sort()).toEqual(keys(en).sort());
  });
});
