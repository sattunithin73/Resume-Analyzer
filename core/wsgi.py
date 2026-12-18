import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# Create wsgi.py for production
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

application = get_wsgi_application()
