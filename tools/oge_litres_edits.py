"""Restore only complete, reviewed Litres changes to a public trainer."""
import hashlib
import json
from pathlib import Path

FIXTURE = Path(__file__).resolve().parent / 'fixtures/oge-litres-native-edits.json'
LITRES = json.loads(FIXTURE.read_text(encoding='utf-8'))


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def restore_litres_edits(file, raw):
    """Invert one reviewed full UTF-8 page, never a partial or stale delta."""
    rule = LITRES.get(file)
    if not isinstance(rule, dict) or sha(raw) != rule.get('afterSha256'):
        return raw
    changes = rule.get('changes')
    if not isinstance(changes, list) or not changes:
        return raw
    # Offsets refer to the complete served page, including the download panel.
    # Work backwards so replacements cannot invalidate any earlier offset.
    result, limit = raw, len(raw)
    for change in reversed(changes):
        if not isinstance(change, dict) or set(change) != {'offset', 'before', 'after'}:
            return raw
        start = change['offset']
        if type(start) is not int or start < 0 or not all(
                isinstance(change[key], str) for key in ('before', 'after')):
            return raw
        after = change['after'].encode('utf-8')
        end = start + len(after)
        if end > limit or raw[start:end] != after:
            return raw
        result = result[:start] + change['before'].encode('utf-8') + result[end:]
        limit = start
    return result if sha(result) == rule.get('beforeSha256') else raw
