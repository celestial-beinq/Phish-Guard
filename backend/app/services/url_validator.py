"""Server-side URL validation for FR2, FR7, and NFR security."""

from dataclasses import dataclass
import re
from urllib.parse import urlsplit

from app.config import ALLOWED_URL_PORTS

IPV4_PATTERN = re.compile(
    r"^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$"
)
SCHEME_PATTERN = re.compile(r"^[a-zA-Z][a-zA-Z0-9+.-]*://")


@dataclass(frozen=True)
class ValidationOutcome:
    is_valid: bool
    normalized_url: str = ""
    error_message: str = ""


def is_ipv4_address(host: str) -> bool:
    """Return True when host consists of four octets between 0 and 255."""
    return bool(host and IPV4_PATTERN.match(host))


def validate_url(raw_url: str | None) -> ValidationOutcome:
    """Validate and normalize a user-submitted website URL."""
    if raw_url is None or not isinstance(raw_url, str):
        return ValidationOutcome(False, error_message="URL input must be a non-empty string.")

    trimmed = raw_url.strip()
    if not trimmed:
        return ValidationOutcome(False, error_message="Please enter a website URL.")

    if any(ch.isspace() for ch in trimmed):
        return ValidationOutcome(False, error_message="URLs cannot contain whitespace characters.")

    candidate = trimmed if SCHEME_PATTERN.match(trimmed) else f"http://{trimmed}"

    try:
        parsed = urlsplit(candidate)
    except ValueError:
        return ValidationOutcome(False, error_message="The provided string is not a valid URL.")

    scheme = parsed.scheme.lower()
    if scheme not in ("http", "https"):
        return ValidationOutcome(
            False, error_message="Only http:// and https:// URLs are supported."
        )

    host = (parsed.hostname or "").lower()
    if not host:
        return ValidationOutcome(False, error_message="URL is missing a valid host name.")

    try:
        port = parsed.port
    except ValueError:
        return ValidationOutcome(False, error_message="URL contains an invalid port number.")
    if port is not None and port not in ALLOWED_URL_PORTS:
        return ValidationOutcome(
            False,
            error_message="Only websites on the standard web ports (80 and 443) can be checked.",
        )

    if not is_ipv4_address(host) and "." not in host:
        return ValidationOutcome(
            False, error_message="URL host must be a valid domain name or IPv4 address."
        )

    return ValidationOutcome(True, normalized_url=candidate.lower())
