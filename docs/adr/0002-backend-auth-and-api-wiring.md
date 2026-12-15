# ADR 0002 — Backend auth, roles, and frontend API wiring (phase 3)

- Status: Accepted
- Date: 2026-12-14

## Context

Phase 3 (PRD delivery plan) requires the Django backend: login/roles,
content, calendar, accounts, shurjoPay, then safar, institutions,
messaging. The frontend (phases 1–2) runs on mock data behind
per-feature repositories (`lib/api.ts` already reserves
`NEXT_PUBLIC_API_URL`). Architecture.md left the auth mechanism and
custom-user decision open.

## Decisions

1. **Auth: DRF token + Django `User` + `Profile`, no custom user model.**
   `POST /api/v1/auth/token/` (email + password) returns a DRF authtoken
   plus the caller's profile `{role, person_id}`. Browser calls send
   `Authorization: Bearer <token>`; the token is also mirrored into a
   `darbar-api-token` cookie so server components can fetch role-scoped
   admin data. Session auth remains for Django admin. A custom user
   model can replace `Profile` later without API changes.
2. **Roles live on `users.Profile`**: `donor_member`, `accountant`,
   `content_editor`, `super_admin` (visitor = anonymous). Permission
   classes (`IsAccountantOrSuper`, `IsEditorOrSuper`, `IsSuperAdmin`)
   enforce the PRD matrix **in the backend**; the frontend demo-role
   switcher is a mock-mode-only preview device.
3. **Donor scoping is server-side**: `/api/v1/donor/*` returns only the
   token user's linked `Person` records. Anonymous donations carry no
   person and no donor name.
4. **Payments**: the only writer of financial records is Django.
   Donations are created `pending`; only server-side verification
   (`verify_donation` service) marks them paid, issues a numbered
   receipt, posts the ledger entry, and writes an audit log — exactly
   once (idempotent). With no shurjoPay merchant configured, a
   clearly-marked **mock provider** runs locally (dev only, gated by
   `SHURJOPAY_MOCK_ENABLED`); the real provider plugs into the same
   verify path. No credentials ever reach the frontend.
5. **Accounts remain the single source of truth**: every module posts
   via `accounts.services.post_entry` (donations, safar, institutions,
   manual). Expenses are ledger rows (no separate Expense model).
   Fund totals are always computed by aggregation.
6. **Frontend dual-mode**: `NEXT_PUBLIC_USE_API=1` switches feature
   repositories from mock bodies to the API (`lib/api.ts`); unset, the
   existing mock/demo behavior (and E2E suite) is unchanged. Wire-up
   is per-repository at the existing seams; mock fallback on API
   failure keeps local demos robust. Frontend types mirror API
   payloads (bilingual `{bn, en}` records, ISO dates, integer BDT
   amounts; API money is `Decimal`).
7. **Demo seed**: `manage.py seed_demo` creates the fictional demo
   dataset (people tagged নমুনা, `017000000xx` mobiles,
   `@demo.fandauk.local` accounts with documented dev passwords).
   It must never run against production data; it is idempotent.

## Consequences

- Public reads work anonymously; all writes and private reads require
  a role. Demo passwords exist only in the seed command + docs.
- Messaging dispatch is a mock provider locally (Celery task +
  synchronous fallback); real SMS/WhatsApp providers plug into the
  same campaign service.
- Phase 2 (Hifz tracking/certificates) remains unimplemented, as PRD.
