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
    # The error library lives alongside the topic selector. Each destination
    # must activate the intended exercise, including on a flattened export.
    cases = {
        'count': (9, '#stage', ['4','5']),
        'height': (4, '#stage', ['0','5']),
        'roots': (2, '#stages', ['3','5']),
        'example': (1, '#stage', ['recognise','choose']),
        'boundary': (1, '#stage', ['3','5']),
        'midpoint': (5, '#stage', ['point','perpendicular']),
    }
    guide=(ROOT/'help.html').as_uri()
    for width in (320,390,1280):
        page.set_viewport_size({'width':width,'height':800})
        page.goto(guide+'#profile17')
        page.locator('a[href="#errors"]').click()
        page.locator('#caseSelect').wait_for()
        assert page.locator('#topic').is_hidden()
        assert page.locator('#caseSelect option').count()==len(cases)+1
        for key,(expected, control, values) in cases.items():
            page.locator('#caseSelect').select_option(key)
            assert page.locator('#caseFollow').is_hidden()
            page.locator('#caseNumber').fill('bad');page.locator('#caseNumber').press('Enter')
            assert page.locator('#caseFollow').is_hidden()
            page.locator('#caseNumber').fill('44');page.locator('#caseNumber').press('Enter')
            wrong=page.locator('#caseFeedback').inner_text()
            assert wrong.startswith('Проверьте')
            page.locator('#caseHint').click()
            assert page.locator('#caseFeedback').inner_text() in wrong
            page.locator('#caseNumber').fill(str(expected));page.locator('#caseNumber').press('Enter')
            assert page.locator('#caseFeedback').inner_text()!=wrong
            page.locator('#caseTeacher summary').click()
            assert page.locator('#caseReason').is_visible() and page.locator('#caseTeacherTip').inner_text()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            for pos, value in enumerate(values):
                links=page.locator('.caseLinks:visible a')
                assert links.count()==2
                target=links.nth(pos).evaluate('(a)=>a.href')
                assert urlparse(target).fragment and urlparse(target).scheme=='file'
                links.nth(pos).click()
                assert page.url==target and page.locator(control).input_value()==value
                page.go_back()
                page.locator('.caseLinks:visible a').first.wait_for()
                assert page.url.endswith('#errors/'+key) and page.locator('#caseSelect').input_value()==key
        page.goto(guide+'#profile17');page.locator('a[href="#errors"]').click()
        page.locator('#backTopics').click()
        page.locator('#topic').wait_for()
        assert page.locator('#topic').input_value()=='profile17' and page.locator('#prompts button').count()==2
    assert not errors,errors
    assert not any(r.startswith(('http:','https:')) for r in requests)
    browser.close()
print('14 multi-turn examples, 7 disjoint holdouts, 21 locations, all 42 topic/width paths passed; circle feedback, endpoints, keyboard control, 6 error clinics with 12 verified target stages at three widths, zero network requests.')
