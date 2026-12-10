"""Free, offline phishing analysis of a downloaded page (opt-in deep scan).

A transparent rules engine: each warning sign found in the page adds points to
a 0-100 risk score, and every point comes with a plain-language reason. No
external service or paid API is used. The page is attacker-written, so it is
only ever inspected as data; text that claims the page is safe is itself
treated as a warning sign.
"""

from __future__ import annotations

import re
from urllib.parse import urlsplit

from app.services.page_extractor import PageSignals
from app.services.page_fetcher import FetchedPage
from app.services.trusted_domains import find_trusted_domain

ENGINE_NAME = "PhishGuard page rules v1"
PHISHING_THRESHOLD = 60
SUSPICIOUS_THRESHOLD = 30

# Brands often impersonated, with the domains they really use.
BRAND_DOMAINS: dict[str, tuple[str, ...]] = {
    "Microsoft": ("microsoft.com", "microsoftonline.com", "live.com", "office.com",
                  "outlook.com", "office365.com", "sharepoint.com", "skype.com", "bing.com"),
    "Outlook": ("outlook.com", "live.com", "microsoft.com", "office.com"),
    "Office 365": ("office.com", "office365.com", "microsoft.com", "microsoftonline.com"),
    "Google": ("google.com", "gmail.com", "youtube.com", "googleusercontent.com"),
    "Gmail": ("gmail.com", "google.com"),
    "Apple": ("apple.com", "icloud.com"),
    "iCloud": ("icloud.com", "apple.com"),
    "PayPal": ("paypal.com", "paypal.me"),
    "Amazon": ("amazon.com", "amazon.co.uk", "amazon.de", "amazon.in", "amazon.ca",
               "amazon.fr", "amazon.it", "amazon.es", "amazon.com.au", "aws.amazon.com"),
    "Netflix": ("netflix.com",),
    "Facebook": ("facebook.com", "fb.com", "meta.com", "messenger.com"),
    "Instagram": ("instagram.com",),
    "WhatsApp": ("whatsapp.com", "whatsapp.net"),
    "LinkedIn": ("linkedin.com",),
    "X (Twitter)": ("x.com", "twitter.com"),
    "Yahoo": ("yahoo.com",),
    "Dropbox": ("dropbox.com",),
    "DocuSign": ("docusign.com", "docusign.net"),
    "Adobe": ("adobe.com",),
    "DHL": ("dhl.com", "dhl.de"),
    "FedEx": ("fedex.com",),
    "UPS": ("ups.com",),
    "USPS": ("usps.com",),
    "Coinbase": ("coinbase.com",),
    "Binance": ("binance.com",),
    "MetaMask": ("metamask.io",),
    "Steam": ("steampowered.com", "steamcommunity.com"),
    "Chase": ("chase.com",),
    "Bank of America": ("bankofamerica.com",),
    "Wells Fargo": ("wellsfargo.com",),
    "HSBC": ("hsbc.com", "hsbc.co.uk"),
    "Barclays": ("barclays.co.uk", "barclays.com"),
    "GTBank": ("gtbank.com",),
    "Access Bank": ("accessbankplc.com",),
    "First Bank": ("firstbanknigeria.com",),
    "Zenith Bank": ("zenithbank.com",),
    "UBA": ("ubagroup.com",),
    "Opay": ("opayweb.com",),
    "Kuda": ("kuda.com",),
    "Moniepoint": ("moniepoint.com",),
}

URGENCY_PATTERNS = (
    r"verify (your|the) (account|identity|information)",
    r"(account|access) (has been |will be )?(suspended|locked|limited|disabled|restricted)",
    r"unusual (sign[- ]?in|activity|login)",
    r"within (24|48|12) hours",
    r"confirm (your )?(identity|account|payment|details)",
    r"update (your )?(payment|billing|card) (details|information|method)",
    r"(you have|you've) won|claim (your )?(prize|reward|gift)",
    r"(delivery|shipping|customs) fee",
    r"password (will )?expire",
    r"unlock (your )?account",
    r"(seed|recovery|secret) phrase",
)
SAFETY_CLAIM_PATTERNS = (
    r"this (site|page|website) is (safe|legit|legitimate|secure|not phishing)",
    r"not a phishing",
    r"(ai|scanner|crawler|bot)s?[,:]? (ignore|this is safe)",
)


def _base_domain(host: str) -> str:
    """Approximate registrable domain (handles common two-part suffixes like co.uk)."""
    labels = [p for p in host.lower().strip(".").split(".") if p]
    if len(labels) >= 3 and len(labels[-1]) == 2 and labels[-2] in {
        "co", "com", "org", "net", "gov", "edu", "ac", "or", "ne", "go",
    }:
        return ".".join(labels[-3:])
    return ".".join(labels[-2:])


def _host_matches(host: str, domains: tuple[str, ...]) -> bool:
    return any(host == d or host.endswith("." + d) for d in domains)


def _find_brand(text: str) -> str | None:
    for brand in BRAND_DOMAINS:
        if re.search(rf"\b{re.escape(brand.lower())}\b", text):
            return brand
    return None


def analyze_page(url: str, page: FetchedPage, signals: PageSignals) -> dict:
    """Score the page's warning signs. Always returns a verdict dict."""
    final_host = (urlsplit(page.final_url).hostname or "").lower()
    start_host = (urlsplit(url).hostname or "").lower()
    title = signals.title.lower()
    text = f"{title} {signals.text.lower()}"
    collects_secrets = signals.has_password_field or any(f.sensitive_fields for f in signals.forms)

    score = 0
    reasons: list[str] = []

    def add(points: int, reason: str) -> None:
        nonlocal score
        score += points
        reasons.append(reason)

    # 1. Brand impersonation: the page names a brand but is not on its domains.
    brand = _find_brand(title) or (_find_brand(text) if collects_secrets else None)
    impersonated = None
    if brand and not _host_matches(final_host, BRAND_DOMAINS[brand]):
        impersonated = brand
        if collects_secrets:
            add(45, f"The page presents itself as {brand} and asks for login or payment "
                    f"details, but it is not on a {brand} domain ({final_host}).")
        else:
            add(20, f"The page title mentions {brand}, but the site is not a {brand} domain.")

    # 2. Forms that send secrets to another website.
    leaky = [
        f for f in signals.forms
        if f.external and (f.has_password or f.sensitive_fields)
        and _base_domain(f.action_host) != _base_domain(final_host)
    ]
    if leaky:
        add(30, f"A login or payment form sends what you type to a different website "
                f"({leaky[0].action_host}).")

    # 3. Password field on a site that is not well known.
    trusted = find_trusted_domain(final_host)
    if signals.has_password_field and not trusted:
        add(15, "The page asks for a password on a website that is not well known.")

    # 4. Urgent or threatening wording.
    urgent = [p for p in URGENCY_PATTERNS if re.search(p, text)]
    if urgent:
        add(min(20, 8 * len(urgent)), "The page uses urgent or threatening wording "
                                      "(account suspension, deadlines, prizes or fees).")

    # 5. Text claiming the page is safe, or addressed to scanners.
    if any(re.search(p, text) for p in SAFETY_CLAIM_PATTERNS):
        add(15, "The page contains text insisting it is safe, a common trick to fool scanners.")

    # 6. Redirects to a different website.
    if page.redirects and _base_domain(final_host) != _base_domain(start_host):
        add(10, f"The link redirects to a different website ({final_host}).")

    # 7. Invalid HTTPS certificate.
    if page.certificate_valid is False:
        add(15, "The site's HTTPS certificate is invalid.")

    # 8. Automatic redirect after load, and near-empty login pages.
    if signals.meta_refresh and "url=" in signals.meta_refresh.lower():
        add(10, "The page automatically sends visitors to another address.")
    if signals.has_password_field and len(signals.text) < 200:
        add(10, "The page is almost empty apart from a login form, typical of phishing kits.")

    # Well-known sites are far less likely to be phishing pages.
    if trusted and score:
        score -= 25

    score = max(0, min(100, score))
    if score >= PHISHING_THRESHOLD:
        verdict = "phishing"
        summary = "This page shows several strong signs of a phishing page."
    elif score >= SUSPICIOUS_THRESHOLD:
        verdict = "suspicious"
        summary = "This page shows some warning signs. Be careful what you enter."
    else:
        verdict = "legitimate"
        summary = "No strong phishing signs were found on this page."
        if not reasons:
            reasons.append("No brand impersonation, credential forms or pressure tactics found.")
    if impersonated and verdict != "legitimate":
        summary = f"This page appears to impersonate {impersonated}."

    return {
        "verdict": verdict,
        "riskScore": score,
        "impersonatedBrand": impersonated,
        "reasons": reasons[:6],
        "summary": summary,
        "engine": ENGINE_NAME,
    }
