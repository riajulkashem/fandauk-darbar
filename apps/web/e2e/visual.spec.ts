import { expect, test } from '@playwright/test';

/**
 * Visual-layout regression (template UI): no horizontal overflow at
 * phone (360px) or desktop (1280px), the bottom player bar is present
 * on mobile, and the header donate button hides below md.
 */
const ROUTES = [
  '/',
  '/mahfil',
  '/donate',
  '/gallery',
  '/tools/prayer-times',
  '/tools/zakat',
  '/activities',
  '/notices',
];

for (const width of [360, 1280]) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const failures: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: 'load' });
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      if (scrollWidth > innerWidth + 1) {
        failures.push(`${route}: ${scrollWidth} > ${innerWidth}`);
      }
    }
    expect(failures).toEqual([]);
  });
}

test('player bar shows on mobile and header donate hides', async ({
  page,
}) => {
  const headerDonate = page
    .getByRole('banner')
    .getByRole('link', { name: 'দান', exact: true });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await expect(page.locator('#player-bar')).toBeVisible();
  await expect(headerDonate).toBeHidden();

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(headerDonate).toBeVisible();
});
