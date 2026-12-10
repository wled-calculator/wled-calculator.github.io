import { z } from 'zod';
import { COLOR_IDS } from './colors';

export { COLOR_IDS, type ColorId } from './colors';

/**
 * Schemas of the calculator data (CAL-08), checked in tests and at build time (tests/unit/data.test.ts),
 * not in the browser (keeps zod out of the bundle). The legacy dataset.json used parallel arrays; here every LED type is one
 * object. Numbers are taken over unchanged (parity test tests/unit/data.test.ts), new fields are
 * descriptive only (name, form, channels, group) and never enter the calculation.
 */
const text = z.object({ de: z.string().min(1), en: z.string().min(1) });

const density = z.object({
  ledsPerM: z.number().positive(),
  /** max. current of one end injection for this density (A); a middle injection carries twice as much */
  injMaxCurrent: z.number().positive(),
  note: text.optional(),
});

/**
 * How a strip or COB type looks, for the drawing on the type card and the to-scale preview (CAL-20).
 * Drawn by src/app/components/StripDrawing.tsx; descriptive only, never enters the calculation.
 */
const look = z.object({
  /** colour of the circuit board */
  pcb: z.enum(['white', 'black']),
  /** strip width in mm */
  widthMm: z.number().min(4).max(16),
  /** pad labels at the input end, top to bottom; for COB '' separates the pads above and below the light band */
  pins: z.array(z.string().max(5)).min(2).max(5),
  /** LED package: 5050 with 4/6/8/10 legs, 3535 (slim/mini) or a continuous COB band */
  led: z.enum(['5050-4', '5050-6', '5050-8', '5050-10', '3535', 'cob']),
  /** separate driver IC per segment (WS2811, WS2814, WS2805 …); false = IC inside every LED */
  ic: z.boolean(),
  /** LEDs between two cut points */
  segment: z.number().int().positive(),
});

export const ledTypeSchema = z
  .object({
    /** stable id, used in shared links (?led=…) and for the product image src/assets/strips/<id>.webp */
    id: z.string().regex(/^[a-z0-9-]+$/),
    /** position in the legacy dataset.json (parity tests, examples) */
    legacyIndex: z.number().int().nonnegative(),
    legacyName: z.string(),
    name: z.string().min(1),
    voltage: z.union([z.literal(5), z.literal(12), z.literal(24)]),
    channels: z.enum(['rgb', 'rgbw', 'rgbcct']),
    form: z.enum(['strip', 'cob', 'string', 'neon', 'single', 'pixel']),
    clockLine: z.boolean(),
    /** physical LEDs per addressable pixel, only where the type states it; null = unknown */
    group: z.number().int().positive().nullable(),
    description: text,
    /** measured power in W per 150 physical LEDs at full brightness (+ ~10 % margin), off = standby */
    powerPer150: z.object({
      r: z.number().nonnegative(),
      g: z.number().nonnegative(),
      b: z.number().nonnegative(),
      rgb: z.number().nonnegative(),
      w: z.number().nonnegative(),
      rgbw: z.number().nonnegative(),
      off: z.number().nonnegative(),
    }),
    densities: z.array(density),
    /** max. current of one end injection when the type has no densities (single LEDs, pixel strings) */
    injMaxCurrent: z.number().positive().nullable(),
    look: look.optional(),
  })
  .refine((l) => (l.form === 'strip' || l.form === 'cob') === (l.look !== undefined), {
    message: 'strip and COB types need look, other forms must not have it',
  })
  .refine((l) => !l.look || (l.look.led === 'cob') === (l.form === 'cob'), { message: 'look.led cob only for form cob' })
  .refine((l) => l.densities.length > 0 !== (l.injMaxCurrent !== null), {
    message: 'either densities or injMaxCurrent must be given',
  })
  .refine((l) => l.channels === 'rgb' || l.powerPer150.w > 0, { message: 'types with white channel need w power' })
  .refine((l) => l.channels !== 'rgb' || l.powerPer150.w === 0, { message: 'RGB-only types must have w = 0' });
export type LedType = z.infer<typeof ledTypeSchema>;

export const ledsFileSchema = z
  .object({ $schema: z.string().optional(), leds: z.array(ledTypeSchema).min(1) })
  .refine((f) => new Set(f.leds.map((l) => l.id)).size === f.leds.length, { message: 'duplicate id' })
  .refine((f) => new Set(f.leds.map((l) => l.legacyIndex)).size === f.leds.length, { message: 'duplicate legacyIndex' });

const increasing = (xs: number[]) => xs.every((x, i) => i === 0 || x > xs[i - 1]!);
const wire = z.object({ mm2: z.number().positive(), awg: z.number().int(), maxCurrent: z.array(z.number().positive()).length(3) });

export const tablesSchema = z
  .object({
    colors: z.array(z.object({ id: z.enum(COLOR_IDS), name: text })).length(6),
    brightness: z.array(z.object({ label: z.string(), factor: z.number().positive().max(1) })).min(1),
    fuses: z.array(z.object({ rating: z.number().positive(), color: text, voltageDropMv: z.number().positive() })).min(1),
    layings: z.array(z.object({ name: text })).length(3),
    wires: z.object({ eu: z.array(wire).min(1), us: z.array(wire).min(1) }),
    temperatures: z.array(z.object({ celsius: z.number(), factor: z.number().positive() })).min(1),
    voltageDrops: z.array(z.object({ volts: z.number().positive(), name: text })).min(1),
  })
  // the selection loops of the legacy calculator assume sorted tables (smallest fuse / thinnest wire first)
  .refine((t) => increasing(t.fuses.map((f) => f.rating)), { message: 'fuses must be sorted by rating' })
  .refine((t) => [t.wires.eu, t.wires.us].every((w) => increasing(w.map((x) => x.mm2))), { message: 'wires must be sorted' })
  .refine((t) => [t.wires.eu, t.wires.us].every((w) => [0, 1, 2].every((k) => increasing(w.map((x) => x.maxCurrent[k]!)))), {
    message: 'wire current capacity must grow with the cross-section',
  });
export type Tables = z.infer<typeof tablesSchema>;
