"""Reverse the web-only angle card for the earlier lesson receipts and offline book."""
import hashlib
import sys

# The exporter and the historical gate both receive the HTML after the
# independently verified public navigator pair has been removed.
WEB = 'd86814c3cdae9a91d59f3b5e0788ad9d25438290e192339c4518cb78b8023ac7'
BOOK = '7a25c96d1dcdc869dc022a4f5bb7431abd1890cc2a7168a577a92ef19b2fda4b'
START = b'<!-- angle-entry:start -->'
END = b'<!-- angle-entry:end -->'
OLD_DESCRIPTION = '<meta name="description" content="Курс к учебнику Атанасяна и соавторов: геометрия 7–9 классов, базовый уровень, 2023. Тренажёры к задачам, материалы к параграфам и главам, пошаговые разборы и отдельные чертежи. Курс дополняется.">'.encode()


def before_search_entry(raw):
    if hashlib.sha256(raw).hexdigest() != WEB:
        return raw
    meta = b'<meta name="description"'
    if any(raw.count(token) != 1 for token in (START, END, meta)):
        raise ValueError('Ambiguous textbook search entry')
    start = raw.index(START)
    end = raw.index(END, start) + len(END)
    before = raw[:start] + '<p>Загружаем материалы курса…</p>'.encode() + raw[end:]
    start = before.index(meta)
    end = before.index(b'>', start) + 1
    before = before[:start] + OLD_DESCRIPTION + before[end:]
    if hashlib.sha256(before).hexdigest() != BOOK:
        raise ValueError('The complete previous book entry must be preserved')
    return before


if __name__ == '__main__':
    # The offline package has no /ggb/15/ or online course navigator.
    book = before_search_entry(sys.stdin.buffer.read())
    if hashlib.sha256(book).hexdigest() != BOOK:
        raise ValueError('Unreviewed offline book entry')
    sys.stdout.buffer.write(book)
