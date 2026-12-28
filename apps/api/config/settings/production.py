from decouple import config
from django.core.exceptions import ImproperlyConfigured

from .base import *

DEBUG = False

if SECRET_KEY == "django-insecure-dev-only":
    raise ImproperlyConfigured(
        "DJANGO_SECRET_KEY must be set to a real secret in production."
    )

ALLOWED_HOSTS = [
    h.strip() for h in config("DJANGO_ALLOWED_HOSTS", default="").split(",") if h.strip()
]
if not ALLOWED_HOSTS or "*" in ALLOWED_HOSTS or "localhost" in ALLOWED_HOSTS:
    raise ImproperlyConfigured(
        "DJANGO_ALLOWED_HOSTS must list explicit production hostnames (no empty, '*' or 'localhost')."
    )

CSRF_TRUSTED_ORIGINS = [
    o.strip() for o in config("CSRF_TRUSTED_ORIGINS", default="").split(",") if o.strip()
]

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = config(
    "SECURE_HSTS_INCLUDE_SUBDOMAINS", default=True, cast=bool
)
SECURE_HSTS_PRELOAD = config("SECURE_HSTS_PRELOAD", default=False, cast=bool)

MESSAGING_REQUIRE_PROVIDER = config("MESSAGING_REQUIRE_PROVIDER", default=True, cast=bool)

# --- Fail-fast preflight -------------------------------------------------
# The shipped stack must never boot silently into gateway-down /
# localhost-SMTP / mock-messaging mode while APIs claim success.
_missing = []
if not config("SHURJOPAY_USERNAME", default=""):
    _missing.append("SHURJOPAY_USERNAME")
if not config("SHURJOPAY_PASSWORD", default=""):
    _missing.append("SHURJOPAY_PASSWORD")
if not config("EMAIL_HOST", default=""):
    _missing.append("EMAIL_HOST")
if not config("DEFAULT_FROM_EMAIL", default=""):
    _missing.append("DEFAULT_FROM_EMAIL")
if not config("DJANGO_FILE_STORAGE", default=""):
    _missing.append("DJANGO_FILE_STORAGE (object storage for uploads)")
if _missing:
    raise ImproperlyConfigured(
        "Missing required production environment: " + ", ".join(_missing)
    )

# Shared Redis cache so DRF throttles work across all worker processes.
REDIS_URL = config("REDIS_URL", default="redis://localhost:6379/0")
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": REDIS_URL,
    }
}
