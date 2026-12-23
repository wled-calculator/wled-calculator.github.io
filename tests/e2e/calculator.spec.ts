import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { loadAllImages } from './helpers';

/** no serious or critical axe findings (AGENTS.md DoD) */
async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

const INJ = 'led=ws2812b-5v&m=10&d=60&c=rgb&w=150&std=eu';
const VIEWS = [
  { name: 'result', path: `/?${INJ}`, ready: 'Ergebnis' },
  { name: 'injections', path: `/?${INJ}`, ready: 'Ergebnis', click: 'plan-injections' },
  { name: 'compact', path: `/?${INJ}&view=compact`, ready: 'Ergebnis' },
  { name: 'examples', path: '/examples_de.html', ready: null },
] as const;

for (const [lang, theme] of [
  ['de', 'light'],
  ['en', 'dark'],
] as const) {
  for (const v of VIEWS) {
    test(`${v.name} ${lang} ${theme}: accessible, stable look`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('wled-theme', t), theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const path = v.name === 'examples' ? `/examples_${lang}.html` : `${v.path}&lang=${lang}`;
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', theme);
      if (v.name !== 'examples') await expect(page.locator('#results')).toBeVisible();
      if ('click' in v) await page.getByTestId(v.click).click();
      await axe(page);
      if (v.name !== 'examples') await loadAllImages(page);
      // examples: viewport only, the pictures further down load lazily
      await expect(page).toHaveScreenshot(`${v.name}-${lang}-${theme}.png`, { fullPage: v.name !== 'examples', animations: 'disabled' });
    });
  }
}

test('guided flow: type → amount → colour → supply → result', async ({ page }) => {
  await page.goto('/?lang=de');
  await page.locator('[data-led="ws2815-12v"]').click();
  await page.getByTestId('length').fill('5');
  await page.getByTestId('next').click();
  await page
    .getByRole('group', { name: /Mit welcher Farbe/ })
    .getByRole('button', { name: /^RGB Weiß/ })
    .click();
  await page.getByTestId('next').click();
  await page.getByRole('button', { name: 'EU (mm²)' }).click();
  await page.getByTestId('wire-length').fill('2');
  await expect(page.getByTestId('power')).toContainText('W');
  await expect(page).toHaveURL(/led=ws2815-12v/);
  await expect(page).toHaveURL(/m=5/);
  await expect(page).toHaveURL(/w=200/);
  // the link reproduces the same result
  const power = await page.getByTestId('power').textContent();
  await page.reload();
  await expect(page.getByTestId('power')).toHaveText(power!);
});

test('phones: result bar jumps to the result (CAL-02)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'nur Handy');
  await page.goto(`/?${INJ}&lang=de`);
  const bar = page.getByTestId('result-bar');
  await expect(bar).toBeVisible();
  await bar.click();
  await expect(page.locator('#h-results')).toBeInViewport();
});

test('no horizontal scrolling in any view (G-06)', async ({ page }) => {
  for (const path of ['/?lang=de', `/?${INJ}&lang=de`, `/?${INJ}&view=compact&lang=de`, '/examples_de.html']) {
    await page.goto(path);
    if (path.includes('led=') && !path.includes('view=compact')) await page.getByTestId('plan-injections').click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('legacy URLs keep working (hard rule 1)', async ({ page }) => {
  for (const [path, lang] of [
    ['/', null],
    ['/index.html', null],
    ['/?lang=deutsch', 'de'],
    ['/?lang=english', 'en'],
    ['/examples_de.html', 'de'],
    ['/examples_en.html', 'en'],
    ['/examples_en.html#Example3', 'en'],
  ] as const) {
    const res = await page.goto(path);
    // a hash change on the same document has no response
    if (res) expect(res.status(), path).toBe(200);
    await expect(page.getByRole('heading', { level: 1 }).or(page.locator('.wled-rainbow')).first()).toBeVisible();
    if (lang) await expect(page.locator('html'), path).toHaveAttribute('lang', lang);
  }
  await expect(page.locator('#Example3')).toBeVisible();
});

test('example "open in calculator" carries all inputs', async ({ page }) => {
  await page.goto('/examples_de.html');
  const first = page.locator('.wled-example-calc').first();
  const power = (await first.locator('dd').first().textContent())!.split('·')[0]!.trim();
  await first.getByRole('link', { name: 'Im Rechner öffnen' }).click();
  await expect(page.getByTestId('power')).toHaveText(power);
});

test('example pictures load (CAL-06)', async ({ page }) => {
  const failed: string[] = [];
  page.on('response', (r) => r.status() >= 400 && failed.push(r.url()));
  await page.goto('/examples_en.html');
  for (const img of await page.locator('.wled-example-img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveJSProperty('complete', true);
    expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  }
  expect(failed).toEqual([]);
});

test('no request to external hosts on the examples page (G-24)', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).hostname !== 'localhost') external.push(r.url());
  });
  await page.goto('/examples_de.html');
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});

test('compact view (CAL-33): switch, pick a type by keyboard, link and reload keep the view', async ({ page }) => {
  await page.goto(`/?${INJ}&lang=de`);
  const power = await page.getByTestId('power').textContent();
  await page.getByRole('button', { name: 'Kompakt' }).click();
  await expect(page).toHaveURL(/view=compact/);
  // same calculation, injections as a table, sketch folded
  await expect(page.getByTestId('power')).toHaveText(power!);
  await expect(page.locator('[data-testid^="inj-"]')).toHaveCount(4);
  await expect(page.getByTestId('c-sketch')).not.toHaveAttribute('open');
  // type picker: search, arrows, Enter; the list is accessible while open
  await page.getByTestId('type-picker').click();
  await page.keyboard.type('2815');
  await expect(page.locator('[data-led-option]')).toHaveCount(2);
  await axe(page);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/led=ws2815-12v/);
  await expect(page.getByTestId('type-picker')).toBeFocused();
  // the browser remembers the view, also without the parameter
  await page.goto('/?lang=de');
  await expect(page.getByRole('button', { name: 'Kompakt' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Geführt' }).click();
  await page.goto('/?lang=de');
  await expect(page.getByRole('button', { name: 'Geführt' })).toHaveAttribute('aria-pressed', 'true');
});

// states with warnings and errors, in both themes: texts must stay readable (TODO 107)
const TOO_MUCH = 'led=ws2812b-5v&m=100&d=60&c=rgb&w=3000&std=eu';
const LONG_WIRES = `${INJ}&inj=5000.5000.5000.5000`;
const STATES: Record<string, { query: string; step?: string }> = {
  'no injection needed': { query: 'led=ws2812b-5v&m=1&d=60&c=rgb&w=50&std=eu' },
  'type step': { query: INJ, step: 'type' },
  'amount step': { query: INJ, step: 'amount' },
  'color step': { query: INJ, step: 'color' },
  'supply step': { query: INJ, step: 'supply' },
  'injection wires too long': { query: LONG_WIRES, step: 'injections' },
  'injection wires too long, compact': { query: `${LONG_WIRES}&view=compact` },
  'supply not possible': { query: TOO_MUCH },
  'supply not possible, compact': { query: `${TOO_MUCH}&view=compact` },
};
for (const theme of ['light', 'dark'] as const) {
  for (const [name, { query, step }] of Object.entries(STATES)) {
    test(`readable ${theme}: ${name}`, async ({ page }, info) => {
      await page.addInitScript((t) => localStorage.setItem('wled-theme', t), theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/?${query}&lang=de`);
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', theme);
      await expect(page.locator('#results')).toBeVisible();
      if (step) await page.locator(`[data-step="${step}"]`).click();
      await page.evaluate(() => document.querySelectorAll('main details').forEach((d) => d.setAttribute('open', '')));
      if (/wires|not possible/.test(name)) await expect(page.locator('.text-danger').first()).toBeVisible();
      await page.mouse.move(0, 0); // hover colours would hide a problem
      await page.screenshot({ fullPage: true, path: info.outputPath('page.png') });
      await axe(page);
    });
  }
}

// Paper is white and browsers print without backgrounds: the dark mode must print like the light one (TODO 108)
const PRINTED = {
  guided: `/?${LONG_WIRES}&lang=de`,
  compact: `/?${LONG_WIRES}&lang=de&view=compact`,
  examples: '/examples_de.html',
};
for (const [view, path] of Object.entries(PRINTED)) {
  test(`print from dark mode uses the light colours (CAL-07): ${view}`, async ({ page }) => {
    // page.pdf() really prints: the browser fires beforeprint/afterprint itself, colours are read in between
    const printed = async (theme: string) => {
      await page.goto(path);
      await page.evaluate((t) => localStorage.setItem('wled-theme', t), theme);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', theme);
      await expect(page.locator('main h1').first()).toBeVisible();
      await page.evaluate(() => {
        const w = window as unknown as { printed?: { all: string[]; white: string[] } };
        matchMedia('print').addEventListener('change', (e) => {
          if (!e.matches) return;
          const shown = [...document.querySelectorAll<HTMLElement>('body, main, main *')].filter((el) => el.getClientRects().length);
          w.printed = {
            all: shown.map((el) => {
              const c = getComputedStyle(el);
              return [el.tagName, c.color, c.fill, c.stroke, c.borderTopColor].join(' ');
            }),
            white: shown
              .filter((el) => el instanceof HTMLElement && getComputedStyle(el).color === 'rgb(255, 255, 255)')
              .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()))
              .map((el) => el.outerHTML.slice(0, 120)),
          };
        });
      });
      // a focused filled button must not lose its text either
      const button = page.locator('main .btn-primary:visible').first();
      await page.keyboard.press('Tab');
      await button.focus();
      await expect(button).toBeFocused();
      await page.pdf();
      const result = await page.evaluate(() => (window as unknown as { printed?: { all: string[]; white: string[] } }).printed);
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', theme);
      expect(result?.white).toEqual([]);
      return result!.all;
    };
    const light = await printed('light');
    expect(light.length).toBeGreaterThan(20);
    expect(await printed('dark')).toEqual(light);
  });
}

test('print: the guided result starts below the title and uses the whole paper (TODO 111)', async ({ page }) => {
  await page.goto(`/?${INJ}&lang=de`);
  await expect(page.locator('#results .wled-diagram svg')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  // no page count: it would depend on the fonts of the machine
  await expect(page.locator('main > .row')).toHaveCSS('display', 'block'); // a flex row leaves page 1 empty
  await expect(page.locator('main')).toHaveCSS('max-width', 'none');
  await expect(page.locator('main')).toHaveCSS('padding-bottom', '0px');
  await expect(page.getByTestId('plan-injections')).toBeHidden();
  const gap = await page.evaluate(() => {
    const top = document.querySelector('#results')!.getBoundingClientRect().top;
    return top - document.querySelector('main > p')!.getBoundingClientRect().bottom;
  });
  expect(gap).toBeLessThan(60);
});

test('print: the injection step prints its sketch, the plan and the result (TODO 113)', async ({ page }) => {
  await page.goto(`/?${INJ}&lang=de`);
  await page.locator('[data-step="injections"]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('main .wled-diagram svg').filter({ visible: true })).toHaveCount(1);
  for (const n of [1, 2, 3, 4]) await expect(page.getByTestId(`inj-${n}`)).toBeVisible();
  await expect(page.locator('#results')).toBeVisible();
  await expect(page.locator('main .form-switch')).toBeHidden();
  // layout that keeps cards from overlapping at page breaks, two cards side by side on A4
  await expect(page.locator('.wled-step-print section')).toHaveCSS('display', 'block');
  await page.setViewportSize({ width: 718, height: 1000 });
  const top = async (n: number) => (await page.getByTestId(`inj-${n}`).boundingBox())!.y;
  expect(await top(2)).toBeCloseTo(await top(1), 0);
  // the other steps are only inputs and stay off the paper
  await page.emulateMedia({ media: 'screen' });
  await page.locator('[data-step="supply"]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.wled-step')).toBeHidden();
  await expect(page.locator('main .wled-diagram svg').filter({ visible: true })).toHaveCount(1);
});

test('print: a wide sketch fits on the paper, impossible plans are not printed (TODO 113)', async ({ page }) => {
  await page.goto('/?led=ws2812b-5v&m=40&d=60&c=rgb&w=150&std=eu&lang=de');
  await page.locator('[data-step="injections"]').click();
  await expect(page.getByTestId('inj-12')).toBeVisible();
  await page.setViewportSize({ width: 718, height: 1000 }); // A4 with 10 mm margins
  await page.emulateMedia({ media: 'print' });
  const cut = await page.locator('main .wled-diagram-scroll').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(cut).toBeLessThanOrEqual(0);

  await page.emulateMedia({ media: 'screen' });
  await page.goto(`/?${TOO_MUCH}&lang=de`);
  await page.locator('[data-step="injections"]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.wled-step')).toBeHidden();
  await expect(page.locator('main .wled-diagram svg').filter({ visible: true })).toHaveCount(1);
});

test('print: an opened "i" keeps its letter without background (TODO 112)', async ({ page }) => {
  await page.goto(`/?${INJ}&lang=de&view=compact`);
  const info = page.locator('.wled-info').first();
  await info.click();
  await expect(info).toHaveAttribute('aria-expanded', 'true');
  await page.emulateMedia({ media: 'print' });
  await expect(info).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(info).not.toHaveCSS('color', 'rgb(255, 255, 255)');
});

test('sketch: the plus wire is readable in dark mode, at least 3:1 (TODO 109)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wled-theme', 'dark'));
  await page.goto(`/?${INJ}&lang=de`);
  await expect(page.locator('#results .wled-d-pos').first()).toBeAttached();
  const ratios = await page.evaluate(() => {
    const lum = (rgb: string) => {
      const [r, g, b] = rgb
        .match(/\d+/g)!
        .slice(0, 3)
        .map((x) => Number(x) / 255)
        .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const css = (sel: string) => getComputedStyle(document.querySelector(sel)!);
    const wire = lum(css('#results .wled-d-pos').stroke);
    const node = lum(css('#results .wled-d-node-pos').fill);
    const grounds = [css('body').backgroundColor, css('#results .wled-d-dist').fill].map(lum);
    return [wire, node].flatMap((c) => grounds.map((g) => (Math.max(c, g) + 0.05) / (Math.min(c, g) + 0.05)));
  });
  expect(Math.min(...ratios)).toBeGreaterThanOrEqual(3);
});
