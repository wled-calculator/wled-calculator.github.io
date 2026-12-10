import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { imprint, pick, privacyHtml, type SiteConfig } from '../../src/shared';
import privacy from '../../src/shared/legal/privacy.json';

const h = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

describe('shared imprint (docs/rechtstexte-pruefung.md 3.2)', () => {
  it('keeps the approved wording (hard rule 3): a change needs the owner and a new hash here', () => {
    expect({ de: h(imprint.de), en: h(imprint.en) }).toEqual({ de: 'c35be17bebf21095', en: '72804c3231525b1e' });
  });

  it('names the current law, the trade name and the VAT ID in both languages', () => {
    expect(imprint.de).toContain('§ 5 DDG');
    expect(imprint.en).toContain('Section 5 of the German Digital Services Act (DDG)');
    for (const text of [imprint.de, imprint.en]) {
      expect(text).toContain('MyHome-Control, Dr.-Ing. Wladislaw Waag');
      expect(text).toContain('DE350481882');
      expect(text).toMatch(/18 (Abs\. 2|\(2\)).*MStV/);
      expect(text).toMatch(/mailto:[^"@]+@[^"]+"/);
    }
  });

  it('shows the English text for Russian and Ukrainian', () => {
    expect(pick(imprint, 'ru')).toBe(imprint.en);
    expect(pick(imprint, 'ua')).toBe(imprint.en);
  });

  it('no legal text refers to the repealed TMG any more', () => {
    for (const f of ['imprint.json', 'privacy.json']) expect(readFileSync(`src/shared/legal/${f}`, 'utf8')).not.toMatch(/\bTMG\b/);
  });
});

describe('shared privacy policy (docs/rechtstexte-pruefung.md 5.3)', () => {
  const site = (over: Partial<SiteConfig> = {}): SiteConfig => ({
    tool: 'faq',
    title: { de: 'x', en: 'x' },
    languages: ['de', 'en'],
    legal: {},
    counter: true,
    ...over,
  });

  it('keeps the approved wording (hard rule 3): a change needs the owner and a new hash here', () => {
    expect({ de: h(JSON.stringify(privacy.de)), en: h(JSON.stringify(privacy.en)) }).toEqual({
      de: '96f9c6147ec10ebd', // visitor counter once per visitor and day (variant 2), approved by the owner 2026-12-06, DE/EN aligned on owner request
      en: '9ef043b8aa5f57a8',
    });
  });

  it('names the own domain of every site, from tools.json', () => {
    for (const [tool, host] of [
      ['install', 'wled-install.github.io'],
      ['calculator', 'wled-calculator.github.io'],
      ['compile', 'wled-compile.github.io'],
      ['faq', 'wled-faq.github.io'],
    ] as const) {
      const html = privacyHtml(site({ tool }), 'de');
      expect(html).toContain(`Diese Seite (${host})`);
      expect(html).not.toContain('{{site}}');
    }
  });

  it('describes the counter without device storage and the log deletion by the host', () => {
    const de = privacyHtml(site(), 'de');
    expect(de).toContain('nichts auf Ihrem Gerät gespeichert');
    expect(de).toContain('nach seinen technischen Vorgaben automatisch');
    expect(privacyHtml(site({ counter: false }), 'de')).not.toContain('Besucherzähler');
  });

  it('adds the USB sentence and the site section only where configured, inside closed paragraphs', () => {
    expect(privacyHtml(site(), 'en')).not.toContain('Web Serial');
    const html = privacyHtml(site({ legal: { webSerial: true, privacyAddendum: { de: '<p>EXTRA</p>', en: '<p>EXTRA</p>' } } }), 'en');
    expect(html).toContain('Web Serial');
    expect(html.indexOf('EXTRA')).toBeGreaterThan(html.indexOf('Visitor counter'));
    expect(html.indexOf('EXTRA')).toBeLessThan(html.indexOf('Storage in your browser'));
    expect(html.match(/<p>/g)?.length).toBe(html.match(/<\/p>/g)?.length);
  });

  it('names the stored choices: language and appearance by default, the approved site wording where set (Calculator: view)', () => {
    expect(privacyHtml(site(), 'de')).toContain(
      'Wenn Sie eine Sprache oder Darstellung (hell/dunkel) wählen, speichert die Seite diese Wahl',
    );
    expect(privacyHtml(site(), 'en')).toContain('If you choose a language or appearance (light/dark), the site stores this choice');
    const view = {
      de: 'eine Sprache, Darstellung (hell/dunkel) oder Ansicht (geführt/kompakt)',
      en: 'a language, appearance (light/dark) or view (guided/compact)',
    };
    expect(privacyHtml(site({ legal: { storageChoices: view } }), 'de')).toContain(`Wenn Sie ${view.de} wählen,`);
    expect(privacyHtml(site({ legal: { storageChoices: view } }), 'en')).toContain(`If you choose ${view.en},`);
    expect(privacyHtml(site(), 'de')).not.toContain('{{choices}}');
  });

  it('drops the wrong statements of the legacy text and uses English for ru/ua', () => {
    const de = privacyHtml(site(), 'de');
    expect(de).not.toMatch(/keinerlei personenbezogen/);
    expect(de).not.toContain('wled-installer');
    expect(de).toContain('BayLDA');
    expect(privacyHtml(site(), 'ru')).toBe(privacyHtml(site(), 'en'));
  });
});

describe('Calculator privacy policy (TODO 48)', () => {
  it('also names the stored view (guided/compact, CAL-33) in the approved wording', async () => {
    const { site } = await import('../../src/app/site');
    expect(privacyHtml(site, 'de')).toContain('Wenn Sie eine Sprache, Darstellung (hell/dunkel) oder Ansicht (geführt/kompakt) wählen,');
    expect(privacyHtml(site, 'en')).toContain('If you choose a language, appearance (light/dark) or view (guided/compact),');
  });
});
