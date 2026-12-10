import type { LedType } from '../core/data';

/** layout helpers of the strip drawing (components/StripDrawing.tsx), kept apart for fast refresh and tests */
export type StripLook = NonNullable<LedType['look']>;

const OUT: Record<string, string> = { DIN: 'DO', DI: 'DO', BIN: 'BO', BI: 'BO', CI: 'CO' };
/** label of the output pad matching an input pad */
export const outLabel = (pin: string) => OUT[pin] ?? pin;

export type Kind = 'led' | 'ic' | 'cap' | 'res';
const WIDTH: Record<Kind, number> = { led: 5, ic: 4.9, cap: 0.9, res: 0.9 };
export const itemWidth = (k: Kind, look: StripLook) => (k === 'led' && look.led === '3535' ? 3.5 : WIDTH[k]);

/** parts of one cut segment, in order along the strip */
export function segmentParts(look: StripLook): Kind[] {
  if (look.led === 'cob') return look.ic ? ['res', 'cap', 'ic'] : ['cap'];
  const n = look.segment;
  if (!look.ic) return n === 1 ? ['led', 'cap'] : [...Array<Kind>(n - 1).fill('led'), 'res', 'led'];
  const before = Math.ceil(n / 2);
  return [...Array<Kind>(before).fill('led'), 'cap', 'ic', ...Array<Kind>(n - before).fill('led')];
}
