import { expect, test } from '@playwright/test';

/**
 * Admin panel demo-role flows (Bangla-default): super admin sees every
 * module with ledger totals; accountant/editor are blocked from each
 * other's modules; staff land on /admin after login, donors on /account.
 */

async function loginAsSuper(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.getByLabel('ইমেইল *').fill('super@demo.fandauk.local');
  await page.getByLabel('পাসওয়ার্ড *').fill('demo1234');
  await page.getByRole('button', { name: 'সাইন ইন', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function switchRole(
  page: import('@playwright/test').Page,
  value: string,
) {
  // react-select: open the menu, then pick the option by its Bangla label.
  const labels: Record<string, string> = {
    super_admin: 'সুপার অ্যাডমিন',
    accountant: 'হিসাবরক্ষক',
    content_editor: 'কনটেন্ট সম্পাদক',
  };
  await page.getByLabel('ডেমো ভূমিকা').click();
  await page.getByRole('option', { name: labels[value] }).click();
  // role cookie refresh re-renders server components; give it a moment
  await page.waitForTimeout(800);
}

test('super admin sees dashboard, ledger totals and all modules', async ({
  page,
}) => {
  await loginAsSuper(page);
  await expect(page.getByText('ডেমো প্যানেল')).toBeVisible();
  await expect(page.getByText('মোট আয় (সব তহবিল)')).toBeVisible();
  await expect(page.getByText('ব্যবহারকারী ও ভূমিকা').first()).toBeVisible();

  await page.goto('/admin/accounts');
  await expect(page.getByText('এতিমদের খাবার')).toBeVisible();
  await expect(page.getByText('RCP-2026-914')).toBeVisible();
});

test('accountant cannot open content; editor cannot open accounts', async ({
  page,
}) => {
  await loginAsSuper(page);
  await switchRole(page, 'accountant');
  await page.goto('/admin/content');
  await expect(
    page.getByText('এই মডিউলে প্রবেশাধিকার নেই'),
  ).toBeVisible();

  await switchRole(page, 'content_editor');
  await page.goto('/admin/accounts');
  await expect(
    page.getByText('এই মডিউলে প্রবেশাধিকার নেই'),
  ).toBeVisible();

  await page.goto('/admin');
  await expect(page.getByText('পর্যালোচনা বাকি অনুরোধ')).toBeVisible();
});

test('signed-out visitor is sent to login; donor login lands on /account', async ({
  page,
}) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/login');
  await page.getByLabel('ইমেইল *').fill('donor@demo.fandauk.local');
  await page.getByLabel('পাসওয়ার্ড *').fill('demo1234');
  await page.getByRole('button', { name: 'সাইন ইন', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.goto('/admin');
  await expect(page).toHaveURL(/\/account$/);
});
