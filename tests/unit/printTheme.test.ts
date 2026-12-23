import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { printInLightTheme } from '../../src/app/printTheme';
import { THEME_KEY } from '../../src/shared/theme/theme';

const root = document.documentElement;
const theme = () => root.getAttribute('data-bs-theme');
const fire = (name: string) => window.dispatchEvent(new Event(name));
const system = (dark: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: dark }));

describe('printInLightTheme (CAL-07)', () => {
  let stop = () => {};
  beforeEach(() => {
    system(false);
    stop = printInLightTheme();
  });
  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    localStorage.removeItem(THEME_KEY);
    root.removeAttribute('data-bs-theme');
  });

  it('prints the chosen dark theme in light colours, also if the event fires twice', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    root.setAttribute('data-bs-theme', 'dark');
    fire('beforeprint');
    fire('beforeprint');
    expect(theme()).toBe('light');
    fire('afterprint');
    expect(theme()).toBe('dark');
  });

  it('leaves the light theme alone', () => {
    localStorage.setItem(THEME_KEY, 'light');
    root.setAttribute('data-bs-theme', 'light');
    fire('beforeprint');
    fire('afterprint');
    expect(theme()).toBe('light');
  });

  it('follows the system if it changes while the print dialog is open', () => {
    system(true);
    root.setAttribute('data-bs-theme', 'dark');
    fire('beforeprint');
    system(false);
    fire('afterprint');
    expect(theme()).toBe('light');
    fire('beforeprint');
    system(true);
    fire('afterprint');
    expect(theme()).toBe('dark');
  });
});
