"""Publishes the requesting user into ``apps.core.context`` per request.

Session auth (Django admin) is already on ``request.user``. DRF token
auth (Authorization header / httpOnly cookie) authenticates inside the
view, after Django middleware has run, so for audit attribution only
this resolves the same token the way DRF would. This never grants
access — it only labels who created/updated a row.
"""

from rest_framework.authtoken.models import Token

from apps.users.authentication import TOKEN_COOKIE_NAME

from .context import reset_current_user, set_current_user


def _user_from_token(key):
    if not key:
        return None
    token = Token.objects.select_related("user").filter(key=key).first()
    if token is None or not token.user.is_active:
        return None
    return token.user


def _resolve_user(request):
    user = getattr(request, "user", None)
    if user is not None and getattr(user, "is_authenticated", False):
        return user
    key = request.COOKIES.get(TOKEN_COOKIE_NAME)
    if not key:
        parts = request.headers.get("Authorization", "").split()
        if len(parts) == 2 and parts[0].lower() == "token":
            key = parts[1]
    return _user_from_token(key)


class CurrentUserMiddleware:
    sync_capable = True
    async_capable = False

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        token = set_current_user(_resolve_user(request))
        try:
            return self.get_response(request)
        finally:
            reset_current_user(token)
