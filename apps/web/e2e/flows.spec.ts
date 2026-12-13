import { expect, test } from '@playwright/test';

/**
 * Browser flows that curl cannot reach (final plan §10):
 * donate success/pending, mahfil booking slot flip, OTP login,
 * language switch, tasbih persistence. Bangla-default UI.
 */

test('donate completes successfully through the mock gateway', async ({
  page,
}) => {
  await page.goto('/donate');
  await page.getByText('হাফিজিয়া মাদ্রাসা', { exact: true }).click();
  await page.getByRole('button', { name: '৳১,০০০' }).click();
  await page.getByRole('button', { name: 'পেমেন্ট করুন' }).click();
  await expect(page).toHaveURL(/\/donate\/pay\?order=/);
  await page
    .getByRole('button', { name: 'সফল হিসেবে সম্পন্ন করুন' })
    .click();
  await expect(page).toHaveURL(/\/donate\/result\?order=/);
  await expect(
    page.getByText('দান সম্পন্ন হয়েছে — ধন্যবাদ'),
  ).toBeVisible();
  await expect(page.getByText(/DRB-/).first()).toBeVisible();
});

test('donate result shows pending when no gateway outcome was chosen', async ({
  page,
}) => {
  await page.goto('/donate');
  await page.getByRole('button', { name: 'পেমেন্ট করুন' }).click();
  await expect(page).toHaveURL(/\/donate\/pay\?order=/);
  await page.getByRole('button', { name: /সিদ্ধান্ত ছাড়া/ }).click();
  await expect(page.getByText('যাচাই চলছে')).toBeVisible();
});

test('result page never trusts a status URL parameter', async ({ page }) => {
  await page.goto('/donate/result?status=success');
  await expect(page.getByText('অর্ডার পাওয়া যাচ্ছে না')).toBeVisible();
});

test('mahfil booking flips the slot to requested on the calendar', async ({
  page,
}) => {
  await page.goto('/mahfil/book?slot=slot-dec-monthly');
  await page.getByLabel('আপনার নাম').fill('Playwright পরীক্ষক');
  await page.getByLabel('মোবাইল নম্বর').fill('01700000000');
  await page.getByLabel('গ্রাম', { exact: true }).fill('Fandauk');
  await page.getByLabel('জেলা', { exact: true }).fill('Brahmanbaria');
  await page.locator('#booking-preferred').fill('2026-12-19');
  await page.locator('#booking-event-type').selectOption('monthly');
  await page.getByRole('button', { name: 'অনুরোধ পাঠান' }).click();
  await expect(
    page.getByText(
      'আপনার অনুরোধ পাওয়া গেছে। দরবার থেকে যোগাযোগ করে নিশ্চিত করা হবে।',
    ),
  ).toBeVisible();

  await page.goto('/mahfil');
  const ticket = page
    .locator('article', { hasText: 'মাসিক মাহফিল ও জিকির মজলিস' })
    .filter({ hasText: '১৯' });
  await expect(ticket).toContainText('অনুরোধ করা হয়েছে');
});

test('OTP login reaches the donor dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('মোবাইল নম্বর').fill('01700000000');
  await page.getByRole('button', { name: 'কোড পাঠান' }).click();
  const code = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('darbar-mock-otp') ?? '{}').code as string,
  );
  expect(code).toBeTruthy();
  await page.getByLabel('ওয়ান-টাইম কোড (OTP)').fill(code);
  await page.getByRole('button', { name: 'যাচাই করুন' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText('মোঃ নমুনা উত্তম')).toBeVisible();
});

test('language switch goes to English', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'EN', exact: true }).first().click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(
    page.getByRole('heading', { name: 'Fandauk Darbar Sharif' }),
  ).toBeVisible();
});

test('tasbih count persists across reload', async ({ page }) => {
  await page.goto('/tools/tasbih');
  const tap = page.getByRole('button', { name: /গণনা করতে বৃত্তে চাপ দিন/ });
  await tap.click();
  await tap.click();
  await tap.click();
  await expect(page.getByText('৩', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('৩', { exact: true })).toBeVisible();
});
