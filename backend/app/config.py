"""Configuration and domain constants for PhishGuard backend and ML pipeline."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_RAW_DIR = BASE_DIR / "data" / "raw"
DATA_PROCESSED_DIR = BASE_DIR / "data" / "processed"
ARTIFACTS_DIR = BASE_DIR / "artifacts"

DEFAULT_DATASET_PATH = DATA_RAW_DIR / "PhiUSIIL_Phishing_URL_Dataset.csv"
CLEANED_DATASET_PATH = DATA_PROCESSED_DIR / "cleaned_urls.csv"
MODEL_ARTIFACTS_PATH = ARTIFACTS_DIR / "model_artifacts.json"

# Browser origins allowed to call the API (comma-separated). Defaults to the
# Angular dev server; set PHISHGUARD_CORS_ORIGINS to your frontend URL in production.
CORS_ALLOWED_ORIGINS = tuple(
    origin.strip()
    for origin in os.environ.get(
        "PHISHGUARD_CORS_ORIGINS", "http://localhost:4200,http://127.0.0.1:4200"
    ).split(",")
    if origin.strip()
)

# Per-client-IP rate limits (Flask-Limiter syntax, e.g. "10 per minute; 100 per day").
# /predict and /deep-scan make the server contact the submitted site, so they are
# the tightest; /classify is offline. RATE_LIMIT_DEFAULT covers every other route.
RATE_LIMIT_PREDICT = os.environ.get("PHISHGUARD_RATE_LIMIT_PREDICT", "10 per minute; 200 per day")
RATE_LIMIT_DEEP_SCAN = os.environ.get("PHISHGUARD_RATE_LIMIT_DEEP_SCAN", "3 per minute; 50 per day")
RATE_LIMIT_CLASSIFY = os.environ.get("PHISHGUARD_RATE_LIMIT_CLASSIFY", "60 per minute")
RATE_LIMIT_DEFAULT = os.environ.get("PHISHGUARD_RATE_LIMIT_DEFAULT", "120 per minute")
# Where counters are kept. memory:// is per process; use redis://host:6379 when
# running several workers so they share one count.
RATE_LIMIT_STORAGE_URI = os.environ.get("PHISHGUARD_RATE_LIMIT_STORAGE", "memory://")
# Number of reverse proxies in front of Flask (e.g. 1 for nginx). When set, the
# client IP is read from X-Forwarded-For; leave 0 when Flask is reached directly,
# or clients could spoof the header to dodge the limits.
TRUSTED_PROXY_COUNT = int(os.environ.get("PHISHGUARD_TRUSTED_PROXIES", "0"))

# /api/model/metrics and /api/model/parameters (learned weights, scaling, cost
# history) are hidden unless this is set to true; when hidden they answer 404 like
# any unknown route. Turn on for demos or grading.
EXPOSE_MODEL_INFO = os.environ.get("PHISHGUARD_EXPOSE_MODEL_INFO", "false").strip().lower() in (
    "1",
    "true",
    "yes",
)

# Shared secret between the Netlify edge proxy and this API. When set, every /api
# request except /api/health must carry it in PROXY_SECRET_HEADER, or it gets a 404,
# so calling the backend's own URL directly is useless. Leave unset for local dev.
PROXY_SECRET = os.environ.get("PHISHGUARD_PROXY_SECRET", "").strip()
PROXY_SECRET_HEADER = "X-PhishGuard-Proxy-Secret"
# Set by the proxy to the visitor's IP; trusted only on requests with a valid secret.
CLIENT_IP_HEADER = "X-PhishGuard-Client-IP"

# The submitted URL may only use the standard web ports, so the server cannot be
# used to probe other ports (SSH, databases, ...) on arbitrary hosts.
ALLOWED_URL_PORTS = frozenset({80, 443})

DECISION_THRESHOLD = 0.5
TRAIN_RATIO = 0.8
RANDOM_SEED = 42

DEFAULT_LEARNING_RATE = 1.0
DEFAULT_MAX_EPOCHS = 5000
DEFAULT_TOLERANCE = 1e-7
DEFAULT_L2_LAMBDA = 0.0

# Fixed sets from Section 3.6.3 (Equation 3.9 and Algorithm 3.2)
SUSPICIOUS_KEYWORDS = (
    "login",
    "verify",
    "secure",
    "account",
    "update",
    "bank",
    "signin",
    "confirm",
    "password",
)

SHORTENING_HOSTS = frozenset(
    {
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "goo.gl",
        "ow.ly",
        "is.gd",
        "buff.ly",
        "rb.gy",
        "cutt.ly",
        "shorturl.at",
        "tiny.cc",
    }
)

SPECIAL_CHARACTERS = ("@", "?", "=", "%", "&")

FEATURE_METADATA = (
    ("x1", "host_length", "Domain length"),
    ("x2", "dot_count", "Number of dots"),
    ("x3", "hyphen_count", "Number of hyphens"),
    ("x4", "subdomain_count", "Number of subdomains"),
    ("x5", "has_ip_in_host", "IP address in host"),
    ("x6", "uses_https", "Use of HTTPS"),
    ("x7", "suspicious_keyword_count", "Suspicious keywords"),
    ("x8", "is_shortening_service", "Shortening service"),
    ("x9", "special_char_count", "Special characters"),
)
