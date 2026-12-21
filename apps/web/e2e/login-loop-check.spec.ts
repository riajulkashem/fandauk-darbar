import { expect, test } from '@playwright/test';

/**
 * Regression: stale API token + stale localStorage session used to
 * bounce /login <-> /admin forever. The form must now stay put and
 * clear the stale client session.
 */
// API-mode-only regression (mock-mode demo redirect is by design).
test.skip(
  process.env.NEXT_PUBLIC_USE_API !== '1',
  'requires NEXT_PUBLIC_USE_API=1',
);

test('stale session does not loop login', async ({ page }) => {
  await page.context().addCookies([
    {
      name: 'darbar-api-token',
      value: 'stale-invalid-token',
      url: 'http://localhost:3000',
    },
  ]);
  await page.addInitScript(() => {
    localStorage.setItem(
      'darbar-mock-session',
      JSON.stringify({ donorId: 'x', email: 'old@test.local' }),
    );
    localStorage.setItem('darbar-api-token', 'stale-invalid-token');
    localStorage.setItem('darbar-api-role', 'super_admin');
  });
  await page.goto('/login');
  // Give any redirect loop time to happen (it must not).
  await page.waitForTimeout(3000);
  expect(new URL(page.url()).pathname).toBe('/login');
  await expect(page.getByLabel(/ইমেইল|Email/).first()).toBeVisible();
  const stored = await page.evaluate(() =>
    localStorage.getItem('darbar-mock-session'),
  );
  expect(stored).toBeNull();

  // Direct /admin visit with the stale cookie lands on /login and stays.
  await page.goto('/admin');
  await page.waitForTimeout(1500);
  expect(new URL(page.url()).pathname).toBe('/login');
});
