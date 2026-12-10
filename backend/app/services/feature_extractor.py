"""Lexical URL feature extraction shared between training and Flask inference (Algorithm 3.2)."""

from dataclasses import dataclass
from urllib.parse import urlsplit
import numpy as np

from app.config import SHORTENING_HOSTS, SPECIAL_CHARACTERS, SUSPICIOUS_KEYWORDS
from app.services.url_validator import is_ipv4_address


@dataclass(frozen=True)
class ExtractedUrlDetails:
    normalized_url: str
    feature_vector: np.ndarray
    matched_keywords: list[str]
    anatomy: dict


def extract_url_details(raw_url: str) -> ExtractedUrlDetails:
    """
    Compute the 9 lexical URL features from Table 2.1 / Algorithm 3.2.

    x1: Domain (host) length; path and query are excluded because the training
        set's legitimate URLs never have paths, which made full-URL length a proxy
        for "has a path" and flagged ordinary article links
    x2: Number of dots
    x3: Number of hyphens
    x4: Number of subdomains (0 if numeric IP host, else max(0, labels - 2))
    x5: Numeric IPv4 address in host (1/0)
    x6: HTTPS scheme (1/0)
    x7: Suspicious keyword count from fixed set K
    x8: Known shortening service host (1/0)
    x9: Special character count from fixed set A
    """
    u = raw_url.strip().lower()
    if "://" not in u:
        parse_target = f"http://{u}"
    else:
        parse_target = u

    try:
        parsed = urlsplit(parse_target)
        scheme = parsed.scheme.lower()
        host = (parsed.hostname or "").lower()
        path = parsed.path or "/"
        query = parsed.query or ""
        fragment = parsed.fragment or ""
    except ValueError:
        # Fallback for malformed brackets/ports in wild dataset URLs
        scheme = u.split("://", 1)[0] if "://" in u else "http"
        remainder = u.split("://", 1)[1] if "://" in u else u
        host_part = remainder.split("/", 1)[0].split("?", 1)[0].split("#", 1)[0]
        host = host_part.split(":", 1)[0].lower()
        path = "/"
        query = ""
        fragment = ""

    x1 = len(host)
    x2 = u.count(".")
    x3 = u.count("-")

    is_ip = is_ipv4_address(host)
    labels = [part for part in host.split(".") if part]

    if is_ip:
        x5 = 1
        x4 = 0
        subdomains: list[str] = []
        domain = host
        tld = ""
    else:
        x5 = 0
        x4 = max(0, len(labels) - 2)
        if len(labels) >= 2:
            tld = labels[-1]
            domain = labels[-2]
            subdomains = labels[:-2]
        else:
            tld = ""
            domain = host
            subdomains = []

    x6 = 1 if scheme == "https" else 0
    matched_keywords = [kw for kw in SUSPICIOUS_KEYWORDS if kw in u]
    x7 = len(matched_keywords)
    x8 = 1 if host in SHORTENING_HOSTS else 0
    x9 = sum(u.count(ch) for ch in SPECIAL_CHARACTERS)

    features = np.array([x1, x2, x3, x4, x5, x6, x7, x8, x9], dtype=np.float64)
    anatomy = {
        "scheme": scheme,
        "host": host,
        "subdomains": subdomains,
        "domain": domain,
        "tld": tld,
        "path": path,
        "query": query,
        "fragment": fragment,
        "isIpAddress": is_ip,
    }

    return ExtractedUrlDetails(
        normalized_url=u,
        feature_vector=features,
        matched_keywords=matched_keywords,
        anatomy=anatomy,
    )


def extract_features_vector(raw_url: str) -> np.ndarray:
    """Convenience wrapper returning the 9-element feature vector for batch training."""
    return extract_url_details(raw_url).feature_vector
