"""P1 tests: production Redis cache configuration for DRF throttling."""

import importlib
import sys

from django.conf import settings


def test_default_dev_cache_is_locmem():
    assert settings.CACHES["default"]["BACKEND"] == "django.core.cache.backends.locmem.LocMemCache"


def test_production_settings_use_redis_cache(monkeypatch):
    monkeypatch.setenv("DJANGO_SECRET_KEY", "a-real-production-secret-key")
    monkeypatch.setenv("DJANGO_ALLOWED_HOSTS", "darbar.example.com")
    monkeypatch.setenv("REDIS_URL", "redis://cache.internal:6379/2")

    mod_name = "config.settings.production"
    if mod_name in sys.modules:
        del sys.modules[mod_name]
    prod = importlib.import_module(mod_name)
    assert prod.CACHES["default"]["BACKEND"] == "django.core.cache.backends.redis.RedisCache"
    assert prod.CACHES["default"]["LOCATION"] == "redis://cache.internal:6379/2"
    assert prod.SECURE_HSTS_PRELOAD is False
