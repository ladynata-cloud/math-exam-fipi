"""Compare public paths, literal link targets and storage contracts with the full base tree."""
import collections
import html.parser
import json
from pathlib import Path
import posixpath
import re
import subprocess
import sys
from urllib.parse import quote, unquote, urljoin, urlsplit

BASE = sys.argv[1] if len(sys.argv)>1 else '807a0b3d8596bc7ad974fcc00e825b61516848ef'
ROOT = Path(__file__).resolve().parents[1]
DOMAIN = 'https://mathexam.space/'
def git(*args):
    return subprocess.check_output(['git',*args],cwd=ROOT).decode('utf8')
def ls(*args):
    return set(git(*args).strip('\0').split('\0'))

before = ls('ls-tree','-r','-z','--name-only',BASE)
now = ls('ls-files','-z')
changed = ls('diff','--name-only','-z',BASE,'--')
assert before <= now, sorted(before-now)
def live(name):
    return (ROOT/name).read_text(encoding='utf8',errors='replace')
def previous(name):
    return git('show',BASE+':'+name)

assert live('index.html')==previous('index.html') and 'Три проверки для учителя' not in live('index.html')
assert 'trainers/drobi-oge-trainer.html' in now
bundle = live('likbez/course-links.js').split('// The public navigator')[0].replace('export function offer','function offer')
assert bundle in live('assets/oge-task6-support.js')
for key in ['fraction-mixed','decimal-mixed']:
    assert '/trainers/drobi-oge-trainer.html#practice='+key+'"' in live('trainers/oge-task6-fractions.html')
    assert DOMAIN+'trainers/drobi-oge-trainer.html#practice='+key+'"' in live('downloads/trainers/oge-task6-fractions/oge-task6-fractions.html')
for lesson in ['fraction-common-denominator','decimal-add-subtract']:
    dest='trainers/oge-basics/'+lesson+'.html'
    assert dest in now
    assert live('trainers/oge-task6-fractions.html').count('href="/'+dest+'"')==2
    assert live('downloads/trainers/oge-task6-fractions/oge-task6-fractions.html').count('href="'+DOMAIN+dest+'"')>=2

class Links(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]
        self.base=None
    def handle_starttag(self,tag,attrs):
        for key,val in attrs:
            if not val:
                continue
            if tag=='base' and key=='href':
                self.base=self.base or val
            elif key in {'href','src','poster','action','formaction','xlink:href'} or (tag=='object' and key=='data'):
                self.links.append(val)
            elif key=='srcset' and not val.startswith('data:'):
                self.links.extend(x.strip().split()[0] for x in val.split(',') if x.strip())

def links(name,raw):
    parser=Links()
    if not name.endswith('.css'):
        parser.feed(raw)
        parser.close()
    else:
        parser.links=re.findall(r"""url\(\s*['"]?([^'")\s]+)""",raw)
    base=urljoin(DOMAIN,quote(name))
    if parser.base:
        base=urljoin(base,parser.base)
    for ref in parser.links:
        if ref.startswith(('data:','mailto:','tel:','javascript:','blob:')):
            continue
        try:
            url=urlsplit(urljoin(base,ref.strip()))
        except ValueError:
            yield ('<invalid>',ref,'')
            continue
        if url.hostname not in {'mathexam.space','www.mathexam.space'}:
            continue
        target=posixpath.normpath('/'+unquote(url.path)).lstrip('/')
        if not target or url.path.endswith('/'):
            target+='/'*(bool(target))+'index.html'
        yield (target,url.query,url.fragment)

# Verify actual Jekyll expansion, both frozen manifests, every include and the
# 36 referencing pairs. Raw Liquid is not itself a public browser target.
subprocess.run([sys.executable,'tools/oge-book-directories.py'],cwd=ROOT,check=True)
book_templates={'_layouts/oge-edition-directory.html'} | {
    name for name in now if name.startswith('_includes/oge-directories/')}
permalinks=set()
for name in now:
    if name.startswith('books/oge-directories/') and name.endswith('.html'):
        route=next(line.split(': ',1)[1] for line in live(name).splitlines() if line.startswith('permalink: '))
        permalinks.add(route.lstrip('/')+'index.html')
assert len(permalinks)==6

def absent(ref,files):
    path=ref[0]
    return path not in permalinks and path not in files and path+'/index.html' not in files and path+'.html' not in files

counts=collections.Counter()
broken=set()
regressions=[]
lost=[]
for name in sorted(now):
    if not name.lower().endswith(('.html','.htm','.css')):
        continue
    counts['pages' if not name.endswith('.css') else 'css']+=1
    if name in book_templates:
        counts['rendered_templates']+=1
        continue
    refs=list(links(name,live(name)))
    if name not in before:
        old=set()
    elif name in changed:
        old=set(links(name,previous(name)))
    else:
        old=set(refs)
    for ref in refs:
        target,q,h=ref
        counts['internal']+=1
        counts['hash']+=bool(h)
        for key in ['practice','topic','route','from','mode','edition','board']:
            if q.startswith(key+'=') or '&'+key+'=' in q:
                counts[key]+=1
        if absent(ref,now):
            broken.add((name,ref))
            if ref not in old or not absent(ref,before):
                regressions.append((name,ref))
    for ref in old-set(refs):
        if ref[1] or ref[2]:
            lost.append((name,ref))

# Includes key constants and variable operands, including old session-only drafts.
storage=re.compile(r"""\b(?:localStorage|sessionStorage)\s*(?:\?\.)?\.?\s*(?:(?:getItem|setItem|removeItem)\(\s*[^,\n)]+|\[[^\]\n]+\]|clear\()""")
key_const=re.compile(r"""\b[A-Za-z_0-9]*(?:KEY|Key|Storage|STORE|PREFIX)\w*\s*=\s*['"`][^'"`\n]+['"`]""")
for name in sorted(changed & now):
    if not name.endswith(('.js','.html','.mjs')) or name.startswith(('scripts/','tools/')):
        continue
    raw=live(name)
    old=previous(name) if name in before else ''
    for pattern in [storage,key_const]:
        prior=set(pattern.findall(old))
        counts['storage_checks']+=len(prior)
        for entry in prior-set(pattern.findall(raw)):
            lost.append((name,entry))
    if raw.count('Storage.clear(')>old.count('Storage.clear('):
        lost.append((name,'new storage clear'))

print('Full tree',json.dumps(counts), 'files',len(now),'pre-existing unresolved',len(broken-set(regressions)))
print('Baseline unresolved by source',collections.Counter('/'.join(n.split('/')[:2]) for n,_ in broken-set(regressions)))
for group,title in [(sorted(broken-set(regressions)),'Existing'),(regressions,'Broken'),(lost,'Removed')]:
    for row in group:
        print(title,repr(row)[:500])
assert not regressions and not lost,(len(regressions),len(lost))
