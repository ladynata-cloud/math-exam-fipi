#!/usr/bin/env python3
"""Rehearse the exact 65-address migration without changing production aliases.

The historical verifier remains unmodified. Its input is the candidate's
protected tree with the approved 65 redirects and two division originals restored.
An independent gate checks the actual/candidate tree before reconstruction.
The historical anchor is the released full-route preview, not a mutable branch.
"""
import argparse
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

import division_errata

ROOT = Path(__file__).resolve().parents[2]
ANCHOR = "d4266fceadedcf8d41c964f7bcaf3be053ff73b6"
REGISTRY = "docs/reports/oge-published-20261118-links.json"
MANIFEST = "book/oge/2026-10-31/v2/manifest.json"
BACKUPS = "docs/book-archive/oge26-2-original"
PREVIEWS = "books/oge-live"
ORIGIN = "https://mathexam.space"
ACTIVATION = "docs/book-archive/oge26-2-live-contract.json"


def active_contract(root, entries):
    p = root / ACTIVATION
    if not p.exists():
        return False
    expected = {"schema":1,"status":"active","edition":"18.11.2026","anchor":ANCHOR,
                "ids":sorted(path.split("/")[2] for path in entries)}
    require(json.loads(safe_read(root, ACTIVATION)) == expected, "Unexpected activation contract")
    return True


@contextmanager
def historical_tree(root):
    entries = inventory(root)
    historical = historical_files(root)
    active = active_contract(root, entries)
    verify_tree(root, root, entries, historical, active, public=True)
    with tempfile.TemporaryDirectory(prefix="oge-book-historical-") as temp:
        scratch = Path(temp)
        for folder in ("book", "b"):
            shutil.copytree(root / folder, scratch / folder, symlinks=True)
        division_errata.restore_copy(root, scratch)
        for p, (original, _) in entries.items():
            (scratch / p).write_bytes(original)
        verify_tree(root, scratch, entries, historical, False)
        yield scratch


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args])


def anchored(root, path):
    return git(root, "show", ANCHOR + ":" + path)


def safe_read(root, relative):
    p = root / relative
    require(p.is_file() and not p.is_symlink(), "Missing or linked file: " + str(relative))
    require(all(not q.is_symlink() for q in p.parents if q != root and root in q.parents),
            "Linked parent: " + str(relative))
    return p.read_bytes()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def add_brief(r, preview):
    """Only replace the generic invitation and the ambiguous #40 label."""
    i = r["id"]
    page = (r["qrPages"] or r["pages"])[0]
    require(page in r["pages"] and 1 <= page <= 75, "Bad printed page")
    overview = i in ("01", "52")
    href = "/books/oge-practice/?edition=75"
    if not overview:
        href += f"&amp;t={i}&amp;p={page}"
    text = ("Найти страницу книги →" if overview else
            "Стр. 31 · Корни на прямой →" if i == "40" else "Три задачи по теме →")
    prompt = "<p>Открой актуальный материал по этой теме. Занимайся бесплатно, в своём темпе.</p>".encode()
    button = f'<p><a id="brief" class="primary" href="{href}">{text}</a></p>'.encode()
    require(preview.count(prompt) == 1, "Ambiguous practice link slot: " + i)
    updated = preview.replace(prompt, button)
    if i == "40":
        require(page == 31 and r["pages"] == [11, 13, 31], "Unexpected shared link")
        old = "Начать заниматься →".encode()
        require(updated.count(old) == 1, "Missing number-line exercise")
        updated = updated.replace(old, "Стр. 11 и 13 · Отрицательные числа →".encode())
    return updated


def inventory(root):
    # Pin both inputs to the released registry, and bind the 65 paths to their
    # original Git blobs, not merely a proposed manifest or a new checksum.
    for p in (REGISTRY, MANIFEST):
        require(safe_read(root, p) == anchored(root, p), "Historical input changed: " + p)
    registry = json.loads(anchored(root, REGISTRY))
    manifest = json.loads(anchored(root, MANIFEST))
    require(registry["stats"] == {"pages":75,"uniqueLinks":76,"internal":75,"aliases":65,"qr":34,"annotations":89},
            "Unexpected published-book counts")
    require(len(registry["rows"]) == len({r["printed"] for r in registry["rows"]}) == 76, "Duplicate entry")
    records = {r["path"]:r for r in manifest["files"]}
    allowed = {f"{i:02}" for i in range(1,72)} - {"54","58","65","66","68","70"}
    rows = [r for r in registry["rows"] if r["kind"] == "fixed-alias"]
    require(len(rows) == 65 and {r["id"] for r in rows} == allowed, "Short-entry scope changed")
    require(sum(r["kind"] == "direct" for r in registry["rows"]) == 10, "Direct-entry scope changed")
    entries = {}
    for r in rows:
        i = r["id"]
        alias = "b/oge26-2/" + i + "/index.html"
        backup = BACKUPS + "/" + i + ".html.txt"
        preview = PREVIEWS + "/" + i + "/index.html"
        original = anchored(root, alias)
        restored = safe_read(root, backup)
        updated = safe_read(root, preview)
        require(restored == original, "Rollback blob mismatch: " + alias)
        require(len(original) == records[alias]["bytes"] and digest(original) == records[alias]["sha256"],
                "Original fails historical manifest: " + alias)
        require(updated == anchored(root, preview), "Reviewed live entry changed: " + alias)
        updated = add_brief(r, updated)
        require(updated != original, "Missing modern entry: " + alias)
        require(r["printed"] == ORIGIN + "/b/oge26-2/" + i + "/", "Printed URL changed")
        require(('id="practice" class="primary" href="' + r["recommended"].removeprefix(ORIGIN) + '"').encode() in updated,
                "Modern topic differs: " + alias)
        require(('id="archive" class="archive" href="' + r["expectedFrozen"].removeprefix(ORIGIN) + '"').encode() in updated,
                "Historical target differs: " + alias)
        require(b"target.search=location.search;target.hash=location.hash;" in updated, "Parameter contract changed")
        entries[alias] = (original, updated)
    present = {p.relative_to(root).as_posix() for p in (root / BACKUPS).rglob("*") if p.is_file() or p.is_symlink()}
    require(present == {BACKUPS + "/" + i + ".html.txt" for i in allowed}, "Unexpected rollback files")
    return entries


def historical_files(root):
    result = {}
    for line in git(root, "ls-tree", "-r", ANCHOR, "--", "book/", "b/").decode().splitlines():
        meta, path = line.split("\t",1)
        mode, kind, blob = meta.split()
        require(mode == "100644" and kind == "blob", "Unexpected historical mode: " + path)
        result[path] = blob
    require(len(result) > 65, "Missing historical protected inventory")
    return result


def verify_tree(root, tree, entries, historical, activated, *, public=False):
    corrections = division_errata.checked(root, check_git=True) if public else {}
    actual = {p.relative_to(tree).as_posix() for folder in ("book","b")
              for p in (tree / folder).rglob("*") if p.is_file() or p.is_symlink()}
    require(actual == set(historical), "Protected file set changed")
    for path, blob in historical.items():
        data = safe_read(tree, path)
        if path in corrections:
            original, served = corrections[path]
            require(data == served, "Unexpected correction: " + path)
            data = original
        if path in entries:
            expected = entries[path][1 if activated else 0]
            require(data == expected, "Unexpected live/legacy alias bytes: " + path)
        else:
            # Compute a Git blob identity directly, avoiding one process per
            # file. Repositories here use the SHA-1 object format.
            git_blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
            require(git_blob == blob, "Unapproved protected bytes: " + path)


def rejected(action, label):
    try:
        action()
    except ValueError:
        return
    raise AssertionError("Negative control did not fail: " + label)


def main(root=ROOT, *, activated=False, base=None):
    entries = inventory(root)
    historical = historical_files(root)
    require(git(root, "rev-parse", "--show-object-format").decode().strip() == "sha1",
            "Unexpected Git object format")
    require(active_contract(root, entries) == activated, "Explicit activation mode does not match the contract")
    verify_tree(root, root, entries, historical, activated, public=True)
    if base:
        require(re.fullmatch(r"[0-9a-f]{40}", base), "Expected full PR base SHA")
        require(git(root, "merge-base", "--is-ancestor", ANCHOR, base) == b"", "Invalid historical ancestry")
        base_tree = {}
        for line in git(root,"ls-tree","-r",base,"--","book/","b/").decode().splitlines():
            meta, name = line.split("\t",1)
            mode, kind, blob = meta.split()
            require(mode == "100644" and kind == "blob", "Unexpected base mode: " + name)
            base_tree[name] = blob
        require(set(base_tree) == set(historical), "Base protected file set changed")
        corrections = division_errata.checked(root, check_git=True)
        prior_active = any(base_tree[name] != historical[name] for name in entries)
        for name, blob in base_tree.items():
            if name in corrections:
                require(git(root, "show", base + ":" + name) == corrections[name][1],
                        "Unexpected prior division bytes: " + name)
            elif name in entries:
                original, modern = entries[name]
                data = modern if prior_active else original
                expected = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
                require(blob == expected, "Mixed or unexpected prior alias version: " + name)
            else:
                require(blob == historical[name], "Base differs outside reviewed aliases: " + name)
    with tempfile.TemporaryDirectory(prefix="oge-book-live-preflight-") as temp:
        scratch = Path(temp)
        for folder in ("book", "b"):
            shutil.copytree(root / folder, scratch / folder, symlinks=True)
        division_errata.restore_copy(root, scratch)
        for p, (_, new) in entries.items():
            (scratch / p).write_bytes(new)
        verify_tree(root, scratch, entries, historical, True)
        # Prove the live check fails for a wrong exam/archived byte/non-book
        # alias and for an incomplete or extra migration.
        p = next(iter(entries))
        target = scratch / p
        current = target.read_bytes()
        for tampered in (current.replace(b"/oge/", b"/ege-profil/"), entries[p][0], current + b"<!-- unreviewed -->"):
            require(tampered != current, "Negative control did not change bytes")
            target.write_bytes(tampered)
            rejected(lambda: verify_tree(root,scratch,entries,historical,True), "wrong or partial activation")
        target.write_bytes(current)
        for path in ("b/oge26-2/54/index.html", "book/oge/2026-10-31/v2/index.html"):
            target = scratch / path
            before = target.read_bytes()
            target.write_bytes(before + b"<!-- changed -->")
            rejected(lambda: verify_tree(root,scratch,entries,historical,True), path)
            target.write_bytes(before)
        extra = scratch / "b/oge26-2/unknown.html"
        extra.write_text("unexpected")
        rejected(lambda: verify_tree(root,scratch,entries,historical,True), "extra protected file")
        extra.unlink()
        verify_tree(root, scratch, entries, historical, True)
        # Only exact historical originals are reconstructed. The original
        # verifier is executed from its immutable historical Git blob and
        # retains every original append-only check, manifest and file hash.
        for p, (original, _) in entries.items():
            (scratch / p).write_bytes(original)
        verify_tree(root, scratch, entries, historical, False)
        verifier = scratch / "historical-verifier.py"
        verifier.write_bytes(anchored(root, "tools/book-edition/verify.py"))
        env = os.environ.copy()
        env["GIT_DIR"] = git(root, "rev-parse", "--absolute-git-dir").decode().strip()
        env["GIT_WORK_TREE"] = str(scratch)
        subprocess.run(["python3", str(verifier), "--root", str(scratch), "--base", ANCHOR],
                       env=env, check=True)
        if base:
            base_verifier = scratch / "base-verifier.py"
            base_verifier.write_bytes(git(root,"show",base + ":tools/book-edition/verify.py"))
            # The entire real base was pinned above, including the two
            # approved live corrections. Recheck reconstructed originals.
            subprocess.run(["python3", str(base_verifier), "--root", str(scratch), "--base", ANCHOR],
                           env=env, check=True)
        subprocess.run(["python3", str(root / "tools/book-edition/verify.py"),
                        "--root", str(scratch), "--base", ANCHOR], env=env, check=True)
    print(json.dumps({"status":"PASS","scope":"migration rehearsal only",
                      "candidateAliases":65,"exactRollbackBlobs":65,"directEntriesUnchanged":10,
                      "historicalProtectedFiles":len(historical),"negativeControls":6,
                      "candidateAliasesActivated":activated,"productionActivationVerified":False}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--activated", action="store_true")
    parser.add_argument("--base")
    args = parser.parse_args()
    main(activated=args.activated, base=args.base)
