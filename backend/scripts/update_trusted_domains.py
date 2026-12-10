"""Rebuild app/resources/trusted_domains.txt from the latest Tranco top-sites list.

Usage (from backend/):  python scripts/update_trusted_domains.py [--top 50000]
"""

import argparse
import io
import sys
import urllib.request
import zipfile
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.services.trusted_domains import (  # noqa: E402
    TRUSTED_DOMAINS_PATH,
    USER_CONTENT_HOSTS,
    _matches,
)

LIST_ID_URL = "https://tranco-list.eu/top-1m-id"
LIST_ZIP_URL = "https://tranco-list.eu/top-1m.csv.zip"
# Domains under which anyone can register names (co.com, org.ru, github.io, ...).
PUBLIC_SUFFIX_URL = "https://publicsuffix.org/list/public_suffix_list.dat"


def _fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "phishguard-list-updater"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--top", type=int, default=50_000)
    args = parser.parse_args()

    list_id = _fetch(LIST_ID_URL).decode().strip()
    archive = zipfile.ZipFile(io.BytesIO(_fetch(LIST_ZIP_URL)))
    rows = archive.read(archive.namelist()[0]).decode().splitlines()

    public_suffixes = frozenset(
        line.strip().lstrip("*.!").lower()
        for line in _fetch(PUBLIC_SUFFIX_URL).decode("utf-8").splitlines()
        if line.strip() and not line.startswith("//")
    )

    entries: list[str] = []
    for row in rows[: args.top]:
        rank, _, domain = row.strip().partition(",")
        domain = domain.strip().lower()
        if (
            domain
            and domain not in public_suffixes
            and not _matches(domain, USER_CONTENT_HOSTS)
        ):
            entries.append(f"{int(rank)},{domain}")

    header = (
        f"# Tranco top {args.top} sites, list {list_id} (https://tranco-list.eu/list/{list_id}),\n"
        f"# downloaded {date.today().isoformat()}; public suffixes and user-content hosts removed.\n"
        "# Format: rank,domain (most popular first). Regenerate with scripts/update_trusted_domains.py\n"
    )
    TRUSTED_DOMAINS_PATH.parent.mkdir(parents=True, exist_ok=True)
    TRUSTED_DOMAINS_PATH.write_text(header + "\n".join(entries) + "\n", encoding="utf-8")
    print(f"Wrote {len(entries)} domains to {TRUSTED_DOMAINS_PATH}")


if __name__ == "__main__":
    main()
