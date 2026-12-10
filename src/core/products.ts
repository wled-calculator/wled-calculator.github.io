import productsJson from '../../data/products.json';
import type { CalcResult } from './calc';

import type { Product, ProductsFile } from './productSchema';

export type { Product } from './productSchema';

/** validated by tests/unit/core.test.ts; the browser only reads it (no zod in the bundle) */
export const PRODUCTS = productsJson as ProductsFile;

export const MAX_HINTS = 2;

export function matches(p: Product, r: CalcResult): boolean {
  const w = p.when;
  const fuses = [...(r.supply.fuse ? [r.supply.fuse.rating] : []), ...(r.injectionPlanning ? r.injections.map((i) => i.fuse.rating) : [])];
  if (w.fuseMin !== undefined && (fuses.length === 0 || fuses.some((f) => f < w.fuseMin!))) return false;
  if (w.fuseMax !== undefined && (fuses.length === 0 || fuses.some((f) => f > w.fuseMax!))) return false;
  if (w.currentMax !== undefined && r.current > w.currentMax) return false;
  if (w.standbyMinW !== undefined && r.standby < w.standbyMinW) return false;
  if (w.supplyOk !== undefined && r.supply.ok !== w.supplyOk) return false;
  if (w.injectionsMin !== undefined && (!r.injectionPlanning || r.injectionCount < w.injectionsMin)) return false;
  if (w.injectionFuseMax !== undefined && r.injections.some((i) => i.fuse.rating > w.injectionFuseMax!)) return false;
  if (w.injectionCurrentMax !== undefined && r.injections.some((i) => i.current > w.injectionCurrentMax!)) return false;
  return true;
}

export function productHints(r: CalcResult, list: Product[] = PRODUCTS.products): Product[] {
  if (r.leds <= 0) return [];
  return list.filter((p) => p.enabled && matches(p, r)).slice(0, MAX_HINTS);
}
