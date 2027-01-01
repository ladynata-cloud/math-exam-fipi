"""Build the offline student workshop from the published Rubin–Chulkov course sources."""
from html.parser import HTMLParser
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SCHOOL = ROOT / 'school'
COURSE = SCHOOL / 'rubin'
OUTPUT = ROOT / 'downloads/individual-practice/rubin-workshops.zip'


def replace_once(page, old, new):
    if page.count(old) != 1:
        raise ValueError(f'Expected one occurrence of {old!r} in the workshop page')
    return page.replace(old, new, 1)


class OfflineLinks(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ('src', 'href', 'srcset', 'action') and not (value or '').startswith('#'):
                raise ValueError(f'Unexpected offline resource in <{tag}>: {key}={value!r}')


def build():
    page = (COURSE / 'practice.html').read_text(encoding='utf-8')
    style = (SCHOOL / 'style.css').read_text(encoding='utf-8')
    if re.search(r'@import\b|url\s*\(', style, flags=re.I):
        raise ValueError('Inspect the school stylesheet for external resources before bundling')
    page = replace_once(page, '<link rel="stylesheet" href="../style.css">', '<style>' + style + '</style>')
    page = re.sub(r'<link\b[^>]*rel="canonical"[^>]*>', '', page)
    page = re.sub(r'<script defer src="/assets/assistant/navigator-(?:data|widget)\.js[^"]*"></script>', '', page)
    page = re.sub(r'<p id="download">.*?</p>', '', page, flags=re.S)
    page = re.sub(r'<a href="/">Главная</a>', '', page)
    page = replace_once(page, '<body>', '<body data-offline>')
    page = replace_once(page, '<ul id="choices">',
                        '<p>Выбери тему и решай по шагам. Чтобы продолжить с места остановки, '
                        'открой этот же файл в том же браузере.</p><ul id="choices">')
    page = replace_once(page, '<a id="back" href="../index.html#books">По учебнику</a>',
                        '<a id="back" href="#">К списку тем</a>')
    scripts = []
    for src, file in [('../math.js', SCHOOL / 'math.js'), ('practice.js', COURSE / 'practice.js')]:
        page = replace_once(page, '<script defer src="' + src + '"></script>', '')
        code = file.read_text(encoding='utf-8')
        if '</script' in code.lower():
            raise ValueError(f'Inline script end tag in {file.name}')
        scripts.append('<script>\n' + code + '\n</script>')
    page = replace_once(page, '</body>', '\n'.join(scripts) + '\n</body>')
    OfflineLinks().feed(page)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(OUTPUT, 'w') as archive:
        item = ZipInfo('praktikum.html', date_time=(1980, 1, 1, 0, 0, 0))
        item.create_system = 3
        item.external_attr = 0o100644 << 16
        archive.writestr(item, page.encode('utf-8'), compress_type=ZIP_DEFLATED)
    print(OUTPUT.relative_to(ROOT))


if __name__ == '__main__':
    build()
