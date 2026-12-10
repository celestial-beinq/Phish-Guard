"""Best-effort DNS resolution of a URL host to an IPv4 address.

Only a DNS lookup is performed: the target page is never requested, so the
URL-only classification guarantee still holds. The resolved IP is then
geolocated to a country via ip_geolocator. The result is informational
(used for the network map in the UI) and never feeds the model.
"""

from __future__ import annotations

import socket
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout

from app.services.ip_geolocator import geolocate_ip
from app.services.url_validator import is_ipv4_address

DNS_TIMEOUT_SECONDS = 1.5
_executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="dns")


def _lookup(host: str) -> str | None:
    infos = socket.getaddrinfo(host, None, family=socket.AF_INET, type=socket.SOCK_STREAM)
    return infos[0][4][0] if infos else None


def lookup_ipv4(host: str | None) -> str | None:
    """DNS lookup only (no geolocation), bounded by the same timeout."""
    host = (host or "").strip().lower()
    if not host:
        return None
    if is_ipv4_address(host):
        return host
    future = _executor.submit(_lookup, host)
    try:
        return future.result(timeout=DNS_TIMEOUT_SECONDS)
    except (FutureTimeout, OSError, UnicodeError):
        return None


def resolve_host(host: str | None) -> dict:
    """Return {"host", "ip", "resolved", "geo"} for the given host name."""
    host = (host or "").strip().lower()
    if not host:
        return {"host": host, "ip": None, "resolved": False, "geo": None}

    if is_ipv4_address(host):
        return {"host": host, "ip": host, "resolved": True, "geo": geolocate_ip(host)}

    future = _executor.submit(_lookup, host)
    try:
        ip = future.result(timeout=DNS_TIMEOUT_SECONDS)
    except (FutureTimeout, OSError, UnicodeError):
        ip = None
    return {"host": host, "ip": ip, "resolved": ip is not None, "geo": geolocate_ip(ip)}
