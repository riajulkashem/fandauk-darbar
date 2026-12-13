# apps/web — Fandauk Darbar Sharif frontend

Next.js (App Router, TypeScript) + Tailwind CSS + next-intl.
Package manager: **pnpm**. See the [root README](../../README.md) and
[PRD](../../docs/PRD.md) for scope.

## Commands

```bash
pnpm install
pnpm dev      # http://localhost:3000 — redirects to /bn (Bangla default)
pnpm build
pnpm lint
```

## Structure

```text
src/
  app/
    [locale]/            bn (unprefixed) + en (/en) via next-intl
      (public)/          home, about, history, mahfil, gallery, donate,
                         notices, institutions, activities, membership,
                         contact, islamic tools, donor area
      (admin)/           authenticated admin panel (accounts, members, …)
      (auth)/            donor + staff login
  components/
    layout/ ui/ three/ islamic-tools/
  features/              one folder per PRD module (content, mahfil,
                         donations, members, safar, institutions,
                         activities, messaging, islamic-tools, donor-area, admin)
  i18n/                  routing.ts, request.ts (next-intl)
  messages/              bn.json (default), en.json
  lib/                   api.ts (Django base URL), utils.ts
src/proxy.ts             Next.js 16 Proxy — locale routing (was middleware)
```

Planned (implementation phases): React Three Fiber hero (lazy-loaded,
static fallback, reduced-motion aware), Motion/GSAP page transitions,
shurjoPay screens (backend verifies — the client never marks paid).
