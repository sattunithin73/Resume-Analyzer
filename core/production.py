from .settings import *
from django.core.exceptions import ImproperlyConfigured

DEBUG = False
if len(SECRET_KEY) < 50 or not os.getenv('ALLOWED_HOSTS') or '*' in ALLOWED_HOSTS:
    raise ImproperlyConfigured('Set a strong SECRET_KEY and explicit ALLOWED_HOSTS.')
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = True
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 3600
SECURE_HSTS_INCLUDE_SUBDOMAINS = False
