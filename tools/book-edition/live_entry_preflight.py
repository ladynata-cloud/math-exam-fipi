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


def contract_bytes(entries, active):
    record = {"schema": 1, "status": "active" if active else "rolled-back",
              "edition": "18.11.2026", "anchor": ANCHOR,
              "ids": sorted(path.split("/")[2] for path in entries)}
    return (json.dumps(record, indent=2) + "\n").encode()


def active_contract(root, entries):
    # Missing, altered or ambiguous JSON must never select a less strict gate.
    actual = safe_read(root, ACTIVATION)
    if actual == contract_bytes(entries, True):
        return True
    require(actual == contract_bytes(entries, False), "Unexpected activation contract")
    return False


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
    require(os.name != "posix" or (p.stat().st_mode & 0o111) == 0, "Executable file: " + str(relative))
    return p.read_bytes()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def add_brief(r, preview):
    """Reconstruct both routes from the signed-off book inputs, independent of Node."""
    i, pages = r["id"], r["pages"]
    page = (r["qrPages"] or pages)[0]
    require(page in pages and 1 <= page <= 75 and pages == sorted(set(pages)), "Bad printed page")
    if i == "40":
        require(page == 31 and pages == [11, 13, 31], "Unexpected shared link")
    finder = i in ("01", "52")
    target = r["recommended"].removeprefix(ORIGIN)
    require(target.startswith("/") and not target.startswith("//") and re.fullmatch(r"[/a-z0-9._-]+", target), "Bad target " + i)
    short = {"05": "Масштаб на плане", "07": "Форматы бумаги", "14": "Порядок действий",
             "19": "Умножение и деление", "40": "Стр. 31 · Корни на прямой", "42": "Проценты и пропорции"}
    full = {"01": "Все 25 заданий ОГЭ", "05": "Пройти диагностику №1–5", "07": "Выбрать сюжет",
            "14": "Выбрать навык", "19": "Выбрать навык", "40": "Стр. 11 и 13 · Отрицательные числа",
            "42": "Выбрать навык", "52": "Открыть карту заданий"}
    for k in range(61, 65):
        full[str(k)] = f"Задание №{k-41} целиком"
        short[str(k)] = "Разминка · три задачи"
    title = "Найти страницу книги" if finder else short.get(i, "Три задачи по теме")
    css = 'main{padding:clamp(14px,4vw,36px)}h1{font-size:clamp(24px,5vw,36px);text-wrap:balance}.panel{padding:clamp(14px,4vw,26px)}.editions{display:grid;grid-template-columns:1fr 1fr;gap:6px;position:relative}.editions input{position:absolute;clip-path:inset(50%);width:1px;height:1px}.editions label{display:grid;align-content:center;min-height:46px;padding:6px 2px;border:1px solid #a5bba9;border-radius:9px;font-size:.91rem;text-align:center;font-weight:650;cursor:pointer}.editions input:checked+label{background:#e3f4e9;border-color:#216342;box-shadow:inset 0 0 0 1px #216342;color:#15452b}.editions input:focus-visible+label{outline:3px solid #875516;outline-offset:2px}.route{grid-column:1/-1}#litres:checked~.pdf,#pdf:checked~.litres{display:none}.route p{margin:6px 0 10px}.route .more{display:flex;gap:4px;align-items:center;flex-wrap:wrap;font-size:1rem;line-height:1.2}.more a{padding:12px 8px;color:#155737;font-weight:650}.route .next .primary{background:#e3f4e9;color:#155437;margin-top:10px}.panel>p.small{margin:18px 0 8px}.archive{font-weight:600}.route .primary{font-size:1rem;text-wrap:balance;padding-inline:10px}'
    start, end = '<p class="small">Страницы книги: '.encode(), b'<a id="archive"'
    require(preview.count(start) == preview.count(end) == preview.count(b"</style>") == 1, "Ambiguous route " + i)
    entry = '<div class="editions" role="group" aria-label="Издание книги">'
    entry += '<input type="radio" name="edition" id="litres" checked><label for="litres">Литрес · 75 стр.</label>'
    entry += '<input type="radio" name="edition" id="pdf"><label for="pdf">PDF · 79 стр.</label>'
    for size, radio, suffix in [(75, "litres", ""), (79, "pdf", "79")]:
        numbers = {"01": [4], "52": [5, 79]}.get(i, pages) if size == 79 else pages
        section = "Страница " if len(numbers) == 1 else "Страницы "
        entry += f'<div class="route {radio}"><p class="small">{section}' + ", ".join(map(str, numbers)) + '</p>'
        lookup = f"/books/oge-practice/?edition={size}"
        url = lookup if finder else lookup + f"&amp;t={i}&amp;p={page}"
        brief = f'<a id="brief{suffix}" class="primary" href="{url}">{title} →</a>'
        more = ""
        if not finder and len(numbers) > 1:
            more += '<div class="more">Ещё в книге'
            for n in numbers:
                if n != page:
                    more += f'<a href="{lookup}&amp;t={i}&amp;p={n}">с. {n}</a>'
            more += "</div>"
        lesson = target + ("?edition=79" if size == 79 else "")
        label = full.get(i, "Открыть тренажёр")
        full_link = f'<a id="practice{suffix}" class="primary" href="{lesson}">{label} →</a>'
        if i in ("05", "07", "14", "19", "42"):
            entry += full_link + '<div class="next">' + brief + '</div>' + more
        else:
            entry += brief + more + '<div class="next">' + full_link + '</div>'
        entry += '</div>'
    entry += '</div><p class="small">Уже решал в прежней версии? Твои результаты остались там.</p>'
    return (preview[:preview.index(start)].replace(b"</style>", css.encode() + b"</style>") +
            entry.encode() + preview[preview.index(end):])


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
    # Require the same file modes on the candidate's errata receipts as on
    # the base. division_errata.checked verifies their exact contents.
    for version in division_errata.PAIRS:
        safe_read(root, f"{division_errata.STORE}/{version}/{division_errata.NAME}.txt")
    return entries


def git_blobs(root, revision, *paths):
    result = {}
    for line in git(root, "ls-tree", "-r", revision, "--", *paths).decode().splitlines():
        meta, path = line.split("\t",1)
        mode, kind, blob = meta.split()
        require(mode == "100644" and kind == "blob", "Unexpected Git mode: " + path)
        result[path] = blob
    return result


def historical_files(root):
    result = git_blobs(root, ANCHOR, "book/", "b/")
    require(len(result) > 65, "Missing historical protected inventory")
    return result


def blob_id(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def verify_base(root, base, entries, historical):
    require(re.fullmatch(r"[0-9a-f]{40}", base), "Expected full PR base SHA")
    for ancestor in (ANCHOR, division_errata.FIX):
        git(root, "merge-base", "--is-ancestor", ancestor, base)
    # inventory() already pinned these exact candidate inputs to ANCHOR.
    inputs = [REGISTRY] + [f"{PREVIEWS}/{name.split('/')[2]}/index.html" for name in entries]
    actual = git_blobs(root, base, "book/", "b/", ACTIVATION, BACKUPS, division_errata.STORE, *inputs)
    # A PR can turn active back into rolled-back, or do the reverse. Verify
    # these two trees independently. Never infer a state from one differing URL.
    marker = actual.pop(ACTIVATION, None)
    active = marker == blob_id(contract_bytes(entries, True))
    if marker is None:
        require(not git(root, "log", "-1", "--format=%H", base, "--", ACTIVATION),
                "Activation contract removed from base")
    elif not active:
        require(marker == blob_id(contract_bytes(entries, False)), "Unexpected base contract")
    expected = historical.copy()
    for name in inputs:
        expected[name] = blob_id(safe_read(root, name))
    for name, (old, new) in entries.items():
        expected[name] = blob_id(new if active else old)
        expected[f"{BACKUPS}/{name.split('/')[2]}.html.txt"] = blob_id(old)
    for name, (old, new) in division_errata.checked(root, check_git=True).items():
        expected[name] = blob_id(new)
        expected[f"{division_errata.STORE}/{name.split('/')[3]}/{division_errata.NAME}.txt"] = blob_id(old)
    # A pre-migration base must have precisely the five old entry blobs from
    # f6c03dcd. Never accept a mixture or apply this rule to the candidate.
    if active and blob_id(git(root, "show", base + ":tools/book-edition/live_entry_preflight.py")) == "009ce0a31dfa0925785d0e528211aa1b9059b468":
        expected.update({
            "b/oge26-2/05/index.html": "4862de534bb91030b0ade5b458c9bc8a97d2d65d",
            "b/oge26-2/07/index.html": "c382418e00809e0743d421cb96905780f6a9fb50",
            "b/oge26-2/14/index.html": "3a21c4172dc527b6896161e0ed280cd8f855bf2c",
            "b/oge26-2/19/index.html": "beafdcc2c009f1361004eb45a9bbecedc8d51b06",
            "b/oge26-2/42/index.html": "eca32dd751ea429e21b4af90a151be1abf2ece11",
        })
    require(set(actual) == set(expected), "Base protected file or backup set changed")
    for name, blob in expected.items():
        require(actual[name] == blob, "Unexpected prior bytes: " + name)
    return active


def verify_tree(root, tree, entries, historical, activated, *, public=False):
    if public:
        require(active_contract(tree, entries) == activated, "Activation mode does not match the contract")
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
            require(blob_id(data) == blob, "Unapproved protected bytes: " + path)


def rejected(action, label):
    try:
        action()
    except ValueError:
        return
    raise AssertionError("Negative control did not fail: " + label)


def rollback_patch(entries):
    # Generate a standard patch from the approved bytes, never from a broad
    # revert of the release commit. No index, workflow or branch is edited.
    with tempfile.TemporaryDirectory(prefix="oge-book-rollback-") as temp:
        changes = {**entries, ACTIVATION: (contract_bytes(entries, False), contract_bytes(entries, True))}
        for name, (old, new) in changes.items():
            for side, data in (("a", new), ("b", old)):
                path = Path(temp) / side / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
        result = subprocess.run(["git", "diff", "--no-index", "--binary", "--no-prefix", "--full-index",
                                 "--no-ext-diff", "--no-textconv", "--no-color", "--", "a", "b"],
                                cwd=temp, stdout=subprocess.PIPE)
        require(result.returncode == 1, "Cannot prepare rollback patch")
        return result.stdout


def rehearse_rollback(root, tree, entries, historical):
    # Exercise the real served versions including both decimal corrections,
    # before the separate reconstruction for the historical verifier below.
    marker = tree / ACTIVATION
    marker.parent.mkdir(parents=True, exist_ok=True)
    marker.write_bytes(contract_bytes(entries, True))
    verify_tree(root, tree, entries, historical, True, public=True)
    patch = rollback_patch(entries)
    # Even in a Git hook or with a repository-local TMPDIR, the rehearsal
    # must not discover or modify the invoking checkout.
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env["GIT_CEILING_DIRECTORIES"] = str(tree.parent)
    subprocess.run(["git", "apply", "--whitespace=error", "-"], input=patch, cwd=tree, env=env, check=True)
    verify_tree(root, tree, entries, historical, False, public=True)

    def check_rollback():
        verify_tree(root, tree, entries, historical, False, public=True)

    name = next(iter(entries))
    target = tree / name
    target.write_bytes(entries[name][1])
    rejected(check_rollback, "partial rollback")
    target.write_bytes(entries[name][0])
    marker.unlink()
    rejected(check_rollback, "missing marker")
    marker.write_bytes(contract_bytes(entries, True))
    rejected(check_rollback, "active marker with redirects")
    marker.write_bytes(contract_bytes(entries, False).replace(b'"01"', b'"02"'))
    rejected(check_rollback, "modified rollback scope")
    marker.write_bytes(contract_bytes(entries, False))
    subprocess.run(["git", "apply", "--reverse", "--whitespace=error", "-"], input=patch, cwd=tree, env=env, check=True)
    verify_tree(root, tree, entries, historical, True, public=True)
    return patch


def main(root=ROOT, *, activated=None, base=None, output=None):
    entries = inventory(root)
    historical = historical_files(root)
    require(git(root, "rev-parse", "--show-object-format").decode().strip() == "sha1",
            "Unexpected Git object format")
    if activated is None:
        activated = active_contract(root, entries)
    verify_tree(root, root, entries, historical, activated, public=True)
    prior_active = None
    if base is not None:
        prior_active = verify_base(root, base, entries, historical)
    if output is not None:
        require(activated and prior_active and base == git(root, "rev-parse", "HEAD").decode().strip(),
                "Export requires --base equal to the active checkout's HEAD")
        require(not any(output.resolve().is_relative_to(root / p) for p in ("book", "b", "docs/book-archive")),
                "Do not export into a protected directory")
    with tempfile.TemporaryDirectory(prefix="oge-book-live-preflight-") as temp:
        scratch = Path(temp)
        for folder in ("book", "b"):
            shutil.copytree(root / folder, scratch / folder, symlinks=True)
        for p, (_, new) in entries.items():
            (scratch / p).write_bytes(new)
        patch = rehearse_rollback(root, scratch, entries, historical)
        division_errata.restore_copy(root, scratch)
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
        if base is not None:
            base_verifier = scratch / "base-verifier.py"
            base_verifier.write_bytes(git(root,"show",base + ":tools/book-edition/verify.py"))
            # The entire real base was pinned above, including the two
            # approved live corrections. Recheck reconstructed originals.
            subprocess.run(["python3", str(base_verifier), "--root", str(scratch), "--base", ANCHOR],
                           env=env, check=True)
        subprocess.run(["python3", str(root / "tools/book-edition/verify.py"),
                        "--root", str(scratch), "--base", ANCHOR], env=env, check=True)
    if output is not None:
        subprocess.run(["git", "apply", "--check", "--whitespace=error", "-"], input=patch, cwd=root, check=True)
        with output.open("xb") as stream:
            stream.write(patch)
    print(json.dumps({"status":"PASS","scope":"migration rehearsal only",
                      "candidateAliases":65,"exactRollbackBlobs":65,"directEntriesUnchanged":10,
                      "historicalProtectedFiles":len(historical),"negativeControls":10,
                      "baseAliasesActivated":prior_active,"rollbackRoundTrip":True,
                      "candidateAliasesActivated":activated,"productionActivationVerified":False}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--activated", dest="activated", action="store_const", const=True)
    modes.add_argument("--rolled-back", dest="activated", action="store_const", const=False)
    modes.add_argument("--contract", dest="activated", action="store_const", const=None,
                       help="Require the exact marker and all 65 matching entries (default)")
    parser.add_argument("--base")
    parser.add_argument("--rollback-patch", type=Path, help="Export a checked patch to a new file, without applying it")
    args = parser.parse_args()
    main(activated=args.activated, base=args.base, output=args.rollback_patch)
