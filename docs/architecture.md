# Architecture

Source of truth for scope: [PRD.md](PRD.md). This document records how the
system is put together; update it with ADRs when a decision changes.

## System shape

Two applications, **one PostgreSQL database**, split by audience:

- **Public website** (`apps/web`, Next.js) — information pages, mahfil
  calendar + booking requests, gallery, donations, notices, institutions,
  activities/safar, membership application, contact, Islamic tools, donor login.
- **Admin panel** (same Next.js app, authenticated routes) — content, mahfil,
  accounts (হিসাব কিতাব), members and committees, safar, activities,
  institutions, messaging, users/roles/settings.

The Django API (`apps/api`) is the only writer of financial records.
All income/expense from other modules (donations, safar, institutions,
members) **posts to the main accounts ledger** in `apps.accounts`.
Accounting data is private; an admin may publish selected totals only.

## Request flow (donation, the critical path)

1. Browser → Next.js donation form (no heavy animation in this flow).
2. Next.js → Django API creates a pending donation record.
3. Django API → shurjoPay initiates payment (mobile banking / cards).
4. shurjoPay → callback/IPN hits **Django only**; Django verifies server-side.
5. Verified payment → status `paid`, receipt issued, ledger entry posted.
   A donation counts as paid **only** after server-side verification (PRD).

Bank-transfer donations follow the same record → verify → post path, with an
accountant confirming receipt manually.

## Access control

Roles (enforced by the backend, never by the frontend alone):
Visitor · Donor/Member · Accountant · Content editor · Super admin.

- Donors see **only their own** donations/receipts (row-level scoping in APIs).
- Every financial change is audit-logged (who/when/before/after).
- Daily database backups (operations requirement, PRD quality section).

## Internationalisation

- Locales: `bn` (default, unprefixed URLs) and `en` (`/en/...`), via next-intl.
- UI strings live in `apps/web/src/messages/{bn,en}.json`.
- CMS content (pages/notices) is stored bilingually in the database (phase 3).

## Background work

Celery + Redis: SMS/WhatsApp dispatch, report generation, payment
reconciliation retries. Workers run from `apps/api` (`celery -A config`).

## Performance / UX constraints (PRD)

- Main content within 2.5s on a typical mobile connection; Three.js hero
  loads **after** page content, lazy, with a static image fallback.
- `prefers-reduced-motion` respected; short scroll/page transitions only.
- No heavy animation in the donation flow or the admin panel.
- Mobile-first; Bangla typography tested with real content.

## Environments & secrets

- `.env.example` files document every variable; real values stay out of git.
- shurjoPay credentials, SMS/WhatsApp keys, and DB passwords are API-side only
  and must never be prefixed `NEXT_PUBLIC_`.

## Open decisions (record as ADRs when made)

- ~~Auth mechanism for donor/staff sessions and custom user model.~~
  Decided in ADR 0002: DRF token auth + Django `User` + `Profile`
  (role + person link), no custom user model yet.
- Receipt numbering and PDF generation approach. (Numbering is
  implemented server-side in `donations.services.next_receipt_number`;
  PDF generation is still open.)
- Hosting/deployment targets and backup tooling.
