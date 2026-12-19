from .base import *

DEBUG = True
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "*"]

# Keep e-mail in the console during development.
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

# No SHURJOPAY_MOCK_ENABLED flag: with DEBUG=True and no shurjoPay
# credentials in the env, the dev mock gateway serves (see
# apps.donations.services.mock_provider_enabled).
