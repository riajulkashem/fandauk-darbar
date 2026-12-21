import { defineConfig } from '@playwright/test';

/**
 * E2E (final plan §10): production build + start, Bangla-default flows.
 * Run with `pnpm e2e` (Chromium installed via `pnpm exec playwright install chromium`).
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 1,
  reporter: 'line',
  use: {
    baseURL: 'http://localhost:3100',
    // Bangla-first site: pin browser locale so next-intl serves bn (plan §10 E2E in bn)
    locale: 'bn-BD',
  },
  webServer: {
    command: 'pnpm build && pnpm start',
    url: 'http://localhost:3100',
    reuseExistingServer: false,
    timeout: 240_000,
    env: { PORT: '3100', NEXT_PUBLIC_USE_API: '0', ALLOW_TEMPLATE_DATA: '1' },
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
