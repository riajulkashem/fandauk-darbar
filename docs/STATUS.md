# Project Status & Reference — 2026-12-20

Living reference for what is implemented, what is pending, and where
things live. Update this file whenever a feature lands, a pending item
closes, or a design decision changes. Detailed history:
[PRD](PRD.md) · [architecture](architecture.md) ·
[data-model](data-model.md) ·
[audit-prd-implementation](audit-prd-implementation.md) · ADRs in
[adr/](adr/).

- **Branch:** `refactor/backend-dry` (backend DRY refactor + audit fixes)
- **HEAD:** `c8f7f08` — see commit table below
- **Stack:** Next.js frontend (`apps/web`) · Django/DRF API (`apps/api`) ·
  PostgreSQL (SQLite fallback locally) · Celery/Redis · shurjoPay server-side

## TL;DR

| Area | Status |
| --- | --- |
| Public website | Implemented (API-mode wired; About/History sections still template data) |
| Admin panel (custom Next.js UI) | Implemented; edit forms wired in the completion pass |
| Django admin (`/admin/`) | Implemented — all 34 local models registered (see below) |
| Backend API | Implemented; models/API/auth/seed complete |
| Backend refactor | Done on this branch (DRY bases, shared helpers, audit fields) |
| Tests | ✅ API 92 passed · Ruff clean · no migration drift (2026-12-20) |
| Frontend (Next.js) | ✅ lint + tsc + 42 Vitest tests pass · Playwright specs exist (not in CI) |
| Infra / CI | 🟡 Local Docker (Postgres+Redis), GitHub CI, backup script done; production deployment pending |
| Payments / messaging providers | Code complete; **go-live blocked on external credentials/keys** |
| Phase 2 (Hifz student models) | Not started — intentionally absent per PRD |

## 1. Implemented

### Product features

- **Public site:** info pages, mahfil calendar + booking requests, gallery
  (consent-gated media), notices, institutions, activities + safar
  registration, membership application, contact form, donor login with
  row-scoped `/donor/*` endpoints. Bangla default + English (`/en`).
- **Admin panel:** role-scoped dashboard/inbox/users/audit/settings,
  content CRUD, mahfil confirm/reject, membership/safar/contact review
  queues, ledger entry create + CSV export, members/committees, safar
  participants/payments, institutions finance aggregates, campaign
  composer → send (mock dispatch), gallery upload, prayer/nisab settings.
- **Donations:** purposes end-to-end; server-side state machine
  (pending → verified → receipt + ledger posting, idempotent);
  shurjoPay direct API client (get_token → secret-pay → verification on
  callback/IPN, amount-checked) activates with env credentials; dev mock
  gateway only when `DEBUG` and unconfigured; PDF receipts + monthly
  accounts PDF (stdlib builder, Latin-1 — Bangla bodies stay HTML).
- **Accounts:** single ledger, fund summaries and monthly series always
  computed from entries (`apps/accounts/services.py`), never stored.
- **Islamic tools:** prayer times/Sehri/Iftar (adhan, admin method +
  Hijri offset), Qibla, zakat/nisab, tasbih, districts/dhikrs. Duas list
  intentionally empty pending scholar-approved source (decision D8).
- **Messaging:** contacts + campaigns + deliveries with consent gating;
  Celery dispatch is a mock provider locally.
- **Editorial foundation (Phase 1):** shared `MediaAsset` library
  (consent-gated serving, covers + rich-text inline images);
  `Article` unifies notices/news/blog (former `Notice`, renamed in
  place — `/content/notices/` is a kind-filtered alias, `/blog` routes
  added); `Page`/`Article` gained cover image, excerpt, author,
  publish window (scheduled/expiry), SEO fields and template; rich
  text now allows images/tables; drafts/scheduled/expired rows are
  editor-only at the API (no more frontend-only draft hiding);
  per-route `generateMetadata` (CMS pages, notices, blog,
  institutions) and a sitemap that includes CMS pages/blog with real
  last-modified dates. Admin Page/Notice editors expose cover picker,
  excerpt, kind/status, publish window, tags and SEO fields.
- **Audit remainder (all Phases 2–4 except Mahfil):** public `/search`
  (grouped API results); typed `LeadershipEntry`/`HistoryEntry` models +
  endpoints wired into About/History with composite fallback; public
  totals endpoint now consumed by the donate page (plus campaign
  progress cards); typed Activity/Safar/Institution fields (dates,
  amounts, capacity, covers, addresses) with Safar derived counts,
  registration→participant approval flow and participant pay initiation;
  Donation FKs to institution/project/trip (+ `safar` purpose, fund
  `safar` seeded); ledger vouchers, maker-checker pending approvals
  (excluded from totals until super-admin approval), period locks,
  Fund CRUD, PeriodClose APIs + admin controls; transactional email
  notifications with `EmailNotification` log (donation receipts with
  PDF, membership/safar/contact outcomes, OTP codes); messaging
  provider seam (honest SENT vs DELIVERED), scheduled campaigns +
  Celery Beat, audience segments (members/donors/village); DB-backed
  District/Dhikr/Dua content (super-admin managed, published-only
  reads, static-list fallback); donor self-registration + email OTP
  login, multi-role profiles (`secondary_roles`), Person photo/email/
  address (profile form updated), `CommitteeType`, membership
  dates/fees/status choices; content revision snapshots; pluggable
  file storage (`DJANGO_FILE_STORAGE`); web/api/celery Dockerfiles +
  compose `app` profile; CI e2e job (Playwright, mock mode) and an
  API-mode login-loop regression spec. Login redirect loop fixed:
  the login form no longer auto-redirects from unverified
  localStorage in API mode (stale sessions clear and stay on the form).
  Mahfil Phase-2 items (slots/datetimes/series) intentionally untouched.
- **Ops:** `scripts/backup.sh` (`make backup`, 30-day retention);
  `seed_demo` management command for demo data.

### Frontend (`apps/web`, Next.js 16 + React 19)

- **Routes:** public (home, about, history, activities + safar detail,
  contact, donate/pay/result, gallery + album, institutions + detail,
  mahfil + book, membership, notices + detail, tools: prayer-times,
  hijri, qibla, zakat, tasbih, duas) · auth (login, forgot/reset
  password) · donor account (profile, donations, receipts) · admin
  (dashboard, content, mahfil, donations, accounts, members, safar,
  activities, institutions, messages, inbox, users, audit, settings).
- **Dual-mode data:** `NEXT_PUBLIC_USE_API=1` = live API mode;
  otherwise local template/demo data (`src/lib/api.ts`,
  `template-data.ts`, `template-adapters.ts`). `src/features/*`
  repositories mirror the backend modules one-to-one.
- **i18n:** Bangla default (unprefixed), English under `/en`
  (next-intl; strings in `src/messages/{bn,en}.json`).
- **Forms wired in API mode:** contact, membership application, safar
  registration, mahfil booking, donation create → pay → result.
- **Verified 2026-12-20:** `pnpm lint` clean, `pnpm build` succeeds,
  Vitest 6 files / 34 tests pass. Playwright e2e specs exist
  (`e2e/flows|admin|visual.spec.ts`, production build on `:3100`) but
  are **not yet wired into CI**.

### Infra / DevOps

- **Local infra:** root `docker-compose.yml` — PostgreSQL 17 + Redis 7
  (healthchecks, named volumes, env-overridable defaults). App
  containers (web/api) deliberately not defined yet.
- **Makefile** (repo root): `infra-up/down/logs`, `web-*` (pnpm),
  `api-*` (uv), `backup`, `check` (web lint+build + api check+tests).
- **CI** (`.github/workflows/ci.yml`, push to `main` + PRs): web job
  `pnpm lint + build` (Node 22); api job `uv sync`, Ruff,
  `manage.py check`, pytest (in-memory SQLite). Vitest/Playwright and
  `makemigrations --check` are **not** in CI yet.
- **Backups:** `scripts/backup.sh` (Postgres `pg_dump|gzip` or SQLite
  `.backup`, 30-day prune) + restore/production checklist in
  `infra/README.md`. Scheduling + off-host copies still open.
- **Env:** `.env.example` at root, `apps/api/`, and `apps/web/`;
  real `.env` files are local-only (gitignored).

### Backend refactor & fixes on this branch

| Commit | What |
| --- | --- |
| `e89e52c` | Deterministic `ordering = ["id"]` on previously unordered paginated models |
| `da2b317` | Shared helpers: `get_person/get_profile/actor_display_name`, `get_setting()`, `bilingual()`, `AuditLogSerializer`, `related_slug()`; `DEFAULT_BANK_DETAILS` deduplicated |
| `8b2f47e` | `ActionPermissionMixin` (declarative `permission_classes_by_action`) + `StatusActionMixin` replace 7 `get_permissions` chains and 5 hand-rolled status actions |
| `f195b56` | `fund_totals()/income_expense()` services, shurjoPay webhook base view, auth payload/password helpers, inline imports hoisted, 3 dead serializers removed |
| `d7b78bb` | `router_urls()` helper for all 11 app `urls.py` (URLconf verified identical, 212 routes) |
| `99eac9b` | `TimestampedModel`/`AuditedModel` abstract bases + current-user `contextvar` + middleware |
| `9204263` | `AuditedModel` on 32 models (except immutable `AuditLog`); `AuditedModelSerializer` hides actor FKs from API |
| `7adc0be` | `VerifiableModel` for the shared `verify` flag (5 models) |
| `94ea29a` | Audit-round fixes: donor since-label precedence bug, mark-read was public, Person-directory N+1, ledger-create 500s→400s, admin-users omission, atomic campaign send / me-patch |
| `74fbf7a` | `id` tie-breakers on date/timestamp orderings (8 models) |
| `41dddf4` | Donor committee list now paginated like all lists; race-proof `ReceiptCounter` (locked per-year sequence replacing `count()+1`); full Django admin registration |

### Key invariants (do not break)

- A donation counts as paid **only** after server-side verification;
  `verify_donation` is the only path out of `pending`.
- Receipt numbers come from `ReceiptCounter` under row lock — never
  reintroduce `count()+1`.
- Audit actor fields (`created_by/updated_by`) are written server-side
  from `apps.core.context`; serializers exclude them (cannot be spoofed
  via API input). `bulk_create()`/`QuerySet.update()` bypass `save()`:
  timestamps populate, by-fields stay null — by design.
- Bilingual `*_bn/*_en` model fields stay **explicit** (decision: schema
  declaration, not logic duplication). API responses preserved during
  the refactor except two deliberate changes: contact `mark-read` now
  requires editor, donor committee list now returns the paginated shape.
- Mock payment gateway can never activate in production
  (`DEBUG=False` ⇒ 503 when shurjoPay is unconfigured).

## 2. Pending

### Blocked on external input

- **shurjoPay go-live:** real merchant credentials + sandbox/live
  verification of the direct-API flow.
- **SMS/WhatsApp providers:** real provider keys + integration
  (dispatch is mocked locally).
- **Real bank details / office info:** still `[যাচাই প্রয়োজন]`
  placeholders pending Darbar confirmation.
- **Duas/Quran source:** intentionally empty until scholars approve (D8).

### Product / feature gaps

- Public **About/History** sections still render template data;
  composite API endpoints exist but section shapes differ.
- Frontend Vitest + Playwright checks are **not wired into CI**
  (only lint+build run); e2e specs exist but run manually.
- Production must set `NEXT_PUBLIC_USE_API=1` — otherwise the site
  silently serves template/demo data.
- **Phase 2 Hifz** student/memorization/certification models —
  absent by plan (PRD).
- Bangla PDF receipts need a Bengali font subset (currently HTML view).

### Ops / deployment

- Deployment target undecided: no web/api Dockerfiles or app
  containers yet; `infra/README.md` holds the production env checklist.
- **Scheduling** of backups not set up (script exists; cron/scheduler
  open), no off-host copies, no restore drill on staging yet.
  Assume `SECURE_PROXY_SSL_HEADER` handling should be confirmed for
  the production proxy.
- Fresh Lighthouse / performance measurement outstanding.
- Dev-only noise: missing `staticfiles/` warning locally;
  `EMAIL_BACKEND` deprecation warning on Django 6.1 (pre-existing).

### Security & Audit Remediation (Tiers 1–3, 2026-12-20)

- **Tier 1 (`0851290`):** Locked down 4 PII queues (`contact-messages`, `bookings`, `applications`, `registrations`) to `IsEditorOrSuper`; minimal non-PII `by-ref` donation status serializer; `GalleryAlbumViewSet` filters `guardian_consent=True` for public/donor callers; `verify_donation` rejects flipping `VERIFIED` → `FAILED`; shurjoPay verification fails closed on missing/invalid/mismatched `amount`; `LedgerEntryViewSet` immutable (no PUT/PATCH/DELETE) + single `reverse` action (`accounts/0003_ledgerentry_reverses`); Django `/admin/` read-only for financial models + `AuditLog`; `withApiFallback` throws in production + `next.config.ts` build guard + `error.tsx` boundaries; removed `DUAS` template fallback (D-B empty state); removed hardcoded `S-12345/2003` and `"Audited accounts published annually"`.
- **Tier 2 (`dec6f3d`):** DRF throttling (`login`, `password_reset`, `public_form`, `donation_initiate`); gallery upload validation (JPEG/PNG/WebP ≤10MB, MP4 ≤100MB, magic bytes, generated UUID names); `production.py` hardened (`SECURE_PROXY_SSL_HEADER`, `CSRF_TRUSTED_ORIGINS`, `ALLOWED_HOSTS` fail-fast); `AuditLog` Super Admin only (D-A), paginated, Python-level immutability; `NisabRateViewSet` writes restricted to `IsSuperAdmin`; CSV formula injection escaping (`_csv_safe`).
- **Tier 3 (`d72f5ab`):** Fixed admin Submit/Cancel labels (`actions.save`/`actions.cancel`); fixed messaging channel filter + `delivered` count + Celery `autoretry_for`/backoff; fixed membership approval audit `actor`; paginated `AdminInboxView` & `AdminUsersView`; added `method_code`/`madhab` to `PrayerSetting` (`islamic_tools/0004_prayersetting_madhab_prayersetting_method_code`) & `prayer.ts`; expanded `DISTRICTS` to all 64 Bangladesh districts; fixed `PersonSerializer.total_given` to two-decimal string; moved `WebglBg`/`#aurora`/`#grain` to Home-only lazy `HomeAmbience` (respects reduced motion & low-end devices) + locale-scoped font classes; added `tsc`, Vitest, and `makemigrations --check` to CI.
- **Re-audit fixes (P0–P2, 2026-12-20):**
  - P0: `b64103d` (`DonationViewSet.create` ignores untrusted `person_code` for anon/non-finance roles), `230ad5a` (`SafarTripViewSet`/`SafarTripSerializer` gate `participants` & `expenses` to finance roles; donor sees only own row), `b244335` (catch `ValidationError` on late failure signals for verified donations: 302 callback / 200 IPN / 409 mock_complete + audit log).
  - P1: `67b3e88` (conditional unique constraint on `(provider, provider_txn_id)` where non-empty, migration `donations/0004_paymenttransaction_uniq_payment_provider_txn_id_nonempty` with data-safe dedupe + deterministic `_find_donation`), `52ce611` (Redis `CACHES` in `production.py` for shared DRF throttling), `f7b78b6` (`GalleryMediaFileView` enforces `guardian_consent` and role; nginx should proxy or use `X-Accel-Redirect`).
  - P2: `d5669aa` (prayer `methodCode`/`madhab` wired through admin form, repository, and Aladhan URL), `5b45172` (Amiri `preload: false` available on `/bn`; `csvCell` formula neutralization), `9cf9bb1` (`verifyPayment` propagates API errors in API mode), `de5483d` (`LedgerEntrySerializer` exposes read-only `reverses`), `0e8dee3`+`c8f7f08` (pagination controls on admin inbox/users/audit), `02dbb36` (`STATIC_ROOT.mkdir` in dev/test + `collectstatic` deploy note), `04f52f9` (`SECURE_HSTS_PRELOAD` env flag defaulting to `False`).

### Known limitations (accepted)

- `EMAIL_BACKEND` deprecation warning on Django 6.1 (`MAILERS` migration deferred; `pytest-django` also emits it when reading `EMAIL_BACKEND`).
- `DISTRICTS` coordinates should be spot-checked against the Darbar's preferred Bangladesh timetable.
- `seed_demo.py` (~790 lines) is demo tooling, intentionally verbose.
- Playwright e2e specs are not wired into CI yet.

## 3. Deploy checklist for this branch

1. `git checkout main` after merging `refactor/backend-dry`.
2. `python manage.py migrate` — includes audit-field columns (12 apps),
   `donations/0003_receiptcounter`, and ordering-options migrations.
3. Restart API + Celery workers (middleware + contextvar are process-level).
4. Infra: `make infra-up` locally; in production follow
   `infra/README.md` env checklist (secrets, `DATABASE_URL`,
   shurjoPay callback/IPN URLs, CORS, `NEXT_PUBLIC_USE_API=1`).
5. Smoke-check key endpoints and `/admin/` login.

## 4. Reference map

| Need | Where |
| --- | --- |
| Audit base classes | `apps/api/apps/core/models.py` (`TimestampedModel`, `AuditedModel`, `VerifiableModel`) |
| Current-user context + middleware | `apps/core/context.py`, `apps/core/middleware.py` (wired in `config/settings/base.py`) |
| Shared viewset mixins | `apps/core/viewsets.py` (`ActionPermissionMixin`, `StatusActionMixin`) |
| Shared serializers | `apps/core/serializers.py` (`AuditedModelSerializer`, `AuditLogSerializer`, `related_slug`) |
| Routing helper | `apps/core/routing.py` (`router_urls`) |
| Permissions/roles | `apps/users/permissions.py` |
| Ledger totals/posting | `apps/accounts/services.py` |
| Donation verification/receipts | `apps/donations/services.py`, `apps/donations/shurjopay.py` |
| Django admin registration | `apps/core/admin.py` (centralized; per-app `admin.py` are pointers) |
| Run tests / lint | `cd apps/api && .venv/bin/python -m pytest apps/ -q` · `.venv/bin/python -m ruff check apps config` |
| Demo data | `python manage.py seed_demo` |
| Frontend entry/tests | `apps/web/src/app/[locale]/` (route groups) · `src/lib/api.ts` (API/template dual mode) · `pnpm lint|build|test`, `pnpm e2e` |
| Frontend strings | `apps/web/src/messages/{bn,en}.json` |
| Local infra | `docker-compose.yml` (Postgres+Redis) · root `Makefile` targets |
| CI | `.github/workflows/ci.yml` (web lint+build; api ruff+check+pytest) |
| Backups/restore | `scripts/backup.sh` · `infra/README.md` |
