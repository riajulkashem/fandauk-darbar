from django.http import JsonResponse
from django.views.decorators.http import require_GET


@require_GET
def health(request):
    """Liveness probe: GET /api/v1/health/"""
    return JsonResponse({"status": "ok", "service": "fandauk-darbar-api"})
