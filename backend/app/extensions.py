"""Shared Flask extensions, created once and bound to the app in create_app()."""

from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

# Per-client-IP rate limits. Route limits are set with @limiter.limit in the
# blueprints; the defaults and storage come from app.config (see config.py).
limiter = Limiter(key_func=get_remote_address)
