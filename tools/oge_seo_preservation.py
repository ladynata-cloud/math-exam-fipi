"""Project reviewed public descriptions out of historical OGE inputs only."""
import hashlib
import json
import re
from pathlib import Path

FIXTURE = Path(__file__).resolve().parent / 'fixtures/oge-seo-descriptions.json'
data = FIXTURE.read_bytes()
if hashlib.sha256(data).hexdigest() != '3c3fc983cb814246d75f584fda70da1f114888905faa83cc10c0511b78c2143b':
    raise ValueError('Unreviewed OGE description receipts')
PAGES = json.loads(data)['pages']


WEB_CHANGES = FIXTURE.parents[1] / 'seo-navigator-bindings.json'
WEB_HEADS = json.loads(WEB_CHANGES.read_bytes())
ROLLOUT = FIXTURE.parents[2] / 'assets/assistant/page-rollout.json'
WEB_PAGES = json.loads(ROLLOUT.read_bytes())['addedPages']


def before_metadata(file, raw):
    """Invert the reviewed UTF-16 string positions emitted by the JS renderer."""
    entry = WEB_HEADS.get(file)
    if not entry or hashlib.sha256(raw).hexdigest() != entry[0]:
        return raw
    utf16 = 'utf-16-le'
    data = raw.decode().encode(utf16)
    for start, size, old in reversed(entry[1]):
        end = (start + size) * 2
        if not 0 <= start * 2 <= end <= data.find('</head>'.encode(utf16)):
            return raw
        data = data[:start * 2] + old.encode(utf16) + data[end:]
    prior = data.decode(utf16).encode()
    return prior if hashlib.sha256(prior).hexdigest() == WEB_PAGES[file]['afterSha256'] else raw


def restore_seo_description(file, raw):
    """Keep an unfamiliar route or any additional byte change intact."""
    raw = before_metadata(file, raw)
    rule = PAGES.get(file)
    if not rule or hashlib.sha256(raw).hexdigest() != rule['after']:
        return raw
    start, length = rule['offset'], rule['length']
    if type(start) is not int or type(length) is not int or length <= 0 or not 0 <= start <= len(raw) - length:
        return raw
    end = start + length
    if not raw[:start].endswith((b'</title>', b'</title>\n')) or not re.fullmatch(
            rb'<meta name="description" content="[^"<>\r\n]+">\n?', raw[start:end]):
        return raw
    prior = raw[:start] + raw[end:]
    return prior if hashlib.sha256(prior).hexdigest() == rule['before'] else raw
