import { expect, test } from '@playwright/test';

/**
 * Browser flows (template UI): donate → pay → result, booking success,
 * demo login, language switch, tasbih persistence. Bangla-default.
 */

test('donate completes successfully through the mock gateway', async ({
  page,
}) => {
  await page.goto('/donate');
  await page
    .getByRole('button', { name: /কামিল মাদরাসা তহবিল/ })
    .click();
  await page.getByRole('button', { name: '৳১,০০০', exact: true }).click();
  await page.getByLabel('দাতার নাম *').fill('Playwright দাতা');
  await page.getByLabel('মোবাইল নম্বর *').fill('01700000000');
  await page
    .getByRole('button', { name: /পেমেন্টে এগিয়ে যান/ })
    .click();
  await expect(page).toHaveURL(/\/donate\/pay\?order=/);
  await page
    .getByRole('button', { name: /পেমেন্ট নিশ্চিত করুন/ })
    .click();
  await expect(page).toHaveURL(/\/donate\/result\?order=/);
  await expect(
    page.getByText('দান কবুল হয়েছে — জাযাকাল্লাহু খাইরান!'),
  ).toBeVisible();
  await expect(page.getByText(/DRB-/).first()).toBeVisible();
});

test('donate result shows pending when payment was not confirmed', async ({
  page,
}) => {
  await page.goto('/donate');
  await page.getByLabel('দাতার নাম *').fill('Playwright দাতা');
  await page.getByLabel('মোবাইল নম্বর *').fill('01700000000');
  await page
    .getByRole('button', { name: /পেমেন্টে এগিয়ে যান/ })
    .click();
  await expect(page).toHaveURL(/\/donate\/pay\?order=/);
  const orderId = new URL(page.url()).searchParams.get('order');
  await page.goto(`/donate/result?order=${orderId}`);
  await expect(page.getByText('যাচাই চলছে')).toBeVisible();
});

test('result page never trusts a status URL parameter', async ({ page }) => {
  await page.goto('/donate/result?status=success');
  await expect(page.getByText('অর্ডার পাওয়া যাচ্ছে না')).toBeVisible();
});

test('booking request shows the reference success panel', async ({
  page,
}) => {
  await page.goto('/mahfil/book?event=e2');
  await page.getByLabel('নাম *').fill('Playwright পরীক্ষক');
  await page.getByLabel('মোবাইল *').fill('01700000000');
  await page.getByLabel('জেলা / শহর *').fill('Brahmanbaria');
  await page
    .getByRole('button', { name: /বুকিং রিকোয়েস্ট পাঠান/ })
    .click();
  await expect(
    page.getByText('বুকিং রিকোয়েস্ট গৃহীত হয়েছে!'),
  ).toBeVisible();
  await expect(page.getByText(/FDS-BK-/).first()).toBeVisible();
});

test('demo login reaches the donor dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('ইমেইল *').fill('abdullah.murid@example.com');
  await page.getByLabel('পাসওয়ার্ড *').fill('demo1234');
  await page.getByRole('button', { name: 'সাইন ইন', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText('মোঃ নমুনা উত্তম')).toBeVisible();
});

test('language switch goes to English', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('banner')
    .getByRole('link', { name: 'language' })
    .click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(
    page.getByRole('heading', { name: 'Fandauk Darbar Sharif' }),
  ).toBeVisible();
});

test('tasbih count persists across reload', async ({ page }) => {
  await page.goto('/tools/tasbih');
  const tap = page.getByRole('button', { name: 'count tasbih' });
  await tap.click();
  await tap.click();
  await tap.click();
  await expect(page.locator('#tas-count')).toHaveText('৩');
  await page.reload();
  await expect(page.locator('#tas-count')).toHaveText('৩');
});
