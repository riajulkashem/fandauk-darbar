# ADR 0001 — Technology choices and monorepo layout

- Status: Accepted (from PRD, 13 Dec 2026)
- Date: 2026-12-13

## Context

The PRD fixes the stack and a phased delivery plan (public frontend with
sample data → admin frontend → backend → phase 2). The team needs one
repository holding a Next.js frontend and a Django backend that share a
single PostgreSQL database, with pnpm for JS and uv for Python.

## Decision

- **Monorepo**, two deployable apps: `apps/web` (Next.js, TypeScript,
  Tailwind, next-intl, React Three Fiber planned) and `apps/api`
  (Django + DRF, PostgreSQL, Celery/Redis, shurjoPay server-side only).
- **pnpm** manages the web app (`pnpm-lock.yaml`); **uv** manages the API
  (`pyproject.toml` + `uv.lock`, dependencies synced with `uv sync`).
- Bangla is the default locale with unprefixed URLs (`/`, `/donate`, …);
  English lives under `/en`. Next.js 16 conventions apply: `proxy.ts`
  (formerly middleware) handles locale routing.
- Backend apps mirror PRD modules 1:1 (`users`, `content`, `mahfil`,
  `donations`, `accounts`, `members`, `safar`, `activities`,
  `institutions`, `messaging`, `islamic_tools`, plus `core`).
- Local infrastructure (PostgreSQL, Redis) via `docker-compose.yml`.
- The GitHub repository is **private** (the system holds private accounts).

## Consequences

- Frontend phases (1–2) can proceed against sample data while the API
  contract stabilises in phase 3; feature folders on both sides map to the
  same PRD modules, keeping the future wiring mechanical.
- Two lockfiles, two toolchains — documented in each app's README and the
  root `Makefile`.
- Deployment/containerisation is deferred until targets are chosen; the
  compose file intentionally covers infrastructure only for now.
