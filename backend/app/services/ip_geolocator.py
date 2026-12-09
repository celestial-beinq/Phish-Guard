"""Country-level IP geolocation for the network map (informational only).

Uses the free ip-api.com JSON endpoint. Note: this sends the resolved IP
address (never the URL or page) to a third-party service. Results are cached
in memory and failures are silent, so the prediction itself never depends on it.
"""

from __future__ import annotations

import ipaddress
import json
import threading
from collections import OrderedDict
from urllib.error import URLError
from urllib.request import Request, urlopen

GEO_ENDPOINT = "http://ip-api.com/json/{ip}?fields=status,country,countryCode,city,lat,lon"
GEO_TIMEOUT_SECONDS = 2.0
CACHE_SIZE = 512

_cache: OrderedDict[str, dict | None] = OrderedDict()
_lock = threading.Lock()


def _is_public(ip: str) -> bool:
    try:
        return ipaddress.ip_address(ip).is_global
    except ValueError:
        return False


def _fetch(ip: str) -> dict | None:
    request = Request(GEO_ENDPOINT.format(ip=ip), headers={"User-Agent": "PhishGuard/1.0"})
    with urlopen(request, timeout=GEO_TIMEOUT_SECONDS) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if payload.get("status") != "success":
        return None
    return {
        "country": payload.get("country"),
        "countryCode": payload.get("countryCode"),
        "city": payload.get("city") or None,
        "lat": float(payload["lat"]),
        "lon": float(payload["lon"]),
    }


def geolocate_ip(ip: str | None) -> dict | None:
    """Return {country, countryCode, city, lat, lon} or None when unknown."""
    if not ip or not _is_public(ip):
        return None

    with _lock:
        if ip in _cache:
            _cache.move_to_end(ip)
            return _cache[ip]

    try:
        result = _fetch(ip)
    except (URLError, OSError, ValueError, KeyError, TypeError):
        return None  # transient failure: don't cache

    with _lock:
        _cache[ip] = result
        if len(_cache) > CACHE_SIZE:
            _cache.popitem(last=False)
    return result
