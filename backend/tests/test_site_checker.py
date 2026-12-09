"""Unit tests for the website existence check (no real network access)."""

from app.services import site_checker


def test_dns_failure_means_not_found():
    result = site_checker.check_site(
        "http://nope.invalid/", {"host": "nope.invalid", "ip": None, "resolved": False}
    )
    assert result.exists is False
    assert result.reason == "dns_failed"


def test_private_addresses_are_never_contacted(monkeypatch):
    def fail(*args, **kwargs):
        raise AssertionError("must not open a connection to a private address")

    monkeypatch.setattr(site_checker.socket, "create_connection", fail)
    for ip in ("192.168.10.24", "127.0.0.1", "10.0.0.5", "169.254.169.254"):
        result = site_checker.check_site(f"http://{ip}/", {"host": ip, "ip": ip, "resolved": True})
        assert result.exists is False
        assert result.reason == "non_public_address"


def test_unreachable_server(monkeypatch):
    calls = []

    def refuse(address, timeout):
        calls.append(address)
        raise ConnectionRefusedError

    monkeypatch.setattr(site_checker.socket, "create_connection", refuse)
    result = site_checker.check_site(
        "http://example.com/", {"host": "example.com", "ip": "93.184.216.34", "resolved": True}
    )
    assert result.exists is False
    assert result.reason == "unreachable"
    assert len(calls) == site_checker.CONNECT_ATTEMPTS
    assert all(addr == ("93.184.216.34", 80) for addr in calls)


def test_reachable_even_if_head_fails(monkeypatch):
    class _Sock:
        def __enter__(self):
            return self

        def __exit__(self, *exc):
            return False

    monkeypatch.setattr(site_checker.socket, "create_connection", lambda *a, **k: _Sock())

    def boom(*args, **kwargs):
        raise OSError("reset")

    monkeypatch.setattr(site_checker, "_head_status", boom)
    result = site_checker.check_site(
        "https://example.com/", {"host": "example.com", "ip": "93.184.216.34", "resolved": True}
    )
    assert result.exists is True
    assert result.http_status is None
