import pytest

from app.services.trusted_domains import find_trusted_domain


@pytest.mark.parametrize(
    "host, domain",
    [
        ("en.wikipedia.org", "wikipedia.org"),
        ("www.bbc.co.uk", "bbc.co.uk"),
        ("login.microsoftonline.com", "microsoftonline.com"),
        ("google.com", "google.com"),
    ],
)
def test_well_known_hosts_match_their_domain(host, domain):
    match = find_trusted_domain(host)
    assert match is not None
    assert match.domain == domain
    assert match.rank >= 1


@pytest.mark.parametrize(
    "host",
    [
        "evil.blogspot.com",  # user-published site
        "docs.google.com",  # Google Forms / Docs phishing
        "bit.ly",  # shortener: destination unknown
        "google.com.evil.example",  # brand used as a subdomain
        "paypal-login.com",  # look-alike, not the real domain
        "co.uk",  # public suffix
        "203.0.113.45",  # raw IP
        "",
    ],
)
def test_untrusted_hosts_are_not_matched(host):
    assert find_trusted_domain(host) is None
