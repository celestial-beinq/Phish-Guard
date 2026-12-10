"""Safe, bounded download of a page's HTML for the opt-in deep scan.

Only used when the user asks for a deep scan. The page's scripts are never
run. Every request (including each redirect hop) goes only to a public
internet address and connects to the exact IP that was checked, so the scan
cannot be pointed at private networks or redirected there by DNS rebinding.
"""

from __future__ import annotations

import http.client
import ssl
from dataclasses import dataclass, field
from urllib.parse import urljoin, urlsplit

from app.services.host_resolver import lookup_ipv4
from app.services.site_checker import _is_public, _PinnedHTTPConnection, _PinnedHTTPSConnection

FETCH_TIMEOUT_SECONDS = 6.0
MAX_REDIRECTS = 5
MAX_BODY_BYTES = 1_000_000
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0 Safari/537.36 PhishGuard-DeepScan/1.0"
)


@dataclass
class FetchedPage:
    ok: bool
    requested_url: str
    final_url: str
    redirects: list[str] = field(default_factory=list)
    status: int | None = None
    content_type: str = ""
    html: str = ""
    truncated: bool = False
    certificate_valid: bool | None = None
    error: str | None = None


class FetchError(Exception):
    pass


def _open(url: str) -> tuple[http.client.HTTPResponse, http.client.HTTPConnection, bool | None]:
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https"):
        raise FetchError(f"Unsupported scheme '{parts.scheme}'.")
    host = (parts.hostname or "").lower()
    ip = lookup_ipv4(host)
    if not ip:
        raise FetchError(f"'{host}' could not be resolved.")
    if not _is_public(ip):
        raise FetchError(f"'{host}' points to a non-public address; it was not contacted.")

    path = parts.path or "/"
    if parts.query:
        path = f"{path}?{parts.query}"
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        "Accept-Encoding": "identity",
    }

    if parts.scheme == "https":
        cert_valid: bool | None = True
        conn: http.client.HTTPConnection = _PinnedHTTPSConnection(
            host, ip, parts.port or 443, FETCH_TIMEOUT_SECONDS, ssl.create_default_context()
        )
        try:
            conn.request("GET", path, headers=headers)
            return conn.getresponse(), conn, cert_valid
        except ssl.SSLCertVerificationError:
            conn.close()
            insecure = ssl._create_unverified_context()  # noqa: SLF001 - analysed, never trusted
            conn = _PinnedHTTPSConnection(host, ip, parts.port or 443, FETCH_TIMEOUT_SECONDS, insecure)
            conn.request("GET", path, headers=headers)
            return conn.getresponse(), conn, False

    conn = _PinnedHTTPConnection(host, ip, parts.port or 80, FETCH_TIMEOUT_SECONDS)
    conn.request("GET", path, headers=headers)
    return conn.getresponse(), conn, None


def _decode(body: bytes, content_type: str) -> str:
    charset = "utf-8"
    for piece in content_type.split(";"):
        piece = piece.strip().lower()
        if piece.startswith("charset="):
            charset = piece.split("=", 1)[1].strip("\"' ") or "utf-8"
    try:
        return body.decode(charset, errors="replace")
    except LookupError:
        return body.decode("utf-8", errors="replace")


def fetch_page(url: str) -> FetchedPage:
    """GET ``url`` following up to MAX_REDIRECTS safe redirects; never raises."""
    result = FetchedPage(ok=False, requested_url=url, final_url=url)
    current = url
    try:
        for _ in range(MAX_REDIRECTS + 1):
            response, conn, cert_valid = _open(current)
            try:
                result.status = response.status
                result.certificate_valid = cert_valid
                location = response.getheader("Location")
                if response.status in (301, 302, 303, 307, 308) and location:
                    current = urljoin(current, location.strip())
                    result.redirects.append(current)
                    continue

                result.final_url = current
                result.content_type = response.getheader("Content-Type", "") or ""
                if "html" not in result.content_type.lower() and result.content_type:
                    result.error = f"The page is not HTML ({result.content_type.split(';')[0]})."
                    return result
                body = response.read(MAX_BODY_BYTES + 1)
                result.truncated = len(body) > MAX_BODY_BYTES
                result.html = _decode(body[:MAX_BODY_BYTES], result.content_type)
                result.ok = True
                return result
            finally:
                conn.close()
        result.final_url = current
        result.error = f"Stopped after {MAX_REDIRECTS} redirects."
    except FetchError as exc:
        result.error = str(exc)
    except (OSError, http.client.HTTPException, ValueError) as exc:
        result.error = f"The page could not be downloaded ({exc.__class__.__name__})."
    return result
