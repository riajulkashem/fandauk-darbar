"""Test settings — local settings plus hermetic execution.

- Celery runs eagerly so messaging dispatch happens inline in-process;
  without this a locally running Redis (docker compose infra) makes
  ``.delay()`` enqueue for real and tests assert against rows a worker
  never processes.
- The database is pinned to in-memory SQLite regardless of any local
  ``.env`` DATABASE_URL (CI runs the same engine) — a flaky or
  reconfigured local Postgres must never decide test outcomes.
"""

from .local import *

CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}
