import type { Page } from '@playwright/test';

/** lazy pictures (carousel, examples) would otherwise appear while a full-page screenshot is taken */
export async function loadAllImages(page: Page) {
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')];
    for (const i of imgs) i.loading = 'eager';
    await Promise.all(
      imgs.map((i) =>
        i.complete
          ? null
          : new Promise((resolve) => {
              i.addEventListener('load', resolve, { once: true });
              i.addEventListener('error', resolve, { once: true });
            }),
      ),
    );
    await Promise.all(imgs.map((i) => i.decode().catch(() => null)));
  });
}
