"""Base settings shared by local and production."""

from pathlib import Path

import dj_database_url
from decouple import config

BASE_DIR = Path(__file__).resolve().parent.parent.parent

SECRET_KEY = config("DJANGO_SECRET_KEY", default="django-insecure-dev-only")
DEBUG = config("DJANGO_DEBUG", default=False, cast=bool)
ALLOWED_HOSTS = config(
    "DJANGO_ALLOWED_HOSTS", default="localhost,127.0.0.1"
).split(",")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third-party
    "rest_framework",
    "rest_framework.authtoken",
    "drf_spectacular",
    "corsheaders",
    "django_filters",
    # Local apps (mirror PRD modules)
    "apps.core",
    "apps.users",
    "apps.content",
    "apps.mahfil",
    "apps.donations",
    "apps.accounts",
    "apps.members",
    "apps.safar",
    "apps.activities",
    "apps.institutions",
    "apps.messaging",
    "apps.islamic_tools",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    # Publishes the acting user for AuditedModel created_by/updated_by.
    "apps.core.middleware.CurrentUserMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# Falls back to SQLite for quick local checks; production sets DATABASE_URL.
DATABASES = {
    "default": dj_database_url.parse(
        config("DATABASE_URL", default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}")
    )
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Dhaka"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"
STORAGES = {
    # Pluggable object storage: set DJANGO_FILE_STORAGE to e.g.
    # "storages.backends.s3.S3Boto3Storage" (with AWS_* env) in prod.
    "default": {"BACKEND": config("DJANGO_FILE_STORAGE", default="django.core.files.storage.FileSystemStorage")},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# --- REST framework -------------------------------------------------------
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "apps.users.authentication.TokenAuthentication",
        "apps.users.authentication.CookieTokenAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ],
    # Public reads open; all writes require a role (enforced per-view too).
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticatedOrReadOnly",
    ],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.MaxPageSizePagination",
    "PAGE_SIZE": 20,
    "DEFAULT_THROTTLE_CLASSES": [
        # Anon throttle skips safe methods: SSR/build public GETs were
        # draining the shared bucket and returning 429s (see core.throttling).
        "apps.core.throttling.SafeReadAnonThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "200/hour",
        "user": "1000/hour",
        "login": "10/min",
        "register": "5/hour",
        "otp_request": "5/hour",
        "password_reset": "5/hour",
        "public_form": "20/hour",
        "donation_initiate": "15/min",
        "donation_by_ref": "30/min",
    },
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Fandauk Darbar Sharif API",
    "DESCRIPTION": "Public site, donor area and private accounts API. See docs/PRD.md.",
    "VERSION": "0.1.0",
}

CORS_ALLOWED_ORIGINS = config(
    "CORS_ALLOWED_ORIGINS", default="http://localhost:3000"
).split(",")
# Origins above are explicit (never "*"), so credentialed requests — the
# httpOnly darbar-api-token cookie set at login — are safe to allow.
CORS_ALLOW_CREDENTIALS = True

# --- Celery ---------------------------------------------------------------
CELERY_BROKER_URL = config("CELERY_BROKER_URL", default="redis://localhost:6379/0")
CELERY_RESULT_BACKEND = config("REDIS_URL", default="redis://localhost:6379/0")
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = "Asia/Dhaka"

# --- Payments (server-side only; never NEXT_PUBLIC_) ----------------------
# Direct API integration (docs/adr/0003-shurjopay-direct-api.md):
# POST {base}/get_token -> POST {base}/secret-pay (checkout_url)
# -> POST {base}/verification (sp_code 1000 = paid). Sandbox:
# https://sandbox.shurjopayment.com/api , production:
# https://engine.shurjopayment.com/api — set SHURJOPAY_BASE_URL per env.
SHURJOPAY_USERNAME = config(
    "SHURJOPAY_USERNAME", default=config("SHURJOPAY_MERCHANT_ID", default="")
)
SHURJOPAY_PASSWORD = config(
    "SHURJOPAY_PASSWORD", default=config("SHURJOPAY_MERCHANT_PASSWORD", default="")
)
SHURJOPAY_PREFIX = config("SHURJOPAY_PREFIX", default="sp")
SHURJOPAY_BASE_URL = config(
    "SHURJOPAY_BASE_URL", default="https://engine.shurjopayment.com/api"
).rstrip("/")
# No separate mock flag: the dev mock gateway applies only while
# DEBUG is on AND no merchant credentials are set (see
# apps.donations.services.mock_provider_enabled). Setting
# SHURJOPAY_USERNAME + SHURJOPAY_PASSWORD switches straight to the
# real gateway; with DEBUG=False and no credentials, initiation
# returns 503 instead of ever faking a payment.
DEFAULT_FROM_EMAIL = config(
    "DEFAULT_FROM_EMAIL", default="Fandauk Darbar Sharif <no-reply@localhost>"
)
# Public frontend origin used to build return/cancel callback URLs.
SITE_FRONTEND_URL = config("SITE_FRONTEND_URL", default="http://localhost:3000").rstrip("/")
# Public API origin used for shurjoPay return/cancel URLs (server-side).
API_PUBLIC_URL = config("API_PUBLIC_URL", default="http://localhost:8000").rstrip("/")

CELERY_BEAT_SCHEDULE = {
    "messaging-dispatch-due-campaigns": {
        "task": "messaging.dispatch_due_campaigns",
        "schedule": 60.0,
    },
}

# --- Messaging providers (mock locally; keys are phase-3 env) -------------
# Generic HTTPS JSON providers: POST {"to", "body", "channel", "campaign"}
# with "Authorization: Bearer <key>"; 2xx + optional {"id": "..."} marks
# the delivery DELIVERED. Unset = honest mock (SENT, never DELIVERED).
SMS_PROVIDER_API_KEY = config("SMS_PROVIDER_API_KEY", default="")
WHATSAPP_PROVIDER_TOKEN = config("WHATSAPP_PROVIDER_TOKEN", default="")
SMS_PROVIDER_URL = config("SMS_PROVIDER_URL", default="")
WHATSAPP_PROVIDER_URL = config("WHATSAPP_PROVIDER_URL", default="")
# Production sets this True: campaign sends are refused (409) when the
# channel provider is unconfigured instead of fake-marking SENT.
MESSAGING_REQUIRE_PROVIDER = config("MESSAGING_REQUIRE_PROVIDER", default=False, cast=bool)
