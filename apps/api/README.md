# apps/api — Fandauk Darbar Sharif backend

Django + DRF + PostgreSQL + Celery/Redis. Package manager: **uv**.
See the [root README](../../README.md), [PRD](../../docs/PRD.md), and
[draft data model](../../docs/data-model.md).

## Commands

```bash
uv sync
cp .env.example .env            # adjust values
uv run python manage.py migrate
uv run python manage.py runserver        # http://localhost:8000
uv run celery -A config worker -l info   # background jobs (terminal 2)
uv run python manage.py check
uv run pytest
uv run ruff check apps config
```

API docs (drf-spectacular): `GET /api/schema/`, Swagger UI at `/api/docs/`.
Health check: `GET /api/v1/health/`.

## Structure

```text
config/                 settings (base/local/production), urls, celery, wsgi/asgi
apps/
  core/                 audit log, site settings, health endpoint
  users/                login accounts, roles, single Person profile
  content/              pages, notices, gallery, contact messages
  mahfil/               schedule, slots, booking requests
  donations/            donations, shurjoPay transactions, receipts
  accounts/             ledger (হিসাব কিতাব) — all income/expense posts here
  members/              lifetime donors, complex projects, committees
  safar/                trips, participants, expenses
  activities/           village meetings, recurring activities
  institutions/         madrasas & others (phase 2: Hifz tracking)
  messaging/            contacts, SMS/WhatsApp campaigns (Celery)
  islamic_tools/        prayer method, Hijri offset, Zakat nisab config
```

Conventions: money is `Decimal` (BDT); account totals derive from ledger
entries; every financial change is audit-logged; role checks are enforced
here, never only in the frontend.

## Implemented (phase 3, ADR 0002)

Models + migrations for every app, DRF viewsets with the PRD role matrix
(`apps/users/permissions.py`), token auth, and services:

- `POST /api/v1/auth/token/` — email/password → token + profile;
  `GET /api/v1/auth/me/`
- Donor-scoped: `GET /api/v1/donor/me|donations|memberships/`
- Donations: public create (stays `pending`), lookup by transaction
  ref; `verify_donation` issues the receipt and posts the ledger entry
  exactly once. **shurjoPay direct API implemented** (ADR 0003):
  `POST /donations/{id}/initiate/` → server-side get_token +
  secret-pay checkout URL; browser callback and IPN both re-verify
  via `POST /verification` (amount-checked, idempotent) before
  posting. Configure `SHURJOPAY_USERNAME/PASSWORD/PREFIX/BASE_URL`
  (sandbox defaults in `.env.example`); with no merchant configured
  the dev mock gateway serves only while `DEBUG` is on — in
  production an unconfigured gateway returns 503, never a mock.
- Accounts: `GET /accounts/funds/summary/` (computed totals),
  finance-only ledger CRUD via `post_entry` (+ audit)
- Admin aggregates: `GET /api/v1/admin/dashboard|inbox|users|audit|settings/`
  (role-scoped), resource CRUD for content/mahfil/members/safar/
  activities/institutions/messaging/islamic-tools with review actions
  (confirm/reject/approve/mark-read)
- Messaging dispatch is a mock provider locally (Celery task in
  `apps/messaging/tasks.py`, inline fallback without a broker)

## Demo seed (local only)

```bash
uv run python manage.py migrate
uv run python manage.py seed_demo   # fictional data, idempotent
uv run python manage.py runserver   # http://localhost:8000
```

Demo logins (dev only): `super@demo.fandauk.local/super12345`,
`accountant@demo.fandauk.local/accountant12345`,
`editor@demo.fandauk.local/editor12345`,
`donor@demo.fandauk.local/donor12345`.

Frontend: set `NEXT_PUBLIC_USE_API=1` in `apps/web/.env.local` (and
rebuild/restart Next) to run the UI against this API; unset keeps the
mock demo data. See `docs/adr/0002-backend-auth-and-api-wiring.md`.
