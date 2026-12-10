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
