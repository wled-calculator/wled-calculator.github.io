import { z } from 'zod';

/** Product hints (CAL-30): data-driven conditions on the calculation, never on names or guesses. */
const text = z.object({ de: z.string().min(1), en: z.string().min(1) });
const productSchema = z.object({
  id: z.string(),
  enabled: z.boolean(),
  url: z.string().startsWith('https://'),
  name: text,
  text,
  when: z
    .object({
      /** all fuses chosen (supply and injections) lie in [fuseMin, fuseMax] A */
      fuseMin: z.number().optional(),
      fuseMax: z.number().optional(),
      currentMax: z.number().optional(),
      standbyMinW: z.number().optional(),
      supplyOk: z.boolean().optional(),
      injectionsMin: z.number().int().optional(),
      injectionFuseMax: z.number().optional(),
      injectionCurrentMax: z.number().optional(),
    })
    .strict(),
});
export const productsFileSchema = z.object({ _comment: z.string().optional(), label: text, products: z.array(productSchema) });
export type Product = z.infer<typeof productSchema>;
export type ProductsFile = z.infer<typeof productsFileSchema>;
