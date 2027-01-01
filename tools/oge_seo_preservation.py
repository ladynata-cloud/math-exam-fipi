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


def restore_seo_description(file, raw):
    """Keep an unfamiliar route or any additional byte change intact."""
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
