"""One-liner DRF router wiring shared by every app's urls.py."""

from rest_framework.routers import DefaultRouter


def router_urls(routes: dict) -> list:
    """Register ``{prefix: viewset}`` pairs on a fresh DefaultRouter.

    A value may be a ``(viewset, basename)`` tuple when the basename
    differs from the prefix; otherwise basename defaults to prefix.
    """
    router = DefaultRouter()
    for prefix, spec in routes.items():
        viewset, basename = spec if isinstance(spec, tuple) else (spec, prefix)
        router.register(prefix, viewset, basename=basename)
    return router.urls
