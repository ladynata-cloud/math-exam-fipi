"""Offline route inventory for PR #1014 at a39d026a464919dddc87fa199415171bcf670b82.

The published registry and v2 manifest are identical at main
3d9c4724a6878467b9e5dba10ecdfa72ded25255 and at the preview anchor.
Only the candidate checkout is read. No Git history or network is needed.
"""

import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path

ORIGIN = "https://mathexam.space"
ANCHOR = "d4266fceadedcf8d41c964f7bcaf3be053ff73b6"
REGISTRY = "docs/reports/oge-published-20261118-links.json"
MANIFEST = "book/oge/2026-10-31/v2/manifest.json"
MARKER = "docs/book-archive/oge26-2-live-contract.json"
NAVIGATOR = "books/oge-links.html"
ROLLBACK = "docs/book-archive/oge26-2-original"
ALIASES = "b/oge26-2"
PREVIEWS = "books/oge-live"
ALL_IDS = {f"{n:02}" for n in range(1, 72)}
ACTIVE_IDS = ALL_IDS - {"54", "58", "65", "66", "68", "70"}

SHA256 = {
    REGISTRY: "5780960a9cd0f5fb8321cd29f9f075f0fa7dcebe36735ef04ce525c990330f9f",
    MANIFEST: "cb6ddf53121a767d531339769992a6743d10ccf435240e3d0e38e8ab5acb8b63",
    MARKER: "d160be7f3e69de3688e4be9187addd0a4ccaecaf6ea54c0fc1002d3f55934902",
}
# At ANCHOR, sorted lines of "NN <lowercase SHA-256 of preview bytes>\n".
PREVIEW_SHA256 = "f1cb03cd75e69951f1180150be9a2dd343bb2781d805168cb1a30395a173aae1"


def _require(condition, reason):
    if not condition:
        raise ValueError(reason)


def _read(root, relative):
    path = root
    for part in Path(relative).parts:
        path = path / part
        _require(not path.is_symlink(), f"Symlink in {relative}")
    _require(path.is_file(), f"Missing file {relative}")
    return path.read_bytes()


def _pinned_json(root, relative):
    data = _read(root, relative)
    _require(hashlib.sha256(data).hexdigest() == SHA256[relative], f"Changed {relative}")
    return json.loads(data)


def _local(url):
    # Strip only the exact origin, retaining even the original query order and fragment.
    _require(url.startswith(ORIGIN + "/") and not url.startswith(ORIGIN + "//"),
             f"Unexpected origin in {url}")
    return url[len(ORIGIN):]


class _Links(HTMLParser):
    """Extract landing-page buttons and navigator links grouped by article heading."""

    def __init__(self, data):
        super().__init__()
        self.articles = {}
        self.links = []
        self.heading = None
        self.in_heading = False
        self.feed(data.decode("utf-8"))
        self.close()
        _require(self.heading is None, "Unclosed article")

    def handle_starttag(self, tag, attrs):
        if tag == "article":
            _require(self.heading is None, "Nested article")
            self.heading = ""
            self.links = []
        elif tag == "h3" and self.heading is not None:
            self.in_heading = True
        elif tag == "a":
            attrs = dict(attrs)
            self.links.append((attrs.get("id"), attrs.get("href")))

    def handle_data(self, data):
        if self.in_heading:
            self.heading += data

    def handle_endtag(self, tag):
        if tag == "h3":
            self.in_heading = False
        elif tag == "article":
            _require(self.heading and self.heading not in self.articles, "Missing or duplicate title")
            self.articles[self.heading] = [href for _, href in self.links]
            self.heading = None
            self.links = []


def _check_aliases(root, routes, manifest):
    historical = {x["path"]: x for x in manifest["files"]}
    frozen = {x["id"]: x for x in manifest["entries"]}
    _require(set(frozen) == ALL_IDS, "Unexpected v2 manifest entries")
    for directory, names in (
        (ALIASES, {f"{key}/index.html" for key in ALL_IDS}),
        (ROLLBACK, {f"{key}.html.txt" for key in ACTIVE_IDS}),
    ):
        folder = root / directory
        actual = {p.relative_to(folder).as_posix() for p in folder.rglob("*")
                  if p.is_symlink() or p.is_file()}
        _require(actual == names, f"Unexpected file set in {directory}")

    digest = hashlib.sha256()
    for key in sorted(ALL_IDS):
        alias = f"{ALIASES}/{key}/index.html"
        live = _read(root, alias)
        # The six unused aliases must still contain the original redirect bytes.
        original = _read(root, f"{ROLLBACK}/{key}.html.txt") if key in routes else live
        record = historical[alias]
        _require(len(original) == record["bytes"] and
                 hashlib.sha256(original).hexdigest() == record["sha256"],
                 f"Original redirect mismatch for {alias}")
        if key not in routes:
            continue

        route = routes[key]
        archived = route["archive"]
        entry = frozen[key]
        _require(route["printed"] == f"/{ALIASES}/{key}/" == _local(entry["bookUrl"]),
                 f"Printed URL mismatch for {key}")
        _require(archived == _local(entry["frozenUrl"]) and
                 archived.startswith("/" + manifest["prefix"]), f"Archive mismatch for {key}")
        archive_file = archived[1:] + ("index.html" if archived.endswith("/") else "")
        _require(archive_file in historical, f"Missing archive record for {key}")
        preview = _read(root, f"{PREVIEWS}/{key}/index.html")
        _require(live == preview and live != original, f"Preview mismatch for {alias}")
        digest.update(f"{key} {hashlib.sha256(preview).hexdigest()}\n".encode("ascii"))
        expected = [("practice", route["current"]), ("archive", archived)]
        _require(_Links(live).links == expected, f"Incorrect buttons for {alias}")
    _require(digest.hexdigest() == PREVIEW_SHA256, "Reviewed preview bytes changed")


def entries(root):
    """Validate #1014 and return its 75 internal routes in registry order.

    The v2 manifest binds the historical destinations and original redirect bytes.
    Loading the destinations and testing interactive behavior are separate checks.
    """
    root = Path(root).resolve()
    registry = _pinned_json(root, REGISTRY)
    manifest = _pinned_json(root, MANIFEST)
    marker = _pinned_json(root, MARKER)
    _require(marker == {"schema": 1, "status": "active", "edition": registry["edition"],
                        "anchor": ANCHOR, "ids": sorted(ACTIVE_IDS)}, "Activation mismatch")
    cards = _Links(_read(root, NAVIGATOR)).articles
    rows = registry["rows"]
    _require(len(rows) == len(cards) == len({row["printed"] for row in rows}) == 76,
             "Expected 76 distinct published URLs and cards")

    result = []
    aliases = {}
    direct = 0
    for row in rows:
        title = row["title"]
        if row["kind"] == "external":
            _require(cards.get(title) == [row["printed"]], f"Incorrect external card for {title}")
            continue
        printed = _local(row["printed"])
        current = _local(row["recommended"])
        if row["kind"] == "direct":
            direct += 1
            key = f"d{direct:02}"
            archive = None
            _require(current == printed, f"Changed direct URL for {key}")
            links = [printed]
        else:
            _require(row["kind"] == "fixed-alias", f"Unexpected route type for {title}")
            key = row["id"]
            archive = _local(row["expectedFrozen"])
            links = [current, printed, archive]
        _require(cards.get(title) == links, f"Navigator mismatch for {key} ({title})")
        item = dict(key=key, title=title, pages=row["pages"], printed=printed,
                    current=current, archive=archive)
        if archive is not None:
            aliases[key] = item
        result.append(item)
    _require(set(aliases) == ACTIVE_IDS and direct == 10 and len(result) == 75,
             "Unexpected internal route set")
    _check_aliases(root, aliases, manifest)
    return result
