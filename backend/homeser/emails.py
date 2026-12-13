import logging

from django.conf import settings
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.utils.html import strip_tags

logger = logging.getLogger(__name__)


def send_templated_email(
    subject: str,
    template_name: str,
    context: dict,
    recipient_list: list[str],
) -> bool:
    """Render an HTML email template with plain-text fallback and send safely."""
    merged_context = {"site_name": "HomeSer", **context}
    try:
        html_message = render_to_string(template_name, merged_context)
        plain_message = strip_tags(html_message)
        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=recipient_list,
            html_message=html_message,
            fail_silently=False,
        )
        return True
    except Exception:
        logger.exception("Failed sending email '%s' to %s", subject, recipient_list)
        return False
