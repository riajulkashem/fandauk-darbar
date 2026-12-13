import { expect, test } from '@playwright/test';

/**
 * Admin panel demo-role flows (Bangla-default): super admin sees every
 * module with ledger totals; accountant/editor are blocked from each
 * other's modules; donor_member only ever sees their own records.
 */

async function switchRole(
  page: import('@playwright/test').Page,
  value: string,
) {
  await page.getByLabel('ডেমো ভূমিকা').selectOption(value);
  // role cookie refresh re-renders server components; give it a moment
  await page.waitForTimeout(800);
}

test('super admin sees dashboard, ledger totals and all modules', async ({
  page,
}) => {
  await page.goto('/admin');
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
  await page.goto('/admin');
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

test('donor_member demo view only shows their own donations', async ({
  page,
}) => {
  await page.goto('/admin');
  await switchRole(page, 'donor_member');
  await page.goto('/admin/donations');
  await expect(page.getByText('মোঃ নমুনা উত্তম').first()).toBeVisible();
  await expect(page.getByText(/রফিকুল ইসলাম \(নমুনা\)/)).toHaveCount(0);
});
