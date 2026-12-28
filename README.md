# Fandauk Darbar Sharif — ফান্দাউক দরবার শরীফ

Bangla-first public website, private admin/accounts system, and Islamic tools
for Fandauk Darbar Sharif. Product requirements: **[docs/PRD.md](docs/PRD.md)** ·
User manual (Bangla, simple): **[docs/user-manual-bn.md](docs/user-manual-bn.md)** ·
Manual end-to-end test guide: **[English](docs/manual-test-guide.md)** · **[সহজ বাংলা](docs/manual-test-guide-bn.md)** ·
New-machine setup (Windows): **[docs/windows-setup-guide.md](docs/windows-setup-guide.md)** ·
PRD audit: [docs/audit-prd-implementation.md](docs/audit-prd-implementation.md)

> **Status:** Public website + admin panel delivered (frontend, mock
> data). Backend phase 3 implemented: Django models/migrations for all
> PRD modules, token auth with server-side roles, donation
> verify→receipt→ledger flow, demo seed. The web UI is dual-mode —
> set `NEXT_PUBLIC_USE_API=1` to run it against the API (ADR 0002).

## Stack

| Area | Choice |
| --- | --- |
| Frontend | Next.js (TypeScript, App Router) + Tailwind CSS |
| Animation / 3D | React Three Fiber (lazy, with static fallback), Motion or GSAP |
| Languages | next-intl — Bangla (default, unprefixed) and English (`/en`) |
| Backend | Django + Django REST Framework |
| Database / cache | PostgreSQL / Redis |
| Background jobs | Celery (messages, reports) |
| Payments | shurjoPay — initiated and verified **server-side only** |
| Package managers | **pnpm** (web), **uv** (API) |

Full rationale: [docs/adr/0001-technology-choices.md](docs/adr/0001-technology-choices.md) ·
System overview: [docs/architecture.md](docs/architecture.md) ·
Website UI plan: [docs/website-plan.md](docs/website-plan.md) ·
Draft data model: [docs/data-model.md](docs/data-model.md)

## Repository layout

```text
apps/
  web/        Next.js app — public site, donor area, admin panel, Islamic tools
  api/        Django project — REST API, accounts ledger, Celery worker
docs/         PRD, architecture, data model, ADRs
infra/        (reserved) Dockerfiles / deployment assets
docker-compose.yml   Local PostgreSQL + Redis
Makefile      Common developer commands (make help)
```

## Quickstart

Prerequisites: Node.js + pnpm, Python ≥ 3.12 + uv, Docker (for infra).

```bash
make infra-up            # PostgreSQL on :5432, Redis on :6379

# Web (terminal 1)
pnpm --dir apps/web install
pnpm --dir apps/web dev  # http://localhost:3000 (redirects to /bn)

# API (terminal 2)
cp apps/api/.env.example apps/api/.env   # adjust values
uv sync --directory apps/api
uv run --directory apps/api python manage.py migrate
uv run --directory apps/api python manage.py runserver  # http://localhost:8000
```

Environment templates: [apps/web/.env.example](apps/web/.env.example),
[apps/api/.env.example](apps/api/.env.example). Never commit real secrets.

## Delivery plan (from the PRD)

1. Frontend, public website — all pages, tools, donor area, payment screens (sample data)
2. Frontend, admin panel — screens for every module (sample data)
3. Backend — login/roles, content, calendar, accounts, shurjoPay, then safar, institutions, messaging
4. Phase 2 — Hifz memorization tracking and certificates
