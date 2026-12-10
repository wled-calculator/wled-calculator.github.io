// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppFooter, AppHeader, initI18n, type SiteConfig } from '../../src/shared';

const site: SiteConfig = {
  tool: 'faq',
  title: { de: 'WLED FAQ', en: 'WLED FAQ' },
  languages: ['de', 'en', 'ru', 'ua'],
  legal: {},
  counter: false,
};

describe('shared shell renders without a browser (prerendered FAQ pages)', () => {
  it('renders header and footer in Node with a fixed language from the URL', () => {
    initI18n(site.languages, {}, { lng: 'ru' });
    const html = renderToString(
      <>
        <AppHeader site={site} onLanguageChange={() => undefined} />
        <AppFooter site={site} />
      </>,
    );
    expect(html).toContain('Полезная информация');
    expect(html).toContain('ЧАВО');
    // theme select starts at "system" on the server; the browser switches after hydration
    expect(html).toMatch(/<option value="system" selected/);
    // carousel starts playing on the server (reduced motion is read after mount)
    expect(html).toContain('Пауза');
  });

  it('has RU and UA texts for every shared key', async () => {
    const keys = (o: object, p = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v as object, `${p}${k}.`) : [`${p}${k}`]));
    const de = keys((await import('../../src/shared/i18n/shared.de.json')).default);
    for (const l of ['en', 'ru', 'ua']) expect(keys((await import(`../../src/shared/i18n/shared.${l}.json`)).default), l).toEqual(de);
  });
});
