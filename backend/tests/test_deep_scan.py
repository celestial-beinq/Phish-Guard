"""Deep scan: page fetch + rules-based page analysis, combined with the URL model (offline)."""

from pathlib import Path

import pytest

from app import create_app
from app.routes import predict_routes
from app.services import page_fetcher
from app.services.page_analyzer import analyze_page
from app.services.page_extractor import extract_page_signals
from app.services.page_fetcher import FetchedPage
from app.services.site_checker import SiteCheckResult
from tests.test_api import _write_sample_artifacts

PHISH_HTML = """<html><head><title>Microsoft account</title></head><body>
<p>Unusual sign-in. Verify within 24 hours.</p>
<form action="https://collect.bad.example/p.php" method="post">
<input name="email"><input type="password" name="passwd"></form></body></html>"""


@pytest.fixture
def client(tmp_path: Path, monkeypatch):
    monkeypatch.setattr(
        predict_routes,
        "resolve_host",
        lambda host: {"host": host, "ip": "93.184.216.34", "resolved": True, "geo": None},
    )
    monkeypatch.setattr(
        predict_routes,
        "check_site",
        lambda url, network=None: SiteCheckResult(True, "reachable", "ok", 200),
    )
    monkeypatch.setattr(
        predict_routes,
        "fetch_page",
        lambda url: FetchedPage(
            ok=True, requested_url=url, final_url=url, status=200,
            content_type="text/html", html=PHISH_HTML,
        ),
    )
    artifact_file = tmp_path / "model_artifacts.json"
    _write_sample_artifacts(artifact_file)
    return create_app(artifacts_path=artifact_file).test_client()


def _fake(verdict):
    return lambda url, page, signals: {
        "verdict": verdict, "riskScore": 90 if verdict == "phishing" else 10,
        "impersonatedBrand": "Microsoft" if verdict == "phishing" else None,
        "reasons": ["r"], "summary": "s", "engine": "test",
    }


def test_page_phishing_overrides_a_safe_url_verdict(client, monkeypatch):
    monkeypatch.setattr(predict_routes, "analyze_page", _fake("phishing"))
    body = client.post("/api/deep-scan", json={"url": "https://docs.github.com/x"}).get_json()
    assert body["trustedDomain"]["domain"] == "github.com"
    assert body["predictedLabel"] == 1
    assert body["verdictSource"] == "page_analysis"
    assert body["deepScan"]["status"] == "analyzed"
    assert body["deepScan"]["flaggedBy"] == ["page_analysis"]
    assert body["deepScan"]["page"]["hasPasswordField"] is True
    assert body["deepScan"]["page"]["forms"][0]["external"] is True


def test_page_analysis_cannot_clear_a_url_the_model_flagged(client, monkeypatch):
    monkeypatch.setattr(predict_routes, "analyze_page", _fake("legitimate"))
    url = "http://secure-login.verify-account.bank-update.example/signin?id=1&x=2"
    first = client.post("/api/predict", json={"url": url}).get_json()
    body = client.post("/api/deep-scan", json={"url": url}).get_json()
    assert body["predictedLabel"] == first["predictedLabel"]
    if first["predictedLabel"] == 1:
        assert body["deepScan"]["flaggedBy"] == ["url_model"]


def test_real_rules_flag_the_fake_microsoft_page(client):
    body = client.post("/api/deep-scan", json={"url": "https://ms-login-check.example/"}).get_json()
    analysis = body["deepScan"]["analysis"]
    assert analysis["verdict"] == "phishing"
    assert analysis["impersonatedBrand"] == "Microsoft"
    assert body["predictedLabel"] == 1


def test_empty_page_skips_analysis(client, monkeypatch):
    monkeypatch.setattr(
        predict_routes,
        "fetch_page",
        lambda url: FetchedPage(ok=False, requested_url=url, final_url=url, error="blocked"),
    )

    def never(*args):
        raise AssertionError("must not analyse without page content")

    monkeypatch.setattr(predict_routes, "analyze_page", never)
    body = client.post("/api/deep-scan", json={"url": "https://example.org"}).get_json()
    assert body["deepScan"]["status"] == "page_unavailable"
    assert body["deepScan"]["analysis"] is None


def test_fetcher_never_contacts_private_addresses(monkeypatch):
    monkeypatch.setattr(page_fetcher, "lookup_ipv4", lambda host: "10.0.0.5")

    def fail(*args, **kwargs):
        raise AssertionError("must not connect")

    monkeypatch.setattr(page_fetcher, "_PinnedHTTPConnection", fail)
    monkeypatch.setattr(page_fetcher, "_PinnedHTTPSConnection", fail)
    page = page_fetcher.fetch_page("http://intranet.example/")
    assert page.ok is False
    assert "non-public" in page.error


def test_fetcher_blocks_redirect_to_private_address(monkeypatch):
    ips = {"public.example": "93.184.216.34", "internal.example": "192.168.1.1"}
    monkeypatch.setattr(page_fetcher, "lookup_ipv4", lambda host: ips.get(host))

    class FakeResponse:
        status = 302

        def getheader(self, name, default=None):
            return "http://internal.example/admin" if name == "Location" else default

    class FakeConn:
        def __init__(self, *args, **kwargs):
            pass

        def request(self, *args, **kwargs):
            pass

        def getresponse(self):
            return FakeResponse()

        def close(self):
            pass

    monkeypatch.setattr(page_fetcher, "_PinnedHTTPConnection", FakeConn)
    page = page_fetcher.fetch_page("http://public.example/")
    assert page.ok is False
    assert page.redirects == ["http://internal.example/admin"]
    assert "non-public" in page.error


def _analyse(html, url, final_url=None, redirects=(), cert=True):
    page = FetchedPage(
        ok=True, requested_url=url, final_url=final_url or url, redirects=list(redirects),
        status=200, content_type="text/html", html=html, certificate_valid=cert,
    )
    return analyze_page(url, page, extract_page_signals(html, page.final_url))


def test_real_brand_login_on_its_own_domain_is_not_flagged():
    html = """<html><head><title>Sign in to your Microsoft account</title></head><body>
    <p>Sign in to continue to Outlook.</p>
    <form action="/common/login" method="post"><input name="loginfmt">
    <input type="password" name="passwd"></form></body></html>"""
    result = _analyse(html, "https://login.microsoftonline.com/common/oauth2/authorize")
    assert result["verdict"] == "legitimate"
    assert result["impersonatedBrand"] is None


def test_ordinary_article_is_legitimate():
    html = "<html><head><title>Phishing - Wikipedia</title></head><body>" + (
        "<p>Phishing is a form of social engineering.</p>" * 40) + "</body></html>"
    assert _analyse(html, "https://en.wikipedia.org/wiki/Phishing")["verdict"] == "legitimate"


def test_safety_claims_and_urgency_add_risk():
    html = """<html><head><title>Account notice</title></head><body>
    <p>Your account has been suspended. Verify your identity within 24 hours.
    This site is safe and not a phishing page.</p></body></html>"""
    result = _analyse(html, "http://notice-center.example/")
    assert result["riskScore"] >= 30
    assert result["verdict"] in {"suspicious", "phishing"}


def test_bad_certificate_and_cross_site_redirect_are_reported():
    html = "<html><head><title>Welcome</title></head><body><p>Hello there</p></body></html>"
    result = _analyse(
        html, "https://short.example/a", final_url="https://landing.other.example/",
        redirects=["https://landing.other.example/"], cert=False,
    )
    joined = " ".join(result["reasons"])
    assert "certificate" in joined and "redirects" in joined
