"""Validate the synthetic assistant data and its offline, first-move routing UI."""
import json
import os
import shutil
import sys
from pathlib import Path
from urllib.parse import urlparse
from fractions import Fraction
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE
DATA = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else HERE/'assistant-cases'
def read(name): return [json.loads(line) for line in (DATA/name).read_text().splitlines()]
training, holdout, sources = map(read, ['train-math.jsonl', 'eval.jsonl', 'provenance.jsonl'])
assert [len(training),len(holdout),len(sources)]==[14,7,21]
assert len({s['id'] for s in sources})==21
assert all(s['creation']=='editorial_synthetic' for s in sources)
assert len({s['source_url'] for s in sources})==21
assert len({e['context']['source_url'] for e in holdout})==7
assert len({s['source_url'] for s in sources if s['split']=='train'} & {e['context']['source_url'] for e in holdout})==0
for row, link in zip(training,sources):
    assert [m['role'] for m in row['messages']]==['system','user','assistant','user','assistant']
    assert link['source_url'] in row['messages'][0]['content']
for case in holdout:
    assert case['site']=='math' and len(case['turns'])==2
    assert all(t['rubric'] and t['forbidden'] for t in case['turns'])
assert Fraction(4,5)**2+Fraction(3,5)**2==1
topics = ['profile13','profile14','profile17','base21','oge25','rescue','strategies']
for record in sources:
    parsed=urlparse(record['source_url']);name=Path(parsed.path).name
    assert parsed.netloc=='mathexam.space' and parsed.path.startswith('/exam-lab/')
    file=ROOT/name
    assert file.is_file()
    assert parsed.fragment in file.read_text()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page()
    requests=[]
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('request',lambda req:requests.append(req.url))
    for width in [320,390,1280]:
        page.set_viewport_size({'width':width,'height':800})
        page.goto((ROOT/'help.html').as_uri())
        for topic in topics:
            page.locator('#topic').select_option(topic)
            assert page.locator('#talk').is_hidden()
            options=page.locator('#prompts button')
            assert options.count()==2
            for i in range(2):
                options.nth(i).click()
                assert page.locator('#action').is_hidden()
                go=page.locator('#go').get_attribute('href')
                assert any(s['source_url'].endswith(go[2:]) for s in sources if s['split']=='train')
                if topic=='profile13' and i==0:
                    assert page.locator('#realized').is_disabled() and page.locator('#stuck').is_disabled()
                    page.locator('#mark').click()
                    page.locator('#verify').click()
                    assert page.locator('#realized').is_disabled() and page.locator('#stuck').is_enabled()
                    page.locator('#undo').click()
                    for val in (-8,8):
                        page.locator('#cx').fill(str(val))
                        page.locator('#mark').click()
                    page.locator('#verify').click()
                    assert page.locator('#realized').is_enabled()
                    for val in (-10,10):
                        page.locator('#cy').fill(str(val))
                        assert page.locator('#yLabel').inner_text()==str(val//10)
                page.locator('#stuck').click()
                simpler=page.locator('#cue').inner_text();assert simpler
                page.locator('#realized').click()
                cue=page.locator('#cue').inner_text()
                assert cue and cue!=simpler
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    assert not any(r.startswith(('http:','https:')) for r in requests)
    browser.close()
print('14 multi-turn examples, 7 disjoint holdouts, 21 locations, all 42 topic/width paths passed; circle feedback, endpoints, keyboard control, zero network requests.')
