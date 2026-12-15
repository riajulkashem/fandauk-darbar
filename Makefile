# Run from the repository root. Web uses pnpm, API uses uv.
.PHONY: help infra-up infra-down infra-logs \
        web-install web-dev web-build web-lint \
        api-sync api-check api-migrate api-seed api-run api-celery api-test api-lint \
        backup check

help:
	@echo "infra-up     Start PostgreSQL + Redis (docker compose)"
	@echo "web-dev      Run the Next.js dev server (pnpm)"
	@echo "api-run      Run the Django dev server (uv)"
	@echo "check        Web lint+build and API check+tests"

infra-up:
	docker compose up -d

infra-down:
	docker compose down

infra-logs:
	docker compose logs -f

web-install:
	pnpm --dir apps/web install

web-dev:
	pnpm --dir apps/web dev

web-build:
	pnpm --dir apps/web build

web-lint:
	pnpm --dir apps/web lint

api-sync:
	uv sync --directory apps/api

api-check:
	uv run --directory apps/api python manage.py check

api-migrate:
	uv run --directory apps/api python manage.py migrate

api-seed:
	uv run --directory apps/api python manage.py seed_demo

api-run:
	uv run --directory apps/api python manage.py runserver

api-celery:
	uv run --directory apps/api celery -A config worker -l info

api-test:
	uv run --directory apps/api pytest

api-lint:
	uv run --directory apps/api ruff check apps config

backup:
	./scripts/backup.sh

check: web-lint web-build api-check api-test
