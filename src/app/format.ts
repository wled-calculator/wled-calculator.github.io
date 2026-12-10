/** Locale-aware number output (the legacy page always printed a dot). */
const cache = new Map<string, Intl.NumberFormat>();
export function fmt(n: number, lang: string, digits: number, min = digits): string {
  const key = `${lang}|${digits}|${min}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: digits, minimumFractionDigits: min });
    cache.set(key, f);
  }
  return f.format(n);
}
export const fmtW = (w: number, lang: string) => `${fmt(w, lang, w >= 100 ? 0 : 1)} W`;
export const fmtA = (a: number, lang: string) => `${fmt(a, lang, 2)} A`;
export const fmtV = (v: number, lang: string) => `${fmt(v, lang, 2)} V`;
export const fmtM = (cm: number, lang: string) => `${fmt(cm / 100, lang, 2, 0)} m`;
export const fmtMm2 = (mm2: number, lang: string) => `${fmt(mm2, lang, 3, 0)} mm²`;
