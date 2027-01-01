"""Materialize the conflicting navigator in memory only. No git operations."""
import hashlib
import re
import sys
from pathlib import Path

ANCHOR = "6f425e80efa594fdf1f6d3b9da4b4372233ac363"
MAIN = "06310fb2e8a763e4d2f04ac3c593f663b98e7260"
CANDIDATE = "d46cd3f25ec650d4ad0084d7e6b9561dfc1c6656"
COMPOSED = "35e4420a532617b9046d5a1a4d3bd4f6b7182f7b"


def blob(data):
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


def compose(anchor, main, candidate):
    if (blob(anchor), blob(main), blob(candidate)) != (ANCHOR, MAIN, CANDIDATE):
        raise ValueError("different input, inspect new conflict")
    cards = re.compile(rb"<article>.*?</article>")
    before = cards.findall(anchor)
    after = cards.findall(candidate)
    if (len(before) != len(after) or len(set(before)) != 76 or
            cards.sub(b"", anchor) != cards.sub(b"", candidate) or
            sorted(before) != sorted(cards.findall(main))):
        raise ValueError("unexpected card or non-card change")
    edits = {a: b for a, b in zip(before, after) if a != b}
    if len(edits) != 65:
        raise ValueError("wrong number of changed cards")
    updated = cards.sub(lambda match: edits.get(match[0], match[0]), main)
    if blob(updated) != COMPOSED:
        raise ValueError("different composition")
    return updated


if __name__ == "__main__":
    sys.stdout.buffer.write(compose(*(Path(arg).read_bytes() for arg in sys.argv[1:])))
