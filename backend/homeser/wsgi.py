"""WSGI config for homeser project."""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "homeser.settings")

application = get_wsgi_application()
app = application
