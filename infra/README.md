# infra

Deployment assets. Local infrastructure lives in the root
[`docker-compose.yml`](../docker-compose.yml) (PostgreSQL + Redis).
App containers (`apps/api/Dockerfile`, `apps/web/Dockerfile`: api,
celery-worker, celery-beat, web) run under the compose `app` profile:
`docker compose --profile app up -d --build`.

## Backups (daily — PRD quality requirement)

`scripts/backup.sh` (repo root) creates a dated backup in `backups/`
(gitignored) and prunes files older than 30 days
(`BACKUP_RETENTION_DAYS` to override):

```bash
make backup                      # manual run
./scripts/backup.sh /path/to/dir # custom destination
```

- PostgreSQL (`DATABASE_URL=postgres://…`): `pg_dump | gzip`
- SQLite fallback (local dev): sqlite3 `.backup`

Schedule daily with cron on the production host, e.g. 02:30:

```cron
30 2 * * *  cd /srv/fandauk-darbar && ./scripts/backup.sh >> backups/backup.log 2>&1
```

Restore (PostgreSQL): `gunzip -c backups/fandauk-YYYYMMDD-HHMMSS.sql.gz | psql "$DATABASE_URL"`
Restore (SQLite): replace `apps/api/db.sqlite3` with the backup file, then restart Django.

Verify restores periodically on a staging machine — an untested backup
is not a backup. Off-host copies (object storage/second disk) are a
deployment decision still to be made with the hosting provider.

## Production environment checklist

- `apps/api/.env`: real `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=False`,
  PostgreSQL `DATABASE_URL`, `REDIS_URL` (used for Celery and shared DRF
  throttle cache across workers in production), real `SHURJOPAY_*` merchant credentials
  (production base URL) — credentials present = real gateway, no mock flag,
  `SITE_FRONTEND_URL`/`API_PUBLIC_URL` set to the public origins,
  `CORS_ALLOWED_ORIGINS` restricted to the web origin,
  `DJANGO_ALLOWED_HOSTS` set to explicit production hostnames (no `localhost` or `*`),
  `CSRF_TRUSTED_ORIGINS` set to explicit HTTPS origins (comma-separated),
  `SECURE_HSTS_INCLUDE_SUBDOMAINS=True`.
- `apps/web/.env.local`: `NEXT_PUBLIC_USE_API=1`,
  `NEXT_PUBLIC_API_URL` = public API origin.
- Run `manage.py migrate`, then `manage.py seed_editorial` — the
  editorial baseline (approved design copy: hero, section headings,
  donate funds, visitor guide, books, silsila) so a fresh DB renders
  the real site instead of empty sections. Idempotent and never
  clobbers later CMS edits; the api container CMD runs it automatically.
  (Never `seed_demo` on production data.) Then
  `manage.py collectstatic --noinput` (required for WhiteNoise static assets), and
  create staff accounts with `createsuperuser` + role profiles.
- Production preflight fail-fasts (see `config/settings/production.py`):
  `SHURJOPAY_USERNAME/PASSWORD`, `EMAIL_HOST`, `DEFAULT_FROM_EMAIL` and
  `DJANGO_FILE_STORAGE` (object storage) must be set — the API refuses
  to boot into gateway-down / localhost-SMTP / local-disk mode.
- shurjoPay return/IPN URLs: register
  `{API_PUBLIC_URL}/api/v1/donations/callback/` and `…/ipn/` with the
  merchant panel if IPN is enabled there.
