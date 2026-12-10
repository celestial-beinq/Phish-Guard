"""Turn raw HTML into the compact, structured signals the deep-scan rules engine reads."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

MAX_TEXT_CHARS = 6000
MAX_LINK_HOSTS = 15
_SKIP_TAGS = {"script", "style", "noscript", "template", "svg", "head"}
_SENSITIVE_NAMES = re.compile(
    r"pass|pwd|otp|pin|cvv|cvc|card|ccnum|ssn|bvn|account|acct|routing|iban|secret|token|code",
    re.IGNORECASE,
)


@dataclass
class PageForm:
    action: str
    action_host: str
    method: str
    has_password: bool
    sensitive_fields: list[str]
    external: bool

    def to_dict(self) -> dict:
        return {
            "action": self.action,
            "actionHost": self.action_host,
            "method": self.method,
            "hasPassword": self.has_password,
            "sensitiveFields": self.sensitive_fields,
            "external": self.external,
        }


@dataclass
class PageSignals:
    title: str = ""
    text: str = ""
    forms: list[PageForm] = field(default_factory=list)
    has_password_field: bool = False
    link_count: int = 0
    external_link_hosts: list[str] = field(default_factory=list)
    iframe_count: int = 0
    script_count: int = 0
    meta_refresh: str | None = None
    favicon_host: str | None = None

    def to_dict(self) -> dict:
        return {
            "title": self.title,
            "textLength": len(self.text),
            "forms": [f.to_dict() for f in self.forms],
            "hasPasswordField": self.has_password_field,
            "linkCount": self.link_count,
            "externalLinkHosts": self.external_link_hosts,
            "iframeCount": self.iframe_count,
            "scriptCount": self.script_count,
            "metaRefresh": self.meta_refresh,
        }


class _Parser(HTMLParser):
    def __init__(self, base_url: str) -> None:
        super().__init__(convert_charrefs=True)
        self.base_url = base_url
        self.page_host = (urlsplit(base_url).hostname or "").lower()
        self.signals = PageSignals()
        self._skip_depth = 0
        self._in_title = False
        self._title_parts: list[str] = []
        self._text_parts: list[str] = []
        self._text_len = 0
        self._form: PageForm | None = None
        self._link_hosts: dict[str, int] = {}

    def _host_of(self, url: str) -> str:
        try:
            return (urlsplit(urljoin(self.base_url, url)).hostname or "").lower()
        except ValueError:
            return ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag in _SKIP_TAGS:
            if tag == "script":
                self.signals.script_count += 1
            self._skip_depth += 1 if tag != "head" else 0
        if tag == "title" and not self._skip_depth and not self._title_parts:
            self._in_title = True
        elif tag == "meta" and a.get("http-equiv", "").lower() == "refresh":
            self.signals.meta_refresh = a.get("content", "")[:200]
        elif tag == "iframe":
            self.signals.iframe_count += 1
        elif tag == "a" and a.get("href"):
            self.signals.link_count += 1
            host = self._host_of(a["href"])
            if host and host != self.page_host:
                self._link_hosts[host] = self._link_hosts.get(host, 0) + 1
        elif tag == "form":
            action = a.get("action", "")
            host = self._host_of(action) if action else self.page_host
            self._form = PageForm(
                action=action[:200],
                action_host=host,
                method=(a.get("method") or "get").lower(),
                has_password=False,
                sensitive_fields=[],
                external=bool(host) and host != self.page_host,
            )
            self.signals.forms.append(self._form)
        elif tag == "input":
            kind = a.get("type", "text").lower()
            name = a.get("name") or a.get("id") or a.get("placeholder") or ""
            if kind == "password":
                self.signals.has_password_field = True
            target = self._form
            if target is not None:
                if kind == "password":
                    target.has_password = True
                if (kind == "password" or _SENSITIVE_NAMES.search(name)) and len(
                    target.sensitive_fields
                ) < 10:
                    target.sensitive_fields.append((name or kind)[:40])

    def handle_endtag(self, tag: str) -> None:
        if tag in _SKIP_TAGS and tag != "head" and self._skip_depth:
            self._skip_depth -= 1
        if tag == "title":
            self._in_title = False
        elif tag == "form":
            self._form = None

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self._title_parts.append(data)
            return
        if self._skip_depth or self._text_len >= MAX_TEXT_CHARS:
            return
        chunk = " ".join(data.split())
        if chunk:
            self._text_parts.append(chunk)
            self._text_len += len(chunk) + 1

    def finish(self) -> PageSignals:
        s = self.signals
        s.title = " ".join(" ".join(self._title_parts).split())[:200]
        s.text = " ".join(self._text_parts)[:MAX_TEXT_CHARS]
        s.external_link_hosts = [
            h for h, _ in sorted(self._link_hosts.items(), key=lambda kv: -kv[1])
        ][:MAX_LINK_HOSTS]
        return s


def extract_page_signals(html: str, base_url: str) -> PageSignals:
    parser = _Parser(base_url)
    try:
        parser.feed(html)
        parser.close()
    except Exception:  # noqa: BLE001 - malformed HTML: keep whatever was parsed
        pass
    return parser.finish()
