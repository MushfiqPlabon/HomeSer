from django.db import connection
from django.http import HttpResponse, JsonResponse


def home_view(request):
    return HttpResponse(
        "<h1>HomeSer API</h1><p>Docs: <a href='/api/schema/swagger-ui/'>Swagger UI</a></p>"
    )


def health_view(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return JsonResponse({"status": "ok", "database": "ok"})
    except Exception as exc:
        return JsonResponse({"status": "error", "detail": str(exc)}, status=503)


def favicon_view(request):
    return HttpResponse(status=204)
