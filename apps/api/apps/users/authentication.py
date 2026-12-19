"""Cookie token authentication for SSR-rendered frontend calls.

The web login sets an httpOnly ``darbar-api-token`` cookie mirroring
the DRF token. Browser calls send the token as an ``Authorization``
header, but Next.js server components have no localStorage — they
forward the cookie. Accepting the same token from the cookie makes
SSR and browser auth equivalent (SameSite=Lax cookie; the token is a
secret credential, not ambient session state).
"""

from rest_framework.authentication import BaseAuthentication
from rest_framework.authtoken.models import Token

TOKEN_COOKIE_NAME = "darbar-api-token"


class CookieTokenAuthentication(BaseAuthentication):
    """Authenticate via the ``darbar-api-token`` httpOnly cookie.

    Unknown/absent cookie values fall through to the next
    authenticator (never raise), matching header-token behaviour.
    """

    def authenticate(self, request):
        key = request.COOKIES.get(TOKEN_COOKIE_NAME)
        if not key:
            return None
        try:
            token = Token.objects.select_related("user").get(key=key)
        except Token.DoesNotExist:
            return None
        if not token.user.is_active:
            return None
        return (token.user, token)

    def authenticate_header(self, request):
        return "Token"
