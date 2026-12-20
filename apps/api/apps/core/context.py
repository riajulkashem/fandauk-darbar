"""Request-scoped current user, for audit-field population.

``AuditedModel.save()`` reads the actor from here instead of threading
``request.user`` through every service call. The middleware sets it per
request and resets it afterwards; outside a request (Celery, shell,
seed data) it stays None and audit fields remain null.
"""

import contextvars

_current_user: contextvars.ContextVar = contextvars.ContextVar(
    "current_user", default=None
)


def get_current_user():
    return _current_user.get()


def set_current_user(user):
    return _current_user.set(user)


def reset_current_user(token):
    _current_user.reset(token)
