"""P1 tests: production Redis cache configuration for DRF throttling."""

import importlib
import sys

import pytest
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


def test_default_dev_cache_is_locmem():
    assert settings.CACHES["default"]["BACKEND"] == "django.core.cache.backends.locmem.LocMemCache"


def test_production_settings_use_redis_cache(monkeypatch):
    monkeypatch.setenv("DJANGO_SECRET_KEY", "a-real-production-secret-key")
    monkeypatch.setenv("DJANGO_ALLOWED_HOSTS", "darbar.example.com")
    monkeypatch.setenv("REDIS_URL", "redis://cache.internal:6379/2")
    # Required by the production preflight (fail-fast on unconfigured
    # gateway/email/storage) — the test verifies cache config, not the
    # preflight, so it supplies valid values.
    monkeypatch.setenv("SHURJOPAY_USERNAME", "sp_store")
    monkeypatch.setenv("SHURJOPAY_PASSWORD", "sp_secret")
    monkeypatch.setenv("EMAIL_HOST", "smtp.example.com")
    monkeypatch.setenv("DEFAULT_FROM_EMAIL", "no-reply@example.com")
    monkeypatch.setenv("DJANGO_FILE_STORAGE", "storages.backends.s3.S3Storage")

    mod_name = "config.settings.production"
    if mod_name in sys.modules:
        del sys.modules[mod_name]
    prod = importlib.import_module(mod_name)
    assert prod.CACHES["default"]["BACKEND"] == "django.core.cache.backends.redis.RedisCache"
    assert prod.CACHES["default"]["LOCATION"] == "redis://cache.internal:6379/2"
    assert prod.SECURE_HSTS_PRELOAD is False


def test_production_preflight_raises_when_providers_unconfigured(monkeypatch):
    """The shipped stack must never boot into gateway-down/localhost-SMTP
    mode silently — missing required env raises at import."""
    monkeypatch.setenv("DJANGO_SECRET_KEY", "a-real-production-secret-key")
    monkeypatch.setenv("DJANGO_ALLOWED_HOSTS", "darbar.example.com")
    monkeypatch.delenv("SHURJOPAY_USERNAME", raising=False)
    monkeypatch.delenv("SHURJOPAY_PASSWORD", raising=False)
    monkeypatch.delenv("EMAIL_HOST", raising=False)
    monkeypatch.delenv("DEFAULT_FROM_EMAIL", raising=False)
    monkeypatch.delenv("DJANGO_FILE_STORAGE", raising=False)

    mod_name = "config.settings.production"
    if mod_name in sys.modules:
        del sys.modules[mod_name]
    with pytest.raises(ImproperlyConfigured):
        importlib.import_module(mod_name)
