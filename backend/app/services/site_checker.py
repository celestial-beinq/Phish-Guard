"""Pre-classification existence check: does the website actually exist?

Two steps, both bounded by short timeouts:

1. DNS: the host must resolve to an IPv4 address.
2. Live check: the server must accept a TCP connection on the URL's web port
   (80/443). A quick retry absorbs transient resets.
3. Best effort: a HEAD request (headers only, the page body is never
   downloaded) reads the HTTP status for display. Its failure does not mark
   the site as missing, because the server already accepted a connection.

Safety (SSRF): the request is sent only to public internet addresses, never
to private, loopback, link-local or reserved ranges, and it connects to the
exact IP that was checked (so DNS rebinding cannot redirect it). Redirects are
not followed.
"""

from __future__ import annotations

import http.client
import ipaddress
import socket
import ssl
from dataclasses import dataclass
from urllib.parse import urlsplit

from app.services.host_resolver import resolve_host

HTTP_TIMEOUT_SECONDS = 3.0
CONNECT_TIMEOUT_SECONDS = 3.0
USER_AGENT = "PhishGuard-SiteCheck/1.0 (+existence check, headers only)"


@dataclass(frozen=True)
class SiteCheckResult:
    exists: bool
    reason: str  # "reachable" | "dns_failed" | "non_public_address" | "unreachable"
    message: str
    http_status: int | None = None

    def to_dict(self) -> dict:
        return {
            "exists": self.exists,
            "reason": self.reason,
            "message": self.message,
            "httpStatus": self.http_status,
        }


def _is_public(ip: str) -> bool:
    try:
        return ipaddress.ip_address(ip).is_global
    except ValueError:
        return False


class _PinnedHTTPConnection(http.client.HTTPConnection):
    """HTTP connection to a fixed, pre-validated IP (Host header keeps the name)."""

    def __init__(self, host: str, ip: str, port: int, timeout: float):
        super().__init__(host, port, timeout=timeout)
        self._pinned_ip = ip

    def connect(self) -> None:
        self.sock = socket.create_connection((self._pinned_ip, self.port), self.timeout)


class _PinnedHTTPSConnection(http.client.HTTPSConnection):
    """HTTPS connection to a fixed IP with SNI and certificate checks for the host name."""

    def __init__(self, host: str, ip: str, port: int, timeout: float, context: ssl.SSLContext):
        super().__init__(host, port, timeout=timeout, context=context)
        self._pinned_ip = ip

    def connect(self) -> None:
        raw = socket.create_connection((self._pinned_ip, self.port), self.timeout)
        self.sock = self._context.wrap_socket(raw, server_hostname=self.host)


def _head_status(scheme: str, host: str, ip: str, port: int | None, path: str) -> int:
    if scheme == "https":
        conn = _PinnedHTTPSConnection(
            host, ip, port or 443, HTTP_TIMEOUT_SECONDS, ssl.create_default_context()
        )
        try:
            conn.request("HEAD", path, headers={"User-Agent": USER_AGENT})
            return conn.getresponse().status
        except ssl.SSLCertVerificationError:
            # Bad certificate, but a TLS server is clearly there. Read the status only.
            conn.close()
            insecure = ssl._create_unverified_context()  # noqa: SLF001 - status probe only
            conn = _PinnedHTTPSConnection(host, ip, port or 443, HTTP_TIMEOUT_SECONDS, insecure)
            conn.request("HEAD", path, headers={"User-Agent": USER_AGENT})
            return conn.getresponse().status
        finally:
            conn.close()

    conn = _PinnedHTTPConnection(host, ip, port or 80, HTTP_TIMEOUT_SECONDS)
    try:
        conn.request("HEAD", path, headers={"User-Agent": USER_AGENT})
        return conn.getresponse().status
    finally:
        conn.close()


def _accepts_connection(ip: str, port: int) -> bool:
    """True when the server accepts a TCP connection (one retry on refused/reset)."""
    for attempt in range(2):
        try:
            with socket.create_connection((ip, port), CONNECT_TIMEOUT_SECONDS):
                return True
        except (ConnectionRefusedError, ConnectionResetError):
            if attempt == 0:
                continue
            return False
        except OSError:  # timeouts, unreachable network: don't spend another 3s
            return False
    return False


def check_site(normalized_url: str, network: dict | None = None) -> SiteCheckResult:
    """Check whether the website behind ``normalized_url`` exists and answers."""
    parts = urlsplit(normalized_url)
    host = (parts.hostname or "").lower()
    network = network if network is not None else resolve_host(host)
    ip = network.get("ip")

    if not ip:
        return SiteCheckResult(
            False,
            "dns_failed",
            f"The domain '{host}' does not exist (no DNS record was found).",
        )

    if not _is_public(ip):
        return SiteCheckResult(
            False,
            "non_public_address",
            f"'{host}' points to a private or reserved address ({ip}), "
            "so it is not a website on the public internet.",
        )

    path = parts.path or "/"
    if parts.query:
        path = f"{path}?{parts.query}"

    port = parts.port or (443 if parts.scheme == "https" else 80)
    if not _accepts_connection(ip, port):
        return SiteCheckResult(
            False,
            "unreachable",
            f"'{host}' has a DNS record ({ip}) but no web server answered on port {port}.",
        )

    try:
        status: int | None = _head_status(parts.scheme, host, ip, parts.port, path)
    except (OSError, http.client.HTTPException, ValueError):
        status = None  # server is up; it just didn't complete a HEAD exchange

    return SiteCheckResult(True, "reachable", "The website exists and responded.", status)
