"""DRF throttling helpers."""

from rest_framework.throttling import AnonRateThrottle


class SafeReadAnonThrottle(AnonRateThrottle):
    """Rate-limit anonymous writes only.

    Server-side page renders (SSR) and production builds read several
    public content endpoints per page view with no user attached; those
    GETs used to drain the shared 200/hour anon bucket and turned builds
    and pages into 429s. Public reads are already unthrottled on the
    composite content views, so align the default anon throttle with
    that: safe methods pass, anonymous writes stay rate-limited.
    """

    def allow_request(self, request, view):
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return super().allow_request(request, view)
