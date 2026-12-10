import { type CalcState, defaultState, queryToState, stateToQuery } from './state';

export function initialState(search: string, northAmerica: boolean): CalcState {
  return queryToState(search, defaultState(northAmerica ? 'us' : 'eu'));
}

/**
 * Guided (step by step, with explanations) or compact view (CAL-33). Not part of the calculation: the
 * same state renders in both. `?view=compact` in a link wins; otherwise the browser remembers the last
 * choice; first visitors get the guided view.
 */
export type View = 'guided' | 'compact';
export const VIEW_KEY = 'wled-calc-view';

export function initialView(search: string, stored: string | null): View {
  const v = new URLSearchParams(search).get('view');
  if (v === 'compact' || v === 'guided') return v;
  return stored === 'compact' ? 'compact' : 'guided';
}

/** remembered view; storage may be unavailable (private mode, prerendering) */
export function storedView(): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(VIEW_KEY);
  } catch {
    return null;
  }
}

export function storeView(v: View) {
  try {
    localStorage.setItem(VIEW_KEY, v);
  } catch {
    // not remembered, the link still carries the view
  }
}

/** keeps ?lang=… and the hash, replaces the calculation parameters; the compact view adds view=compact */
export function buildUrl(s: CalcState, loc: { pathname: string; search: string; hash: string }, view: View = 'guided'): string {
  const lang = new URLSearchParams(loc.search).get('lang');
  const q = new URLSearchParams(stateToQuery(s));
  if (view === 'compact') q.set('view', 'compact');
  if (lang) q.set('lang', lang);
  const qs = q.toString();
  return `${loc.pathname}${qs ? `?${qs}` : ''}${loc.hash}`;
}
