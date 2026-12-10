import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  countVisit,
  detectLanguage,
  isNorthAmerica,
  LEGACY_COUNTER_KEY,
  resolveTheme,
  shopLinks,
  shouldCount,
  THEME_BOOT_SCRIPT,
} from '../../src/shared';
import shop from '../../src/shared/shop.json';

describe('shop links by region (G-04)', () => {
  it('detects North America by language suffix or time zone, like the legacy calculator', () => {
    expect(isNorthAmerica({ language: 'en-US', timeZone: 'Europe/Berlin' })).toBe(true);
    expect(isNorthAmerica({ language: 'fr-CA', timeZone: '' })).toBe(true);
    expect(isNorthAmerica({ language: 'de-DE', timeZone: 'America/Chicago' })).toBe(true);
    expect(isNorthAmerica({ language: 'de-DE', timeZone: 'Europe/Berlin' })).toBe(false);
    expect(isNorthAmerica({ language: 'es-ES', timeZone: 'America/Sao_Paulo' })).toBe(false);
  });

  it('gives Amazon + MyHome-Control in North America, wled.shop + MyHome-Control elsewhere', () => {
    expect(shopLinks({ language: 'en-US', timeZone: '' }).map((l) => l.url)).toEqual([
      'https://www.amazon.com/s?me=A2DSSUJJJHGC0W',
      'https://shop.myhome-control.de',
    ]);
    expect(shopLinks({ language: 'de-DE', timeZone: 'Europe/Berlin' }).map((l) => l.url)).toEqual([
      'https://wled.shop',
      'https://shop.myhome-control.de',
    ]);
  });

  it('drops the Amazon link everywhere once northAmerica.enabled is false (planned change)', () => {
    const off = { ...shop, northAmerica: { ...shop.northAmerica, enabled: false } };
    expect(shopLinks({ language: 'en-US', timeZone: 'America/New_York' }, off).map((l) => l.url)).toEqual([
      'https://wled.shop',
      'https://shop.myhome-control.de',
    ]);
  });
});

describe('language detection (G-11, G-12)', () => {
  const de_en = ['de', 'en'] as const;
  it('prefers ?lang= over the saved choice and the browser', () => {
    expect(detectLanguage(de_en, { search: '?lang=de', saved: 'en', browser: ['en-US'] })).toBe('de');
  });
  it('uses the saved choice, then the browser languages', () => {
    expect(detectLanguage(de_en, { search: '', saved: 'de', browser: ['en-US'] })).toBe('de');
    expect(detectLanguage(de_en, { search: '', saved: null, browser: ['fr-FR', 'de-AT'] })).toBe('de');
  });
  it('falls back to English for unsupported languages', () => {
    expect(detectLanguage(de_en, { search: '?lang=xx', saved: 'it', browser: ['fr-FR'] })).toBe('en');
  });
  it('maps Ukrainian browser locale "uk" to the FAQ language code "ua"', () => {
    expect(detectLanguage(['de', 'en', 'ru', 'ua'], { search: '', saved: null, browser: ['uk-UA'] })).toBe('ua');
  });
});

describe('theme (G-07)', () => {
  it('follows the system unless chosen', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
  });
  it('index.html contains the same boot script as theme.ts (no flash of the wrong theme)', () => {
    expect(readFileSync('index.html', 'utf8')).toContain(THEME_BOOT_SCRIPT);
  });
});

describe('visitor counter (G-23)', () => {
  it('never counts in development, tests or automated browsers', () => {
    const base = { dev: false, mode: 'production', webdriver: false };
    expect(shouldCount(base)).toBe(true);
    expect(shouldCount({ ...base, dev: true })).toBe(false);
    expect(shouldCount({ ...base, preview: true })).toBe(false); // G-39: previews are not counted
    expect(shouldCount({ ...base, mode: 'test' })).toBe(false);
    expect(shouldCount({ ...base, webdriver: true })).toBe(false);
  });
  it('stores nothing on the device and removes the legacy flag (§ 25 TDDDG)', () => {
    localStorage.setItem(LEGACY_COUNTER_KEY, '1');
    countVisit();
    expect(localStorage.length).toBe(0);
    expect(readFileSync('src/shared/counter.ts', 'utf8')).not.toMatch(/localStorage\.setItem|sessionStorage|document\.cookie/);
  });
});

/** width and height from a WebP header (VP8, VP8L or VP8X) */
function webpSize(b: Buffer): [number, number] {
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') {
    const v = b.readUInt32LE(21);
    return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
  }
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  throw new Error(`unknown WebP chunk ${kind}`);
}

describe('carousel images (G-05)', () => {
  it('declares the real image size, so the browser reserves the right space', () => {
    for (const item of shop.carousel.items) {
      expect(webpSize(readFileSync(`public/${item.image}`)), item.image).toEqual([item.width, item.height]);
    }
  });
});

describe('favicons (G-38)', () => {
  const OWN = ['install', 'calculator', 'compile', 'faq'];
  it('every own site has a square SVG favicon in src/shared/favicons', () => {
    for (const id of [...OWN, 'tools']) {
      const svg = readFileSync(`src/shared/favicons/${id}.svg`, 'utf8');
      expect(svg, id).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 64 64">/);
    }
  });
  it('index.html links an existing favicon', () => {
    const href = /<link rel="icon" type="image\/svg\+xml" href="\/([^"]+)"/.exec(readFileSync('index.html', 'utf8'))?.[1];
    expect(href).toBeDefined();
    expect(readFileSync(href!, 'utf8')).toContain('<svg');
  });
});

describe('base path (G-39)', () => {
  it('normalizes BASE_PATH from configure-pages or by hand', async () => {
    const { basePath, isPreview } = await import('../../src/shared/basePath');
    expect(basePath(undefined)).toBe('/');
    expect(basePath('')).toBe('/');
    expect(basePath('/')).toBe('/');
    expect(basePath('/wled-install.github.io')).toBe('/wled-install.github.io/');
    expect(basePath('wled-faq.github.io/')).toBe('/wled-faq.github.io/');
    expect(isPreview('/')).toBe(false);
    expect(isPreview('/x/')).toBe(true);
  });
});
