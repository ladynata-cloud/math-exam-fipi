"""Render the same SEO head in source generators and in the standalone sync."""
import json
from pathlib import Path
import subprocess


def enrich_pages(documents):
    script = Path(__file__).with_name('sync-seo-metadata.mjs')
    output = subprocess.check_output(
        ['node', str(script), '--render-json'],
        input=json.dumps(documents, ensure_ascii=False).encode('utf-8'))
    return json.loads(output)


def before_online_metadata(name, raw):
    """Recover pinned input for existing offline editions and review receipts.

    The input AND output hashes cover the entire file. Even a single unknown
    byte in a meta tag must still invalidate the previous publication review.
    """
    from hashlib import sha256
    bindings = Path(__file__).with_name('seo-offline-bindings.json')
    entry = json.loads(bindings.read_text(encoding='utf-8')).get(str(name))
    if entry is None or sha256(raw).hexdigest() != entry['after']:
        return raw
    for start, end, original in reversed(entry['edits']):
        assert 0 <= start <= end < raw.index(b'</head>')
        raw = raw[:start] + original.encode('utf-8') + raw[end:]
    assert sha256(raw).hexdigest() == entry['before']
    return raw


def publish_course(directory, documents):
    """Batch the public entries of one generated course through the web renderer."""
    paths = {'/' + directory.name + '/' + name.removesuffix('index.html'): name
             for name in documents}
    for route, content in enrich_pages({p: documents[name] for p, name in paths.items()}).items():
        (directory / paths[route]).write_text(content, encoding='utf-8')
