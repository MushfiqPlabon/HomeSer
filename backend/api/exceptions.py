import logging

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def api_exception_handler(exc, context):
    """Consistent DRF error formatter preserving all HTTP status codes."""
    response = exception_handler(exc, context)
    if response is None:
        logger.exception("Unhandled API exception: %s", exc)
        return Response(
            {"code": "INTERNAL_ERROR", "message": "An unexpected error occurred.", "details": {}},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    code = getattr(exc, "default_code", "error")
    if isinstance(code, str):
        code = code.upper()

    data = response.data
    if isinstance(data, dict) and "detail" in data:
        message = str(data["detail"])
        details = {k: v for k, v in data.items() if k != "detail"}
    elif isinstance(data, dict):
        first_val = next(iter(data.values()), "Validation error")
        message = (
            str(first_val[0])
            if isinstance(first_val, list) and first_val
            else str(first_val)
        )
        details = data
    elif isinstance(data, list) and data:
        message = str(data[0])
        details = {"non_field_errors": data}
    else:
        message = str(data)
        details = {}

    response.data = {
        "code": code,
        "message": message,
        "details": details,
    }
    return response
