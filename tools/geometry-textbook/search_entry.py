"""Reverse the web-only angle card for the earlier lesson receipts and offline book."""
import hashlib
import sys

# The exporter and the historical gate both receive the HTML after the
# independently verified public navigator pair has been removed.
WEB = '141d27b7fbf956e9282a69f87a730c2f6977e0452c0c5fa7c0acce7b36e4f516'
PREVIOUS_WEB = 'ed1d55cc84b73cec8cf78ee2a44f6acc22c9423df9dbef0ca93663a74e914c09'
BOOK = '7a25c96d1dcdc869dc022a4f5bb7431abd1890cc2a7168a577a92ef19b2fda4b'
START = b'<!-- angle-entry:start -->'
END = b'<!-- angle-entry:end -->'
OLD_DESCRIPTION = '<meta name="description" content="Курс к учебнику Атанасяна и соавторов: геометрия 7–9 классов, базовый уровень, 2023. Тренажёры к задачам, материалы к параграфам и главам, пошаговые разборы и отдельные чертежи. Курс дополняется.">'.encode()


def before_search_entry(raw):
    digest = hashlib.sha256(raw).hexdigest()
    if digest not in (WEB, PREVIOUS_WEB):
        return raw
    if digest == WEB:
        # The offline edition embeds its own data. Restore its exact loader
        # only for this complete, hash-bound online entry, then verify BOOK.
        raw = raw.replace(b'src="assets/engine.js?v=20270101"', b'src="assets/engine.js"', 1)
        for opening, closing, replacement in (
            (b'#catalog-retry{', b'.grade-route{', ''),
            (b'// Online catalog start', b'// Online catalog end\n',
             "fetch('data/course.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error('Не удалось загрузить курс');return response.json();}).then(GeometryAdditionalLessons.forCourse).then(bundle=>{\n"),
            (b'// Online retry start', b'// Online retry end\n',
             "}).catch(()=>{document.getElementById('textbook-app').textContent='Материалы сейчас не удалось открыть. Попробуй обновить страницу.';});\n")
        ):
            if raw.count(opening) != 1 or raw.count(closing) != 1:
                raise ValueError('Ambiguous online catalog edit')
            start = raw.index(opening)
            end = raw.index(closing, start) + (0 if closing == b'.grade-route{' else len(closing))
            raw = raw[:start] + replacement.encode() + raw[end:]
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
