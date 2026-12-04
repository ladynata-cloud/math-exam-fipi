"""Build the offline methods course from a release tree, keeping every lesson script verbatim."""
import argparse
from html import unescape,escape
from pathlib import Path
import re
import posixpath
from urllib.parse import urlsplit,urljoin,urlunsplit
import zipfile

from build_school import METHOD_PAGES, PROOF_ASSETS, PROOF_PAGES

SITE='https://mathexam.space'
BASE='exam-lab/'
METHODS=BASE+'methods/'
BUNDLE_HREF='/downloads/exam-lab/MathExam_10_Strategies.zip'
COURSE_PAGES = {BASE + page: Path(page).name for page in METHOD_PAGES}
COURSE_PAGES[BASE+'strategies.html']='strategies.html'
FILES = {**COURSE_PAGES, **{src: 'paired-proofs/'+Path(src).name
                          for src in (*PROOF_PAGES, *PROOF_ASSETS)}}
NAV=re.compile(r'<script\s+defer\s+src=["\']/assets/assistant/navigator-(?:data|widget)\.js\?v=20261105-site1["\']\s*>\s*</script>',re.I)
ELEMENTS=re.compile(r'<(script|style)\b[^>]*>.*?</\1\s*>|<!--.*?-->|(?P<tag><a\b[^>]*>)(?P<label>.*?)</a\s*>',re.S|re.I)
HREF=re.compile(r'\bhref\s*=\s*(["\'])(.*?)\1',re.S|re.I)
def pack_page(src,html):
    def link(m):
        if not m.group('tag'): return m[0]
        attr=HREF.search(m['tag'])
        if not attr: return m[0]
        href=unescape(attr[2]);label=m['label']
        if href.startswith('#'): return m[0]
        url=urlsplit(urljoin(SITE+'/'+src,href))
        if url.path==BUNDLE_HREF: return ''
        path=url.path.lstrip('/')
        if path.endswith('/'): path+='index.html'
        if url.netloc=='mathexam.space' and path in FILES:
            relative=posixpath.relpath(FILES[path],posixpath.dirname(FILES[src]) or '.')
            href=urlunsplit(('','',relative if relative.startswith('.') else './'+relative,url.query,url.fragment))
        elif url.scheme in ('http','https'):
            href=url.geturl();label+=' <small>(на сайте)</small>'
        else: return m[0]
        tag=m['tag'][:attr.start(2)]+escape(href,quote=True)+m['tag'][attr.end(2):]
        return tag+label+'</a>'
    no_nav,n=NAV.subn('',html)
    expected=2 if src in COURSE_PAGES else 0
    if n!=expected: raise ValueError(f'Expected {expected} site navigator assets in '+src)
    return ELEMENTS.sub(link,no_nav)
def build(repo,out):
    out.parent.mkdir(parents=True,exist_ok=True)
    partial=out.with_name(out.name+'.part')
    try:
        with zipfile.ZipFile(partial,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
            for src,name in FILES.items():
                result=(repo/src).read_bytes()
                if src.endswith('.html'):
                    result=pack_page(src,result.decode('utf-8')).encode('utf-8')
                entry=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0))
                entry.compress_type=zipfile.ZIP_DEFLATED;entry.external_attr=0o100644<<16
                z.writestr(entry,result,compresslevel=9)
        partial.replace(out)
    finally:
        partial.unlink(missing_ok=True)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo',type=Path,required=True);p.add_argument('--output',type=Path,required=True)
    a=p.parse_args();build(a.repo,a.output)
