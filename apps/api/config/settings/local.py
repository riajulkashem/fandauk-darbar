from .base import *

DEBUG = True
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "*"]

# Keep e-mail in the console during development.
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

# Dev-only mock payment gateway (no shurjoPay merchant configured locally).
SHURJOPAY_MOCK_ENABLED = True
