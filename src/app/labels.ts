import { pick, type Lang } from '../shared';
import { TABLES } from '../core/data';
import { fmt } from './format';

/** "10 A (rot)" */
export function fuseName(index: number, lang: Lang) {
  const f = TABLES.fuses[index]!;
  return `${fmt(f.rating, lang, 1, 0)} A (${pick(f.color, lang).toLowerCase()})`;
}

/** key of the injection placement text (results.where.*) */
export function whereKey(count: number, noEnd: boolean): string {
  if (count === 1) return 'one';
  if (count === 2) return noEnd ? 'twoNoEnd' : 'two';
  if (noEnd) return 'manyNoEnd';
  return count === 3 ? 'three' : 'many';
}
