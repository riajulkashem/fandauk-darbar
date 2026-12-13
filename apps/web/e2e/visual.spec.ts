import { expect, test } from '@playwright/test';

/**
 * Visual-layout regression (M8 gap closure): no horizontal overflow at
 * phone (360px) or desktop (1280px) widths, and the mobile-only chrome
 * (BottomBar, header donate CTA) appears/disappears at the right widths.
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

test('bottom bar shows on mobile and header donate hides', async ({
  page,
}) => {
  const bottomMahfil = page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'মাহফিল', exact: true });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await expect(bottomMahfil).toBeVisible();
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'দান করুন' }),
  ).toBeHidden();

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(bottomMahfil).toBeHidden();
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'দান করুন' }),
  ).toBeVisible();
});
