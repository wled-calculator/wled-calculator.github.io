import ledsJson from '../../data/leds.json';
import tablesJson from '../../data/tables.json';
import { COLOR_IDS, type ColorId } from './colors';
import type { LedType, Tables } from './schema';

/**
 * Calculator data (CAL-08). Validated against src/core/schema.ts by the unit tests and before every
 * build (npm test runs in CI before the build); the browser only reads it.
 */
export { COLOR_IDS, type ColorId } from './colors';
export type { LedType, Tables } from './schema';

export const LEDS: LedType[] = ledsJson.leds as LedType[];
export const TABLES: Tables = tablesJson as Tables;
export const ledById = new Map(LEDS.map((l) => [l.id, l]));

/** densities offered for a type; types without densities only support "number of LEDs" */
export const hasDensities = (l: LedType) => l.densities.length > 0;
/** colours a type can show: white channels only for RGBW/RGBCCT (legacy offered all six, with 0 W) */
export const colorsFor = (l: LedType): ColorId[] => (l.powerPer150.w > 0 ? [...COLOR_IDS] : ['r', 'g', 'b', 'rgb']);
