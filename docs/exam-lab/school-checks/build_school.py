"""Build the MathExam offline school from the checked-out site. No network required."""
import argparse
import os
import posixpath
import re
import zipfile
from html import escape, unescape
from pathlib import Path, PurePosixPath
from urllib.parse import urljoin, urlsplit, urlunsplit

NAVIGATOR = '\n<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script>\n<script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>\n'
SITE = 'https://mathexam.space/'
PUBLIC_PREFIX = 'exam-lab/'
LEGACY_HTML = (
    'docs/exam-lab/oge25-parallel.html',
    'docs/exam-lab/base21-bounded-search.html',
    'docs/exam-lab/profile-two-draws.html',
    'docs/tasks/exam-lab/profile-fraction-bridge.html',
    'docs/exam-lab/profile16-repayment-plans.html',
    'docs/exam-lab/profile18-critical-levels.html',
    'docs/exam-lab/profile18-preimages.html',
    'docs/exam-lab/worksheets/profile19-coins/index.html',
)
COINS = 'docs/exam-lab/worksheets/profile19-coins/'
BUNDLE_URL = '/downloads/exam-lab/MathExam_School_Labs.zip'
METHODS_BUNDLE_URL = '/downloads/exam-lab/MathExam_10_Strategies.zip'
METHOD_PAGES = ('methods/index.html', 'methods/ideas-models.html',
                'methods/ideas-patterns.html', 'methods/ideas-proof.html',
                'methods/construction.html',
                'methods/similarity.html',
                'methods/area-symmetry.html',
                'methods/coordinates-vectors.html',
                'methods/substitution.html',
                'methods/square-bounds.html',
                'methods/parameters.html',
                'methods/sign-changes.html',
                'methods/examples.html',
                'methods/remainders.html',
                'methods/backward-model.html',
                'methods/recurrence.html',
                'methods/profile-diagnosis.html')
REFERENCE_PDFS = [f'pedagogam/materialy/ege-profil-13-19/{name}.pdf' for name in ('uchenik','uchitel')]
ATTACHMENTS = (
    ('docs/exam-lab/profile-two-draws-student-files.zip','Два извлечения · три ученических HTML'),
    ('docs/exam-lab/downloads/profile16-repayment-plans.zip','Графики платежей · тренажёр и два листа PDF'),
    (COINS+'student.pdf','Фишки и инвариант · задачи и домашняя работа (PDF)'),
    (COINS+'teacher.pdf','Фишки и инвариант · ответы и рекомендации учителю (PDF)'),
    (COINS+'profile19-coins.zip','Фишки и инвариант · отдельный комплект для ученика'),
)
# Leave CSS, JavaScript and HTML comments unchanged, including markup appearing in strings.
MARKUP = re.compile(r'<!--.*?-->|<(script|style)\b[^>]*>.*?</\1\s*>|(?P<anchor><a\b[^>]*>)(?P<text>.*?)</a\s*>',re.I|re.S)
HREF = re.compile(r'\bhref\s*=\s*(["\'])(.*?)\1',re.I|re.S)

def translated(href, source, target, mapping):
    absolute = urlsplit(urljoin(SITE+source, href))
    if href.startswith('#') or absolute.scheme not in ('https','http'):
        return href, False
    if absolute.hostname != 'mathexam.space':
        return absolute.geturl(), True
    public = absolute.path.lstrip('/')
    if not public or public.endswith('/'):
        public+='index.html'
    if public not in mapping:
        return absolute.geturl(), True
    relative = posixpath.relpath(mapping[public], start=posixpath.dirname(target) or '.')
    return urlunsplit(('', '', relative, absolute.query, absolute.fragment)), False

WEB_ASSETS = ('<link rel="stylesheet" href="../../assets/topic-practice.css?v=20261230">\n'
              '<script defer src="../../assets/live-search-entry.js?v=20261230"></script>\n')


# The classroom controls use the public site. The local kit includes only
# the student lessons, the route styles and the self-check calendar.
CLASSROOM = ('<script src="/learning/classroom.js"></script>\n'
             '<link rel="stylesheet" href="/learning/classroom.css">\n')
LAB_PAGES = {'profile13.html', 'profile14.html', 'profile17.html', 'first-move.html',
             'methods/parameters.html', 'methods/sign-changes.html',
             'methods/remainders.html', 'methods/profile-diagnosis.html'}


def offline_lab(source, html, repo):
    # Classroom presentation is a web enhancement. The standalone archive
    # retains the actual exercise scripts and needs no server-root URLs.
    if html.count(CLASSROOM) != 1:
        raise ValueError('Expected exactly one set of classroom assets on ' + source)
    html = html.replace(CLASSROOM, '', 1)
    if source.removeprefix(PUBLIC_PREFIX) not in LAB_PAGES:
        return html
    prefix = '../' if source.startswith(PUBLIC_PREFIX + 'methods/') else './'
    css = f'<link rel="stylesheet" href="{prefix}lab-route.css">'
    if html.count(css) != 1:
        raise ValueError('Expected route styles on ' + source)
    styles = (repo / 'exam-lab/lab-route.css').read_text(encoding='utf-8')
    return html.replace(css, '<style>\n' + styles + '</style>')


def offline_examples(html):
    """Restore the standalone workshop without its site-only interactive introduction."""
    start, end = '<!-- web-practice:start -->', '<!-- web-practice:end -->'
    if any(html.count(token) != 1 for token in (WEB_ASSETS, start, end)):
        raise ValueError('Missing or ambiguous web introduction in examples.html')
    before, tail = html.split(start)
    intro, after = tail.split(end)
    if '<script' in intro.lower() or 'data-short-lesson="counter"' not in intro:
        raise ValueError('Expected only the static markup for the counterexample practice')
    heading = '<header><h2>Когда числа стоят подряд</h2>'
    if not after.startswith('\n'+heading):
        raise ValueError('Expected the original sequence workshop')
    online_meta = '<title>Что такое контрпример в математике — примеры и тренажёр | MathExam</title>\n<meta name="description" content="Как опровергнуть утверждение со словом «каждый». Пример с нечётными числами, проверка своего контрпримера и задачи на доказательство.">\n'
    offline_meta = '<title>Как построить контрпример и доказать невозможность · MathExam</title>\n<meta name="description" content="Интерактивная мастерская к ЕГЭ: составляйте числовые ряды, опровергайте гипотезы и доказывайте границы. Десять шагов от опыта с карточками до новой задачи.">\n'
    # Strip only the reviewed social metadata and JSON-LD, never lesson scripts.
    start_meta = before.find('<meta property="og:title"')
    if start_meta >= 0:
        import hashlib
        end_meta = before.index('<meta name="description"', start_meta)
        if hashlib.sha256(before[start_meta:end_meta].encode()).hexdigest() != '638e1d2e70377000f20d9fd64ab9ca573e9e2d08c804ffdcdef0c792542bd1c7':
            raise ValueError('Unreviewed online metadata in examples.html')
        before = before[:start_meta] + before[end_meta:]
    if before.count(online_meta) != 1 or not before.endswith('<main>\n'):
        raise ValueError('Review the metadata and placement of the web introduction')
    return (before[:-1].replace(WEB_ASSETS, '').replace(online_meta, offline_meta) +
            after[1:].replace(heading, '<header><h1>Когда числа стоят подряд</h1>', 1))


def rewrite_html(source, target, original, mapping, repo=Path(__file__).resolve().parents[3]):
    if source == 'exam-lab/methods/examples.html':
        original = offline_examples(original)
    def replace(match):
        anchor=match.group('anchor')
        if not anchor:
            return match.group()
        attr=HREF.search(anchor)
        if not attr:
            return match.group()
        address=unescape(attr[2])
        if urlsplit(urljoin(SITE+source,address)).path in (BUNDLE_URL, METHODS_BUNDLE_URL):
            return ''
        href, external=translated(address,source,target,mapping)
        anchor=anchor[:attr.start(2)]+escape(href,quote=True)+anchor[attr.end(2):]
        caption=match.group('text')
        if external:
            caption+=' <small>(на сайте)</small>'
        return anchor+caption+'</a>'
    if source.startswith(PUBLIC_PREFIX):
        if original.count(NAVIGATOR) != 1:
            raise ValueError('Expected the published navigator on '+source)
        original=offline_lab(source, original.replace(NAVIGATOR,'',1), repo)
    elif source == 'docs/exam-lab/profile16-repayment-plans.html':
        original=offline_lab(source, original, repo)
    page=MARKUP.sub(replace,original)
    if target=='index.html':
        page=re.sub(r'<li>\s*</li>','',page)
    if source in LEGACY_HTML:
        back=posixpath.relpath('index.html',start=posixpath.dirname(target))
        nav=f'<nav aria-label="Навигация комплекта" class="offline-nav"><a href="{back}">← К карте лабораторий</a></nav>'
        page,count=re.subn(r'(<main\b[^>]*>)',lambda m:m[0]+nav,page,count=1,flags=re.I)
        if count!=1:
            raise ValueError(f'No main in original lesson {source}')
    if target=='index.html':
        links=''.join(f'<li><a href="{path}" download>{escape(label)}</a></li>' for path,label in ATTACHMENTS)
        extra='<details class="atlas"><summary>Готовые файлы для выдачи на уроке</summary><ul>'+links+'</ul></details>'
        page=page.replace('</main>',extra+'</main>',1)
        help='<p>Комплект для работы без интернета. Оставьте файлы в одной папке. Ссылки с пометкой «на сайте» открывают MathExam в интернете.</p>'
        page,count=re.subn(r'(<h1\b[^>]*>.*?</h1>)',lambda m:m[0]+help,page,count=1,flags=re.S|re.I)
        if count!=1: raise ValueError('No main heading in offline index')
    return page.encode('utf-8')

def build(repo,out,preview=False):
    pages=sorted(p.name for p in (repo/'exam-lab').glob('*.html'))
    expected={'index.html','tutor.html','strategies.html','profile13.html','profile14.html','profile17.html','rescue.html','oge25.html','base21.html'}
    if not preview: expected.add('help.html')
    if missing:=expected.difference(pages): raise FileNotFoundError('Missing school pages: '+', '.join(sorted(missing)))
    mapping={PUBLIC_PREFIX+p:p for p in [*pages,*METHOD_PAGES, 'review-timing.js']}
    mapping.update({path:path for path in LEGACY_HTML})
    mapping.update({path:path for path,_ in ATTACHMENTS})
    mapping.update({path:path for path in REFERENCE_PDFS})
    out.parent.mkdir(parents=True,exist_ok=True)
    draft=out.with_name(out.name+'.part')
    try:
        with zipfile.ZipFile(draft,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
            for src,target in sorted(mapping.items(),key=lambda x:(x[1]!='index.html',x[1])):
                raw=(repo/src).read_bytes()
                if src.endswith('.html'):
                    raw=rewrite_html(src,target,raw.decode('utf-8'),mapping,repo)
                entry=zipfile.ZipInfo(str(PurePosixPath(target)),date_time=(1980,1,1,0,0,0))
                entry.compress_type=zipfile.ZIP_DEFLATED
                entry.external_attr=0o100644<<16
                archive.writestr(entry,raw,compresslevel=9)
        os.replace(draft,out)
    finally:
        draft.unlink(missing_ok=True)
    return len(mapping)

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo',type=Path,required=True,help='Root of the checked-out MathExam repository')
    ap.add_argument('--output',type=Path,required=True)
    ap.add_argument('--preview',action='store_true',help='Permit a preview before help.html is integrated')
    args=ap.parse_args()
    print(f'{build(args.repo,args.output,args.preview)} files: {args.output}')
