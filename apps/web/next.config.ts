import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Fail loudly on production builds unless API mode is explicitly enabled
// (or ALLOW_TEMPLATE_DATA=1 is explicitly set for static demo deployments).
const isProdBuild =
  process.env.NODE_ENV === 'production' &&
  process.argv.some((arg) => arg === 'build');
if (
  isProdBuild &&
  process.env.NEXT_PUBLIC_USE_API !== '1' &&
  process.env.ALLOW_TEMPLATE_DATA !== '1'
) {
  throw new Error(
    'Production build requires NEXT_PUBLIC_USE_API=1 (set ALLOW_TEMPLATE_DATA=1 only for intentional demo deployments).',
  );
}

const nextConfig: NextConfig = {};

export default withNextIntl(nextConfig);
