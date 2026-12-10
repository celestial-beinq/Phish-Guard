"""Known-website allowlist built from the Tranco top-sites ranking.

Well-known websites (e.g. wikipedia.org, github.com, bbc.co.uk) are reported as
safe even when their URL is long, because the lexical model was trained on a
dataset whose legitimate URLs never contain paths and so over-penalises length.

Hosts where anyone can publish content (free site builders, file sharing,
cloud storage, URL shorteners, dynamic DNS) are never trusted, since phishing
pages are often hosted on them.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from app.config import SHORTENING_HOSTS
from app.services.url_validator import is_ipv4_address

TRUSTED_DOMAINS_PATH = Path(__file__).resolve().parent.parent / "resources" / "trusted_domains.txt"

# Hosts (and their subdomains) that serve user-published content.
USER_CONTENT_HOSTS = frozenset(
    {
        # Google
        "docs.google.com", "drive.google.com", "sites.google.com", "forms.gle",
        "storage.googleapis.com", "googleusercontent.com", "appspot.com",
        "web.app", "firebaseapp.com", "translate.goog", "script.google.com",
        # Microsoft
        "sharepoint.com", "onedrive.live.com", "1drv.ms", "azurewebsites.net",
        "blob.core.windows.net", "web.core.windows.net", "forms.office.com",
        # Amazon / CDNs / edge platforms
        "amazonaws.com", "cloudfront.net", "pages.dev", "workers.dev", "r2.dev",
        "vercel.app", "netlify.app", "herokuapp.com", "onrender.com", "fly.dev",
        "railway.app", "glitch.me", "repl.co", "replit.app", "replit.dev",
        "surge.sh", "github.io", "githubusercontent.com", "gitlab.io",
        "bitbucket.io", "ngrok.io", "ngrok-free.app", "ngrok.app", "trycloudflare.com",
        "ipfs.io", "dweb.link", "fleek.co",
        # Site builders and blogs
        "blogspot.com", "wordpress.com", "wixsite.com", "wix.com", "weebly.com",
        "squarespace.com", "webflow.io", "framer.app", "framer.website",
        "godaddysites.com", "square.site", "mystrikingly.com", "jimdofree.com",
        "carrd.co", "notion.site", "tumblr.com", "medium.com", "substack.com",
        "000webhostapp.com", "000webhost.com", "byethost.com", "freehosting.com",
        "tilda.ws", "yolasite.com", "site123.me", "webnode.page", "canva.site",
        "linktr.ee", "beacons.ai",
        # File sharing and forms
        "dropbox.com", "dropboxusercontent.com", "box.com", "mediafire.com",
        "wetransfer.com", "we.tl", "typeform.com", "jotform.com", "formstack.com",
        "surveymonkey.com", "123formbuilder.com",
        # Dynamic DNS
        "duckdns.org", "no-ip.com", "ddns.net", "hopto.org", "zapto.org",
        "sytes.net", "serveo.net", "dynu.net", "freedns.afraid.org",
        # URL shorteners beyond the model's list
        "tinyurl.com", "rebrand.ly", "shorturl.at", "t.ly", "s.id", "cutt.ly",
        "lnkd.in", "trib.al", "qrco.de", "rb.gy",
    }
    | set(SHORTENING_HOSTS)
)


@dataclass(frozen=True)
class TrustedDomainMatch:
    domain: str
    rank: int

    def to_dict(self) -> dict:
        return {"domain": self.domain, "rank": self.rank, "source": "Tranco top sites"}


def _matches(host: str, suffixes: frozenset[str] | dict) -> str | None:
    """Return the entry that equals ``host`` or one of its parent domains."""
    labels = host.split(".")
    for i in range(len(labels) - 1):
        candidate = ".".join(labels[i:])
        if candidate in suffixes:
            return candidate
    return None


@lru_cache(maxsize=1)
def _load_ranks() -> dict[str, int]:
    ranks: dict[str, int] = {}
    if not TRUSTED_DOMAINS_PATH.exists():
        return ranks
    with TRUSTED_DOMAINS_PATH.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            rank, _, domain = line.partition(",")
            ranks.setdefault(domain.lower(), int(rank))
    return ranks


def find_trusted_domain(host: str) -> TrustedDomainMatch | None:
    """Match ``host`` (or a parent domain) against the known-website list."""
    host = (host or "").strip().lower().rstrip(".")
    if not host or "." not in host or is_ipv4_address(host):
        return None
    if _matches(host, USER_CONTENT_HOSTS):
        return None

    ranks = _load_ranks()
    domain = _matches(host, ranks)
    if domain is None:
        return None
    return TrustedDomainMatch(domain=domain, rank=ranks[domain])
