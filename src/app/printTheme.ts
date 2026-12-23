import { resolveTheme, THEME_KEY, type ThemeChoice } from '../shared/theme/theme';

/** the theme the page should have now: saved choice, otherwise the system */
function currentTheme(): 'light' | 'dark' {
  let choice: ThemeChoice = 'system';
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark') choice = v;
  } catch {
    /* storage blocked: follow the system */
  }
  return resolveTheme(choice, window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
}

/**
 * Paper is white and browsers leave backgrounds out by default, so the light text of the dark mode
 * would be hardly readable: print in the light theme (CAL-07, TODO 108). Afterwards the theme is
 * resolved again instead of restored, because choice or system may have changed in the meantime.
 * Returns a function that removes the listeners.
 */
export function printInLightTheme(): () => void {
  const root = document.documentElement;
  const before = () => root.setAttribute('data-bs-theme', 'light');
  const after = () => root.setAttribute('data-bs-theme', currentTheme());
  window.addEventListener('beforeprint', before);
  window.addEventListener('afterprint', after);
  return () => {
    window.removeEventListener('beforeprint', before);
    window.removeEventListener('afterprint', after);
  };
}
