"""Cookie token authentication for SSR-rendered frontend calls.

The web login sets an httpOnly ``darbar-api-token`` cookie mirroring
the DRF token. Browser calls send the token as an ``Authorization``
header, but Next.js server components have no localStorage — they
forward the cookie. Accepting the same token from the cookie makes
SSR and browser auth equivalent (SameSite=Lax cookie; the token is a
secret credential, not ambient session state).
"""

from rest_framework.authentication import BaseAuthentication
from rest_framework.authentication import TokenAuthentication as HeaderTokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import AuthenticationFailed

TOKEN_COOKIE_NAME = "darbar-api-token"


class TokenAuthentication(HeaderTokenAuthentication):
    """Header token auth that never raises on an unknown token.

    The frontend forwards the token ambiently on every request (SSR
    cookie -> ``Authorization`` header, browser localStorage), so a
    stale token (database reset, token rotated/deleted) is common.
    DRF's default raises ``AuthenticationFailed`` in that case, which
    turns even public reads into 401s. Fall through as anonymous
    instead and let permissions decide: protected endpoints still
    reject anonymous users, public reads keep working.
    """

    def authenticate(self, request):
        try:
            return super().authenticate(request)
        except AuthenticationFailed:
            return None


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
