"""Run in the #1014 checkout or point BOOK75_ROOT at it. All checks are read-only."""

import hashlib
import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch

if __package__:
    from . import contract
else:
    import contract

ROOT = Path(os.environ.get("BOOK75_ROOT", Path(__file__).resolve().parents[2])).resolve()


@unittest.skipUnless(os.environ.get("BOOK75_ROOT") or (ROOT / contract.MARKER).is_file(),
                     "set BOOK75_ROOT to the #1014 snapshot")
class ContractTest(unittest.TestCase):
    def test_exact_inventory(self):
        rows = contract.entries(ROOT)
        keys = sorted(contract.ACTIVE_IDS) + [f"d{i:02}" for i in range(1, 11)]
        self.assertEqual([r["key"] for r in rows], keys)
        self.assertEqual(len({r["printed"] for r in rows}), 75)
        registry = json.loads((ROOT / contract.REGISTRY).read_bytes())
        self.assertEqual(registry["rows"][-1]["kind"], "external")
        for row, source in zip(rows, registry["rows"]):
            self.assertEqual(set(row), {"key", "title", "pages", "printed", "current", "archive"})
            self.assertEqual(row["title"], source["title"])
            self.assertEqual(row["pages"], source["pages"])
            self.assertEqual(contract.ORIGIN + row["printed"], source["printed"])
            self.assertEqual(contract.ORIGIN + row["current"], source["recommended"])
            if row["key"].startswith("d"):
                self.assertIsNone(row["archive"])
                self.assertEqual(row["printed"], row["current"])
            else:
                self.assertEqual(contract.ORIGIN + row["archive"], source["expectedFrozen"])

    def test_shared_paths_and_distinct_destinations(self):
        routes = {r["key"]: r for r in contract.entries(ROOT)}
        self.assertEqual(routes["01"]["current"], routes["d04"]["printed"])
        self.assertEqual(routes["01"]["archive"], "/book/oge/2026-10-31/v2/")
        self.assertEqual(routes["56"]["current"], "/trainers/oge13-inequalities-series.html")
        self.assertEqual(routes["56"]["archive"],
                         "/book/oge/2026-10-31/v2/trainers/oge-task13-inequalities.html")
        path = "/trainers/rounding-stepwise.html"
        self.assertEqual([routes[k]["printed"] for k in ("d08", "d09", "d10")],
                         [path, path + "?place=1", path + "?place=2"])
        self.assertEqual(contract._local(contract.ORIGIN + "/x/?a=1&b=2#s"), "/x/?a=1&b=2#s")

    def test_original_git_blobs(self):
        # SHA-256 of json.dumps({repo_path: Git blob id}, sort_keys=True) for
        # b/oge26-2 at main 3d9c4724a6878467b9e5dba10ecdfa72ded25255.
        blobs = {}
        for key in contract.ALL_IDS:
            alias = f"b/oge26-2/{key}/index.html"
            path = f"{contract.ROLLBACK}/{key}.html.txt" if key in contract.ACTIVE_IDS else alias
            raw = (ROOT / path).read_bytes()
            blobs[alias] = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
        digest = hashlib.sha256(json.dumps(blobs, sort_keys=True).encode()).hexdigest()
        self.assertEqual(digest, "e48a23d74f977cd958386752540592ac0e865c2bd39dbd23db92837200c517dd")

    def reject(self, changes, error):
        real_read = contract._read

        def modified(root, path):
            return changes[path] if path in changes else real_read(root, path)

        with patch.object(contract, "_read", modified), self.assertRaisesRegex(ValueError, error):
            contract.entries(ROOT)

    def test_pinned_inputs(self):
        for path in (contract.REGISTRY, contract.MANIFEST, contract.MARKER):
            with self.subTest(path=path):
                self.reject({path: (ROOT / path).read_bytes() + b" "}, "Changed")

    def test_unused_alias_and_rollback(self):
        for path in ("b/oge26-2/54/index.html", f"{contract.ROLLBACK}/01.html.txt"):
            with self.subTest(path=path):
                self.reject({path: b""}, "Original redirect mismatch")

    def test_changed_preview_even_if_live_alias_matches(self):
        live = "b/oge26-2/01/index.html"
        preview = "books/oge-live/01/index.html"
        raw = (ROOT / live).read_bytes()
        self.reject({live: raw + b" "}, "Preview mismatch")
        drift = raw.replace(b"target.hash=location.hash;", b"")
        self.reject({live: drift, preview: drift}, "Reviewed preview bytes changed")
        wrong = raw.replace(b'href="/oge/"', b'href="/oge/other/"')
        self.reject({live: wrong, preview: wrong}, "Incorrect buttons")

    def test_direct_query_dropped(self):
        path = contract.NAVIGATOR
        changed = (ROOT / path).read_bytes().replace(b"stepwise.html?place=1", b"stepwise.html")
        self.reject({path: changed}, "Navigator mismatch for d09")


if __name__ == "__main__":
    unittest.main()
