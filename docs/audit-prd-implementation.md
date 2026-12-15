# PRD Implementation Audit — 2026-12-15

Audited against `docs/PRD.md` (13 Dec 2026) at commit `59fa06d`
(backend phase 3 + dynamic UI). Legend: ✅ done · 🟡 partial ·
❌ missing · ⏳ blocked on external input · 🔜 later phase (by plan).

**Overall:** Public website ~90% · Admin panel ~85% (read/review
wired; edit forms missing) · Backend ~80% (models/API/auth/seed done;
real payment + messaging providers pending) · Islamic tools ~85% ·
Phase 2 0% (planned).

## Part 1 — Public website

| PRD requirement | Status | Evidence / gap |
| --- | --- | --- |
| Info pages: About (পরিচিতি), History (ইতিহাস), other pages | 🟡 | Pages + admin content exist; API composite endpoints seeded. Public About/History sections still render static template data (PIRS/TIMELINE), so admin edits don't appear there yet |
| Mahfil calendar: monthly + yearly, open slots | ✅ | `/mahfil` + home section; filters; slot states. API-mode wired via `mahfilRepository` + template adapter |
| Anyone can request a booking; admin confirms | 🟡 | Guest-pass form POSTs to API in API mode; dedicated `/mahfil/book` page (`BookingView`) still submits locally only. Admin confirm ✅ |
| Gallery: albums by mahfil/safar/institution/year | 🟡 | Admin/gallery API + consent flags ✅. Public gallery section still static template tiles |
| Publish orphan/student photos only with guardian consent | ✅ | `guardian_consent` enforced in models, seed, and admin UI |
| Donations: purposes (orphanage, madrasas, complex, mahfil, general) | ✅ | Six purposes end-to-end (API + UI) |
| Pay online via shurjoPay (mobile banking/cards) | 🟡 | Full server state machine implemented (create pending → verify → receipt → ledger) behind a **dev mock provider**. Real shurjoPay init/IPN not implemented — no merchant credentials yet ⏳ |
| Bank transfer details listed | 🟡 | Shown with `[যাচাই প্রয়োজন]` placeholders; real account details pending Darbar confirmation ⏳ |
| Receipt; option to stay anonymous | ✅ | Server-numbered receipts (DRB-…), print view; anonymous stores no identity (tested) |
| Donor names/amounts never public | ✅ | No public donor lists anywhere; anonymous enforced in API/UI |
| Home: upcoming mahfil, latest notices, donate button | ✅ | Template home; API-mode mahfil/notices wired |
| Notices & news page | ✅ | API-mode wired (section prop + detail page repo-first) |
| Institutions pages | ✅ | API-mode wired; template stats/programmes fields not in DB (synthesised empty) 🟡 |
| Activities & safar + registration requests | 🟡 | Admin safar API/UI ✅; public Activities section + safar detail still static template data; registration form not POSTing |
| Membership application form | 🟡 | Backend endpoint + admin review ✅; public membership section form does not POST yet |
| Contact page (address/map/phone/message form) | 🟡 | Page ✅; message form does not POST to backend yet (backend endpoint ✅) |
| Donor login: own history + receipts only | ✅ | API mode: token login + `/donor/*` row-scoping (tested); mock mode demo |
| Bangla default + English | ✅ | next-intl everywhere, bn unprefixed, `/en` prefixed |

## Part 2 — Admin panel

| PRD requirement | Status | Evidence / gap |
| --- | --- | --- |
| Create/edit pages, notices, contact details | 🟡 | Backend CRUD ✅; admin UI is read-only lists (no edit forms) |
| Upload & organise gallery albums | ❌ | No upload UI; media create not exposed (nested serializer is read-only) |
| Add/update mahfil schedules | 🟡 | Backend CRUD ✅; admin UI read-only |
| Manage open slots & booking requests | ✅ | Confirm/reject wired (API POST + admin dashboard queue) |
| Verify online donations, post to accounts | ✅ | Service + API + inline dashboard/donations actions (mock provider locally) |
| Review membership applications, safar registrations, contact messages | ✅ | Inbox + approve/reject/mark-read endpoints wired |
| Accounts: orphanage / donor-member / safar / institution postings | ✅ | All post to the one ledger; fund summaries computed (tested) |
| Record income/expense (accountant) | 🟡 | Backend POST ✅; UI "New entry" is a demo toast — no entry form yet |
| Members: lifetime, donor list + history, complex (multi-project), committees, custom types | ✅ | Read side complete (persons, memberships, projects, committees); create/edit member UI ❌ |
| Safar: trips, headcount, payment history, expenses | ✅ | API + UI read/payments; participant create/edit UI ❌ |
| Activities: village meetings, Darbar activities, recurring | ✅ | API + admin list; public section static (see above) |
| Institutions income/expense → main accounts | ✅ | Computed from ledger (`source=institution`); UI read |
| Messaging: contact DB, SMS/WhatsApp sends | 🟡 | Contacts/campaigns API + mock dispatch (Celery task) ✅; UI compose is demo-only (not wired to send endpoint); real SMS/WhatsApp providers ❌ (keys pending) |
| Users, roles, settings (super admin) | 🟡 | Users/audit/settings read API+UI ✅; settings edit forms missing (backend PATCH exists) |
| Login required, accounts private | ✅ | Backend permissions tested; frontend mock-mode demo switcher retained |

## Islamic tools

| Requirement | Status | Gap |
| --- | --- | --- |
| Prayer times by district, Sehri/Iftar, admin method | ✅ | adhan client calc; method from API settings |
| Hijri calendar + admin moon-sighting adjustment | ✅ | offset in settings (API read; UI edit form 🟡) |
| Qibla finder (compass + map fallback) | ✅ | Client tool |
| Zakat calculator, admin nisab rates | 🟡 | Calculator ✅; nisab CRUD backend ✅, admin UI read-only |
| Digital tasbih (device-saved) | ✅ | localStorage counter |
| Duas & Quran from verified source | ⏳ | Intentionally empty until scholars approve a source (decision D8) |

## Design, technical, quality

| Requirement | Status | Evidence |
| --- | --- | --- |
| Mobile-first, Bangla typography | ✅ | Template design system, Hind Siliguri/Tiro Bangla |
| Calm identity, Islamic geometric patterns | ✅ | Emerald/brass template |
| Three.js hero, lazy, static fallback, reduced motion | ✅ | Home-only canvas + poster + motion checks |
| No heavy animation in donation/admin | ✅ | Admin is flat/static; WebGL paused on admin routes |
| Stack: Next.js/TS/Tailwind, Django/DRF, PostgreSQL, Celery/Redis, shurjoPay server-side | ✅ | Matches ADR 0001; Postgres via docker-compose (SQLite fallback locally) |
| Content < 2.5s / JS budget | 🟡 | M8 budget work landed earlier (154 KB JS); no fresh Lighthouse measurement in this audit |
| Role access enforced by backend | ✅ | Permission classes + tests (editor 403 on ledger, donor scoping) |
| Every financial change logged | ✅ | AuditLog via services (verified in tests) |
| Daily backups | ❌ | Documented as ops requirement only; no backup script/CI yet |
| Donation counts paid only after server verification | ✅ | `verify_donation` is the only path; tested idempotent |

## Delivery plan & success criteria

| Item | Status |
| --- | --- |
| 1. Public frontend (sample data) | ✅ Done |
| 2. Admin frontend (sample data) | ✅ Done |
| 3. Backend (login/roles, content, calendar, accounts, shurjoPay, safar, institutions, messaging) | 🟡 Implemented with mock paymen
...[truncated 5607 chars]
---

## Update — 2026-12-15 (later): completion pass

Implemented after the audit above (same day, commits following `59fa06d`):

- **shurjoPay direct API** (ADR 0003): server-side get_token →
  secret-pay checkout → verification on callback/IPN, amount-checked,
  idempotent. Real provider activates by env credentials only
  (sandbox defaults documented); dev mock gateway remains for
  unconfigured local runs. *Still pending: real merchant credentials
  + go-live (external).*
- **Admin edit forms wired**: ledger-entry create, prayer/nisab/
  publish-totals settings saves, notice + page create, mahfil create
  (+slot), campaign composer → real send endpoint (mock dispatch),
  gallery media upload (with guardian-consent flag), ledger CSV export.
- **Public forms wired** (API mode): contact, membership, safar
  registration, dedicated booking page — all POST to backend review
  queues while keeping the local success UX.
- **Remaining template sections wired** (API mode): Activities and
  Gallery sections + safar detail now render repository data via
  adapters. About/History public sections still use template
  PIRS/TIMELINE content (composite API endpoints exist; section
  shapes differ — wiring deferred deliberately).
- **Backups**: `scripts/backup.sh` (+ `make backup`, 30-day retention,
  Postgres `pg_dump` or SQLite `.backup`); scheduling/deployment
  still open.
- **SMS/WhatsApp**: models + mock dispatch only, provider keys blank
  by design (later phase per instruction).

Still open after this pass: real credentials/providers go-live,
PDF receipts/reports (CSV export done), deployment + backup
scheduling, About/History section wiring, Phase 2 Hifz, fresh
Lighthouse measurement, httpOnly-cookie auth hardening.
