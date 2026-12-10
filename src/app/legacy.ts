/** ?lang=deutsch|english of the legacy page → ?lang=de|en; null if nothing to change */
export function legacyLangQuery(search: string): string | null {
  const p = new URLSearchParams(search);
  const v = p.get('lang')?.toLowerCase();
  const map: Record<string, string> = { deutsch: 'de', english: 'en' };
  if (!v || !map[v]) return null;
  p.set('lang', map[v]);
  return `?${p.toString()}`;
}
