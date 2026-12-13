import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['bn', 'en'],
  defaultLocale: 'bn',
  // Bangla (default) is served unprefixed: /, /donate, /mahfil ...
  // English is prefixed: /en, /en/donate, ...
  localePrefix: 'as-needed',
});

export type Locale = (typeof routing.locales)[number];
