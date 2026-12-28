# Project Status & Reference — 2026-12-24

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
  accounts PDF — fpdf2 + HarfBuzz-shaped Noto Sans Bengali, bilingual,
  paginating.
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

### Re-audit remediation — template/demo-vs-reality gaps (2026-12-24)

Site-wide audit after the donate-form payment-chip fix (bKash/Nagad
chips shown while shurjoPay is the only gateway). Root cause class:
**template/demo data used as fallback when the DB is empty**, so a
fresh production deploy would show invented content as fact.

- **Backend honest empties:** unset settings return absent data, never
  placeholders — `DEFAULT_BANK_DETAILS` is now empty values +
  `configured:false` (public endpoint adds `configured:true` only when
  saved); nisab rates are `null` until a `NisabRate` row exists; Dhikrs
  are DB-only like Duas (no code-constant resurrection);
  `get_setting` only falls back on a *missing* row (stored falsy values
  are intentional clears); `office_note` default is empty.
- **Backend truthfulness:** donation `create` refuses (503) *before
  persisting* when no gateway can pay; unknown campaign slugs 400;
  `method` is normalized server-side (`shurjopay`/`bank`/`cash`) so
  client chip labels can't become channel data; shurjoPay initiation
  requires a real donor mobile (no fabricated `01700000000` identity);
  `by-ref` lookup throttled (`donation_by_ref` 30/min); anonymous
  contact creates force `status=new` (can't self-hide from inbox);
  voucher uploads signature-checked (PDF/PNG/JPEG/WebP, UUID names);
  messaging send 409s in production when the channel provider is unset
  (`MESSAGING_REQUIRE_PROVIDER`, deliveries never fake-DELIVERED);
  `/api/schema|docs` gated to DEBUG; gallery file URLs use
  `API_PUBLIC_URL`; search keeps auth context.
- **Production preflight:** `production.py` fail-fasts on missing
  SHURJOPAY_*, EMAIL_HOST, DEFAULT_FROM_EMAIL, DJANGO_FILE_STORAGE;
  compose passes shurjoPay/SMTP/SMS/WhatsApp/storage env to
  api/worker/beat; `seed_demo` refuses to run when `DEBUG=False` (known
  demo credentials) and its fixtures are sanitized (channels →
  shurjoPay/bank, bracket placeholders removed).
- **Frontend API-mode honesty:** institution/notice/safar detail pages
  `notFound()` on repository miss (template records no longer
  resurrect deleted content; static params no longer pre-render
  template slugs); donate fund cards never fall back to template
  raised/goal figures (empty CMS funds → empty state); footer/contact
  drop the fake `+880 1711-234567` / `info@fandaukdarbar.org` /
  bracket placeholders (blank hides the row; CMS address used in
  footer; VerifyTags on flagged contact data; real maps link from
  `mapQuery`); hero gets the same untouched-setting fallback as other
  sections; gallery renders real uploaded `fileUrl` media (img/video,
  generated art only as no-file fallback); QR codes are real encodings
  of the credential reference (`qrcode` lib) instead of decorative
  squares; `/donate/pay` in API mode is a status view (no demo
  confirm); membership flow says "application received — pending
  review" (no instant "Issued" card in API mode) with a real consent
  checkbox and full applicant details delivered to the backend note;
  booking page has an empty-state (no crash) and forwards
  nights/lodging in the note; guest pass collects a required mobile;
  zakat calculator shows "not published yet" when nisab is null;
  prayer panel renders the admin method label; synth audio labelled
  "Synth ambience" (not "Live"); receipts use purpose-specific fund
  labels (safar ≠ "Mahfil fund"); sitemap no longer advertises
  redirect-only album URLs; site search shows an unavailable state on
  API failure; orphaned `SafarRegistrationForm` mounted on safar
  detail (API mode).
- **Admin/CMS dead settings removed or wired:** `donate_section.methods`
  editor replaced with a single-gateway note; bank details gained a
  real editor (validated PATCH on the admin settings composite —
  `prayer` writes there now 400); read-only office-note card dropped;
  admin `personName`/`staffName` no longer consult demo data in API
  mode and the donor preview scopes to the signed-in person's code
  (`/auth/me/` now returns `person.code`) including committee member
  stripping parity.
- **Test/tooling hygiene:** pytest moved to `config.settings.test`
  (Celery eager — hermetic even with a local Redis running, fixes the
  flaky messaging count test; also pins in-memory SQLite so local
  Postgres state never decides test outcomes); production-preflight
  covered by a new raising test; `seed_demo` guard tested; mock prayer
  settings carry `methodCode`/`madhab` for shape parity; footer year
  computed; unused i18n key removed (bn/en parity: 797/797).
- **Small-decisions sweep (2026-12-24, follow-up #4 closed):**
  - *Bank details get a public render site:* the donate page shows a
    bank-transfer card **only when confirmed details exist**
    (`configured && accountNo`) — hidden otherwise, never placeholders.
  - *Nisab:* `verify` is now an explicit checkbox (saves no longer
    force-clear the unconfirmed flag); the gold rate stays
    admin-informational by fiqh choice (the public zakat calculator
    applies the silver nisab, the lower threshold).
  - *Membership tier copy* is editorial promise, not a system claim —
    the selected tier already rides the application note to the
    committee (no code change).
  - *CMS page `template` select removed* (field was saved but never
    rendered); backend field kept inert for future use.
  - *Notice attachments render publicly* (modal + detail page download
    links; adapter carries `attachments`).
  - *Sanctuary map:* invented quantity/distance claims removed
    ("220 beds", "9 km"); historic year labels kept (consistent with
    the timeline).
  - *Copy honesty:* the unverifiable "Processing fee ৳0 (borne by
    foundation)" row is gone from the donation summary; the
    email-receipt promise stays (backed by `_email_receipt` +
    SMTP preflight).
  - *Empty states* for institutions/activities/gallery/notices/mahfil/
    history sections (API-mode empty lists show an honest line instead
    of blank grids); booking/donate already had theirs.
  - *About leadership verify flags* now render (adapter + VerifyTag).
  - *Dead code:* orphaned `ActivityTabs` deleted.
  - *Admin mock honesty:* every CMS "Saved" toast in demo mode now says
    "not saved in demo"; the page/notice editors' silent local saves
    toast the demo note too; `ReviewActions` never fakes a real
    "verified" in mock mode.
  - *Backend hygiene:* `Contact.channels` validated (sms/whatsapp
    only); receipt numbers carry the **donation** year (backdated
    imports file correctly); dead `SafarTrip.registered_count/
    collected` and `MessageDelivery.cost` columns dropped
    (`safar/0007`, `messaging/0006`); seed campaign counters derive
    from real `MessageDelivery` rows (142/138-style fabrications
    gone), seed dates shift to "today" (`rel()` anchor 2026-12-24)
    with stable ledger identity (fund/kind/source); voucher files
    stream through a finance-gated view (raw `/media/` never exposed);
    failed-email count (7 days) surfaced on the admin dashboard.
  - Verified: API **176 passed** (5 new small-decision tests), ruff
    clean, migrations in sync; web lint/tsc/42 Vitest/152-page build
    green.
  - Accepted/remaining (mock-only or P3): admin mock notices vs
    public template notices still use two demo datasets (no production
    impact); dev `withApiFallback` logs to console instead of a UI
    banner; English-only aria-labels in player/gallery/header hero
    chrome; `MediaAsset.width/height` stays null for pre-existing
    rows.
- **Composite-PATCH schema validation (follow-up #3 closed):**
  `apps/content/schemas.py` declares a per-document contract for all 13
  composite settings (hero, lineage, section headings, donate,
  membership, contact section/info, gallery media, mahfil/history
  sections, home intro, about, history entries) mirroring the frontend
  types: known keys are optional but type-checked (bn/en pairs, HH:MM
  routine times, CTA href allowlist, fund purpose/art enums, synth
  enums, integer bounds, list caps), unknown keys are **rejected** —
  a CMS save can no longer persist arbitrary garbage (the
  phantom-chips class), and `raised` on fund cards is rejected outright
  (progress comes from public-totals). 400 responses name the offending
  paths (`errors: ["donate_section.funds[0].goal: …"]`). Order
  preserved: size/string bounds still answer 413/400 first. The
  shipped editorial baseline is contract-locked by a test, and all web
  CMS editor payloads (verified against admin-forms/content-cms/
  cms-editors) conform. 18 new tests; API suite: **171 passed**, ruff
  clean, no migration drift.
- **Bengali PDF receipts (follow-up #2 closed):** `apps/donations/pdf.py`
  rebuilt on fpdf2 + uharfbuzz with vendored Noto Sans Bengali
  (OFL license kept alongside). Conjuncts and reordered vowel signs
  shape correctly (HarfBuzz), receipts and the monthly accounts report
  are fully bilingual (Bangla donor name first), content wraps and
  **paginates** instead of drawing off-page (300 rows → 8 pages), and a
  failed PDF build during receipt emailing is now logged loudly and
  disclosed in the email body instead of silently attaching nothing.
  6 new tests (bilingual lines, embedded font, pagination, anonymous,
  attachment rides the email, loud failure). API suite: 153 passed.
  Deps: `fpdf2>=2.8`, `uharfbuzz>=0.4` (uv.lock updated; binary wheels,
  no system packages needed in the Docker image; fonts ride `COPY . .`).
- **Verified:** API 143 tests pass, ruff clean, no migration drift;
  web lint+tsc+Vitest 42 pass; production builds succeed in both
  mock mode (`ALLOW_TEMPLATE_DATA=1`) and API mode against the live
  backend (96/96 pages).
- **Known follow-ups (not in this pass):** CI web job
  builds in demo mode (`ALLOW_TEMPLATE_DATA=1` added to the workflow
  env); ~800 inline `loc({bn,en})` strings still bypass
  `messages/`; English-only aria-labels; CMS page `template` field and
  notice attachments still unrendered by the public UI.

### Editorial baseline seeding (2026-12-24, follow-up #1 closed)

The remaining template-fallback class is closed: **API mode now renders
DB content only.**

- `apps/api/apps/content/baseline.py` holds the approved design copy
  (hero, home intro, section headings + strip stats, donate funds,
  membership, visitor guide, contact info, gallery books/audio, silsila,
  mahfil/history headings) — deliberately excluding bank details (stay
  unconfigured), publish totals (off), phones/email (empty until
  confirmed; office hours flagged `verify`).
- `manage.py seed_editorial` inserts it via `get_or_create`
  (idempotent; admin edits never clobbered); the **api container CMD
  runs it automatically at startup** between `migrate` and
  `collectstatic`, and `infra/README.md` documents it for bare-metal
  deploys.
- Frontend `features/content/repository.ts` no longer falls back to
  mock producers on empty docs (hero/lineage/mahfil/history/donate/
  section-headings/membership/contact-section/gallery-media branches
  return the mapped API doc as-is). A cleared or unseeded doc now
  renders honestly empty — never invented stats as fact. Mock producers
  remain the mock-mode data source only.
- Verified end-to-end on a throwaway Postgres: fresh DB → `migrate` +
  `seed_editorial` → hero serves 4 stats + 5 routine items, strip
  stats 4, donate 4 funds + single `shurjoPay` method, contact
  phones/email empty with office-hours verify flag, bank details empty
  + `configured:false`; re-run seeds 0 (idempotent). API suite 147
  passed (4 new baseline tests: creates-all, idempotent,
  never-clobbers, excludes-unverified); ruff clean; web lint/tsc/
  42 Vitest/152-page build green.
- `config.settings.test` now also pins in-memory SQLite (CI parity) so
  local Postgres state can never decide test outcomes.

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
