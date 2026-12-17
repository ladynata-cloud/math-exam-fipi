"""Two exact decimal-division corrections approved on 2026-12-14.

The immutable verifier, historical manifests, and published exercises are never
rewritten. Only a temporary copy gets its original two HTML files back.
"""
import argparse
from contextlib import contextmanager
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
ANCHOR = 'd4266fceadedcf8d41c964f7bcaf3be053ff73b6'
FIX = '3d9c4724a6878467b9e5dba10ecdfa72ded25255'
STORE = 'docs/book-archive/oge26-2-originals'
NAME = 'division-append-zeros.html'
PAIRS = {
    'v1': ('c08d46cf42c9960942969632a71a558df43f406abfa00eaed37fcb1886220bf2',
           '53a1fce83a2684b8d9d9016944b36cb63085004b74134517a3b3312d327a363d'),
    'v2': ('ff44f57fe367496f3e6f44b56f9b3df7badf66c25d7832ea106a0a5ca5eda321',
           '28b39043e88c42c79b415c7ca8de27004894750c9bd7cb6fee8cd1426fcb702a'),
}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def read(root, name):
    f = root / name
    require(f.is_file() and not f.is_symlink() and
            not any(p.is_symlink() for p in f.parents if root in p.parents),
            'Missing or linked file: ' + name)
    return f.read_bytes()


def git(root, *args):
    return subprocess.check_output(['git', *args], cwd=root)


def checked(root, *, check_git=False):
    """Return name -> (original, corrected). No other variants are permitted."""
    pairs = {}
    backups = {f'{STORE}/{v}/{NAME}.txt' for v in PAIRS}
    actual = {p.relative_to(root).as_posix() for p in (root / STORE).rglob('*')
              if p.is_file() or p.is_symlink()}
    require(actual == backups, 'Unexpected set of historical division copies')
    for version, (old_hash, live_hash) in PAIRS.items():
        prefix = f'book/oge/2026-10-31/{version}/'
        name = prefix + 'trainers/oge-basics/multiplication-division/' + NAME
        original = read(root, f'{STORE}/{version}/{NAME}.txt')
        served = read(root, name)
        require(len(original) == 47801 and hashlib.sha256(original).hexdigest() == old_hash,
                'Original division copy changed: ' + version)
        require(len(served) == 47930 and hashlib.sha256(served).hexdigest() == live_hash,
                'Approved correction changed: ' + version)
        manifest = json.loads(read(root, prefix + 'manifest.json'))
        rows = [r for r in manifest['files'] if r['path'] == name]
        require(rows == [dict(path=name, bytes=len(original), sha256=old_hash)],
                'Historical receipt changed: ' + version)
        if check_git:
            require(original == git(root, 'show', ANCHOR + ':' + name), 'Original differs from Git')
            require(served == git(root, 'show', FIX + ':' + name), 'Correction differs from Git')
        pairs[name] = (original, served)
    return pairs


def restore_copy(source, scratch):
    pairs = checked(source)
    for path, (original, served) in pairs.items():
        require(read(scratch, path) == served and not (source / path).samefile(scratch / path),
                'Refuse to restore outside an isolated, verified copy')
    for path, (original, _) in pairs.items():
        (scratch / path).write_bytes(original)


@contextmanager
def historical(root):
    with tempfile.TemporaryDirectory(prefix='oge-originals-') as temp:
        scratch = Path(temp)
        for folder in ('book', 'b'):
            shutil.copytree(root / folder, scratch / folder, symlinks=True)
        restore_copy(root, scratch)
        yield scratch


def deployed_rows(root, files):
    for name, (_, served) in checked(root).items():
        if name in files:
            files[name] = dict(path=name, bytes=len(served), sha256=hashlib.sha256(served).hexdigest())


def audit(root, base):
    require(re.fullmatch('[a-f0-9]{40}', base), 'Expected full base SHA')
    for commit in (ANCHOR, FIX):
        git(root, 'merge-base', '--is-ancestor', commit, base)
    checked(root, check_git=True)
    with historical(root) as scratch:
        env = dict(os.environ, GIT_DIR=git(root, 'rev-parse', '--absolute-git-dir').decode().strip(),
                   GIT_WORK_TREE=str(scratch))
        # Check the real published tree against the exact PR base first. The
        # complete old verifier is then run on the exact historical tree.
        for version in (base, ANCHOR, 'candidate'):
            script = scratch / ('verify-' + version + '.py')
            script.write_bytes(read(root, 'tools/book-edition/verify.py') if version == 'candidate'
                               else git(root, 'show', version + ':tools/book-edition/verify.py'))
            if version != ANCHOR:
                spec = importlib.util.spec_from_file_location('edition_verifier', script)
                verifier = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(verifier)
                require(verifier.append_only(root, base) == 2, 'Both real editions are required')
            subprocess.run([sys.executable, str(script), '--root', str(scratch), '--base', ANCHOR],
                           env=env, check=True)
    print('BOOK_CORRECTIONS_OK: original and served bytes checked in both editions')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    audit(ROOT, parser.parse_args().base)
