"""Explicit single-machine development settings."""
from .settings import *

DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': BASE_DIR / 'workspace.sqlite3'}}
USE_QUEUE = False
DEBUG = False
MEDIA_ROOT = BASE_DIR / 'media' / 'local'


# Keep development cookies separate from other Django apps on localhost.
SESSION_COOKIE_NAME = 'resumeai_local'
CSRF_COOKIE_NAME = 'resumeai_csrf'
from django.core.management.utils import get_random_secret_key
key_path = BASE_DIR / 'workspace.local-key'
if not key_path.exists():
    key_path.write_text(get_random_secret_key())
SECRET_KEY = key_path.read_text()
