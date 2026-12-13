"""Shared Flask extensions, created once and bound to the app in create_app()."""

import hmac

from flask import current_app, request
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

from app.config import CLIENT_IP_HEADER, PROXY_SECRET_HEADER


def has_valid_proxy_secret() -> bool:
    """True when the request carries the configured proxy secret."""
    secret = current_app.config.get("PROXY_SECRET")
    sent = request.headers.get(PROXY_SECRET_HEADER, "")
    return bool(secret) and hmac.compare_digest(sent.encode(), secret.encode())


def client_ip() -> str:
    """The visitor's IP: from the proxy's header when the request is verified, else the socket."""
    if has_valid_proxy_secret():
        forwarded = request.headers.get(CLIENT_IP_HEADER, "").strip()
        if forwarded:
            return forwarded
    return get_remote_address()


# Per-client-IP rate limits. Route limits are set with @limiter.limit in the
# blueprints; the defaults and storage come from app.config (see config.py).
limiter = Limiter(key_func=client_ip)
