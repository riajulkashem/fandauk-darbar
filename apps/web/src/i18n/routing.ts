import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['bn', 'en'],
  defaultLocale: 'bn',
  // Bangla (default) is served unprefixed: /, /donate, /mahfil ...
  // English is prefixed: /en, /en/donate, ...
  localePrefix: 'as-needed',
  // Detection OFF: with it on, an NEXT_LOCALE=en cookie makes the
  // middleware 307-redirect unprefixed URLs (/donate) back to /en/donate,
  // so the EN→BN switcher link appears to do nothing. The explicit
  // switcher (header/footer/topbar) is the only locale chooser; bn
  // remains the default for every unprefixed visit.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
