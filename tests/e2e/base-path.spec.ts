import { expect, test } from '@playwright/test';
import { basePath } from '../../src/shared/basePath';

// Runs only via `npm run e2e:base` (G-39): the site built for a preview under "/<repo>/".
const BASE = basePath(process.env.BASE_PATH);
test.skip(BASE === '/', 'nur mit BASE_PATH (npm run e2e:base)');

test('preview build works under its base path and is not indexed', async ({ page }) => {
  const outside: string[] = [];
  const failed: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.hostname === 'localhost' && !u.pathname.startsWith(BASE)) outside.push(u.pathname);
  });
  page.on('response', (r) => {
    if (new URL(r.url()).hostname === 'localhost' && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(BASE);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(outside, 'Anfragen außerhalb des Basispfads').toEqual([]);
  expect(failed, 'fehlgeschlagene Anfragen').toEqual([]);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  // the favicon is served below the base path too
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(icon?.startsWith(BASE) || icon?.startsWith('data:')).toBe(true);
});

test('examples page and its pictures work under the base path', async ({ page }) => {
  const failed: string[] = [];
  page.on('response', (r) => {
    if (new URL(r.url()).hostname === 'localhost' && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(`${BASE}examples_de.html`);
  const img = page.locator('.wled-example-img').first();
  await img.scrollIntoViewIfNeeded();
  await expect(img).toHaveJSProperty('complete', true);
  expect((await img.getAttribute('src'))?.startsWith(`${BASE}examples/`)).toBe(true);
  const open = page.getByRole('link', { name: 'Im Rechner öffnen' }).first();
  expect((await open.getAttribute('href'))?.startsWith(`${BASE}?led=`)).toBe(true);
  expect(failed).toEqual([]);
});
