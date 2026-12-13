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
here, never only in the frontend. Models arrive in backend phase 3 — the
app stubs currently carry each module's planned models in their docstrings.
