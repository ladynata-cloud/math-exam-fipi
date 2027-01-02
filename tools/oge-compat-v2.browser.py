"""Checks for the separate OGE worksheets, service modes and prerequisite courses."""
from pathlib import Path
import json, os, runpy, sys
env=runpy.run_path(str(Path(__file__).with_name('exam-return.browser.py')))['page'].__globals__
root,visit,page,fits=(env[k] for k in ('root','visit','page','fits'))
registry=json.loads((root/'scripts/bridge-registry.json').read_text())
routes=[r for group in registry['hosts'] for r in group['routes']]
practical='/trainers/oge-1-5-trainers/'
warnings=[]
def student():
    p=page(360)
    # Public analytics is neither a test fixture nor a recipient of test traffic.
    p.route('https://mc.yandex.ru/**',lambda route:route.fulfill(status=204))
    p.on('console',lambda m:warnings.append((p.url,m.text[:180])) if m.type in ('warning','error') else None)
    return p
def ledger(p):return p.evaluate("JSON.parse(localStorage.getItem('mathexam.ledger.v1')||'[]')")
def compact():
    p=student()
    visit(p,practical+'practice-1-5-tires.html')
    p.locator('[data-mx-row]').nth(4).wait_for()
    fields=p.locator('[data-pd-main] input')
    check=p.locator('[data-pd-main] .substep-check-btn')
    values=[str(970+i) for i in range(5)]
    for i,v in enumerate(values):fields.nth(i).fill(v)
    for b in check.all():b.click()
    assert all(s=='Пока неверно. Попробуй исправить ответ.' for s in p.locator('[data-pd-main] .substep-feedback').all_inner_texts())
    assert len(ledger(p))==5 and all(x.get('error') and not x.get('assisted') for x in ledger(p))
    p.reload();p.locator('[data-mx-row]').nth(4).wait_for()
    assert fields.evaluate_all('a=>a.map(f=>f.value)')==values
    for i,v in enumerate(['195','90','614.6','0.4','2.3']):
        fields.nth(i).fill(v);check.nth(i).click()
    assert all(x['method']=='self_fixed' for x in ledger(p)),ledger(p)
    fits(p);p.close()
    # Inspecting a contextual model leaves *all* permanent keys intact.
    # Closing it and reloading must not grant independent credit later.
    p=student()
    visit(p,practical+'practice-1-5-tires.html')
    p.locator('[data-mx-row]').nth(4).wait_for()
    toggle=p.locator('#section-3 .pd-toggle').first
    before=p.evaluate('({...localStorage})')
    toggle.click()
    toggle.click()
    assert p.evaluate('({...localStorage})')==before
    p.reload();p.locator('[data-mx-row]').nth(4).wait_for()
    for i,v in enumerate(['195','90']):
        q=p.locator('[data-pd-main]').nth(i)
        q.locator('input').fill(v);q.locator('.substep-check-btn').click()
        assert ledger(p)[0]['method']==('assisted' if i else 'clean'),ledger(p)
    p.close()
    p=student()
    visit(p,practical+'practice-1-5-tires.html')
    p.locator('[data-mx-row]').nth(4).wait_for()
    for i,v in enumerate(values):p.locator('[data-pd-main] input').nth(i).fill(v)
    q=p.locator('[data-pd-main]').nth(2)
    q.locator('..').locator('.pd-toggle').first.click()
    q.locator('[data-mx-row]').click()
    dlg=p.locator('[data-mx-study]')
    dlg.frame_locator('iframe').locator('body').wait_for()
    dlg.locator('button').click()
    p.wait_for_timeout(160)
    p.reload();q.locator('[data-mx-row]').wait_for()
    assert p.locator('[data-pd-main] input').evaluate_all('a=>a.map(f=>f.value)')==values
    assert q.locator('..').locator('.pd-toggle').first.get_attribute('aria-expanded')=='true'
    q.locator('input').fill('614.6');q.locator('.substep-check-btn').click()
    assert ledger(p)[0]['method']=='assisted'
    p.close()
    for refresh in (False,True):
        p=student()
        visit(p,practical+'practice-1-5-plan-reading.html')
        p.locator('[data-mx-row]').wait_for()
        p.locator('.option').first.click();p.click('#check')
        assert 'время' not in p.inner_text('#feedback') and 'минут' not in p.inner_text('#feedback')
        assert p.locator('.option.correct,.option.wrong').count()==0
        if refresh:
            p.reload();p.locator('[data-mx-row]').wait_for()
            assert p.locator('.option.selected').count()==1
        p.locator('.option').nth(1).click()
        p.click('#check' if refresh else '[data-plan-retry] button')
        assert ledger(p)[0]['method']=='self_fixed',ledger(p)
        p.close()
    p=student()
    visit(p,practical+'percent-table-trainer.html')
    p.locator('[data-mx-row]').first.wait_for()
    text=p.inner_text('#practice-question')
    p.fill('#practice-input','9889');p.click('#practice-check')
    assert p.inner_text('#practice-feedback')=='Пока неверно. Попробуй исправить ответ.'
    p.reload();p.locator('[data-mx-row]').first.wait_for()
    assert text==p.inner_text('#practice-question') and p.input_value('#practice-input')=='9889'
    p.click('#hint-btn')
    assert ledger(p)[0]['assisted']
    p.close()
    for slug,start in [('entry-diagnostic-2026','#start-btn'),('routes-checkpoint-2026','#start')]:
        p=student()
        visit(p,practical+'practice-1-5-'+slug+'.html')
        p.click(start)
        p.locator('#answer-control,#answer-area').first.wait_for()
        assert not p.locator('[data-mx-row],[data-oge-study-open]').count()
        assert not ledger(p)
        fits(p);p.close()
    p=student()
    visit(p,'/trainers/oge-written-practice.html')
    p.locator('script[src="/assets/oge-row-return.js"]').wait_for(state='attached')
    p.wait_for_timeout(180)
    p.click('#next');p.fill('#writing','Намечу равные углы.')
    title=p.inner_text('#title')
    p.reload();p.wait_for_function("document.querySelector('#writing').value.length>0")
    assert title==p.inner_text('#title') and p.input_value('#writing')=='Намечу равные углы.'
    assert not ledger(p)
    p.close()
    print('Tires, percentage table, plan, two protected tests, written work',flush=True)
def modes():
    # Obtain a valid historic record, not a malformed payload that the
    # original trainer would discard even if the bridge never ran.
    p=student()
    visit(p,'/trainers/oge-task6-fractions.html')
    p.fill('#ans','9821');p.press('#ans','Enter')
    record=p.evaluate("localStorage.getItem('mathExam.oge6.practice.v1')")
    assert json.loads(record)['v']==1
    p.close()
    old={k:'{"sentinel":123}' for k in ['mathExamCourseProgress.v1','mathExam.practicalVariant.apartments.v1','mathExam.oge20.practice.v1','mathExam.oge20.shownConditions.v1','oge21_prog','mathexam_ege_baza_progress_v2','mathexam_ege_baza_progress_v1','mathExam:book:practice:test','mathexam_base_diagnostic_v1_test','mathexam.ege-baza.path.v1']}
    old['mathExam.oge6.practice.v1']=record
    targets=[r for r in routes if r.startswith('/trainers/') and r.count('/')==2]
    targets+=[practical+'practice-1-5-apartments.html','/ege-profil/part-two/','/ege-baza/path/','/books/ege/profile.html']
    assert len(targets)==25
    for query in ['?board=1','?mode=teacher','?mode=exam','?room=local','?print=1','?embed=1']:
        p=student()
        p.add_init_script('for(const [k,v] of Object.entries('+json.dumps(old)+'))localStorage.setItem(k,v)')
        for route in targets:
            visit(p,route+query);p.wait_for_timeout(125)
            assert not p.evaluate('!!window.MathExamBridge?.enabled()||!!window.MathExamFirstDraw||!!document.querySelector("[data-mx-row],[data-oge-study-open],[data-mx-support]")'),p.url
            # Native trainers may append a task_start. Preserve every original
            # field and its value, including the complete real №6 record.
            lost=p.evaluate("""old=>Object.keys(old).filter(k=>{
              const current=JSON.parse(localStorage.getItem(k));
              return !current||Object.entries(JSON.parse(old[k])).some(([field,value])=>
                JSON.stringify(current[field])!==JSON.stringify(value));
            })""",old)
            assert not lost,(p.url,lost)
        p.close()
        print(query,len(targets),'guarded',flush=True)
def courses():
    p=student()
    files=[*sorted((root/'trainers/oge-basics').rglob('*.html'))]
    files.extend(root/s for s in ['trainers/oge-course/index.html','geometry-course/index.html','geometry-course/textbook/index.html','oge/skills/index.html','foundations/index.html'])
    for f in files:
        visit(p,'/'+f.relative_to(root).as_posix())
        p.wait_for_timeout(130)
        fits(p)
        assert len(p.inner_text('body').strip())>50,f
    p.close()
    print(len(files),'prerequisite pages at 360px')
def extras():
    p=student()
    visit(p,next(r for r in routes if r.startswith('/trainers/oge-task9-')))
    card=p.locator('[data-mx-row]').first.locator('..')
    card.locator('input:visible').first.fill('41')
    card.locator('button.minimal-hint').first.click()
    card.locator('input.ans.mini:visible').first.fill('12')
    card.locator('[data-mx-support]').first.click()
    p.locator('dialog[data-mx-study] button').first.click()
    p.wait_for_timeout(200)
    p.reload();p.locator('[data-mx-row]').first.wait_for()
    assert card.locator('input:visible').first.input_value()=='41'
    assert card.locator('input.ans.mini:visible').first.input_value()=='12'
    card.locator('input:visible').first.fill('-32')
    card.get_by_text('Проверить',exact=True).filter(visible=True).first.click()
    p.wait_for_timeout(120)
    assert ledger(p)[0].get('answer')=='correct' and ledger(p)[0]['method']=='assisted',ledger(p)
    p.close()
    p=student()
    route=next(r for r in routes if r.startswith('/trainers/oge-task11-'))
    visit(p,route+'?from=lessons')
    p.locator('[data-mx-row]').first.wait_for()
    p.click('#task11-more summary')
    p.click('button[data-m="m1"]')
    p.locator('#m1-opts button').first.wait_for()
    wrong=p.evaluate('M1.q.opts.findIndex(x=>!x.ok)')
    right=p.evaluate('M1.q.opts.findIndex(x=>x.ok)')
    p.locator('#m1-opts button').nth(wrong).click()
    assert p.inner_text('#m1-soft')=='Пока неверно. Попробуй исправить ответ.'
    assert not p.locator('#m1-hintbox').is_visible()
    p.click('#m1-hint');p.locator('#m1-opts button').nth(right).click()
    assert ledger(p)[0]['method']=='assisted' and ledger(p)[0]['answer']=='correct'
    assert p.url.endswith('?from=lessons')
    p.close()
    p=student()
    visit(p,next(r for r in routes if r.startswith('/trainers/oge-task22-')))
    p.locator('[data-mx-row]').first.wait_for()
    host=p.locator('[data-mx-row]').first.locator('xpath=preceding-sibling::*[1]')
    host.get_by_role('button',name='+ отдельное значение',exact=True).click()
    host.locator('.v-tog').first.click()
    host.locator('.v-num').first.fill('11');host.locator('.v-den').first.fill('17')
    host.get_by_role('button',name='+ промежуток',exact=True).click()
    host.locator('.ab-bracket').first.select_option('(')
    host.locator('.v-dec:visible').first.fill('1');host.locator('.v-dec:visible').last.fill('3')
    p.reload();p.locator('[data-mx-row]').first.wait_for()
    assert host.locator('.ab-row').count()==2
    assert host.locator('.v-num').first.input_value()=='11' and host.locator('.v-den').first.input_value()=='17'
    assert host.locator('.ab-bracket').first.input_value()=='('
    assert host.locator('.v-dec:visible').last.input_value()=='3'
    p.close()
    p=student()
    visit(p,next(r for r in routes if r.startswith('/trainers/oge-task8-')))
    card=p.locator('[data-mx-row]').first.locator('..')
    card.locator('input:visible').first.fill('1/0')
    card.get_by_text('Проверить',exact=True).filter(visible=True).last.click()
    assert 'Знаменатель не может' in card.inner_text() and not ledger(p),ledger(p)
    p.close()
    p=student()
    visit(p,'/trainers/task19-trainer.html')
    p.locator('[data-mx-support]').first.click()
    p.locator('[data-mx-study] button').first.click()
    p.wait_for_timeout(120)
    truth=p.evaluate('Task19Data.cards.find(c=>c.id===JSON.parse(localStorage.getItem("mathExam.task19.visualHints.v1")).current.id).truth')
    p.locator('#btnTrue' if truth else '#btnFalse').click()
    assert ledger(p)[0]['answer']=='correct' and ledger(p)[0]['method']=='assisted',ledger(p)
    p.close()
    p=student()
    visit(p,'/trainers/task19-trainer.html?card=reference-014')
    p.click('#hintToggle')
    p.locator('.t19-measure').press('Enter')
    pair=p.locator('#visualHost svg [data-geometry-group="opposite-A"]').first
    pair.focus()
    # Scrolling to the focused angle can put an unlabelled row under the pointer.
    p.locator('.t19-model-readout').dispatch_event('pointerover')
    assert p.locator('#visualHost .t19-linked-active[data-geometry-group="opposite-A"]').count()==6
    other=p.locator('#visualHost .t19-model-control[data-geometry-group="opposite-B"]').first
    other.dispatch_event('pointerover')
    assert p.locator('#visualHost .t19-linked-active[data-geometry-group="opposite-A"]').count()==6
    other.dispatch_event('pointermove',{'movementX':2})
    assert p.locator('#visualHost .t19-linked-active[data-geometry-group="opposite-B"]').count()==6
    p.locator('#hintToggle').focus()
    assert p.locator('#visualHost .t19-linked-active').count()==0
    p.close()
    print('Warm-up, invalid fraction, fractional graph and statement help')
def review():
    import subprocess
    assert subprocess.check_output(['git','hash-object','index.html'],cwd=root,text=True).strip()=='19d7e91d5f2f26dd5181b1c33ddc1f612dcd2d58'
    p=student()
    visit(p,'/docs/review-v2.html')
    assert p.locator('article').count()==p.locator('a.open').count()==6
    for a in p.locator('a').all():
        file=(root/a.get_attribute('href').split('#')[0].lstrip('/')).resolve()
        assert file.is_relative_to(root) and file.exists(),file
    for w in (320,360,768,1280):
        p.set_viewport_size({'width':w,'height':860})
        fits(p)
    for c in p.locator('input').all():c.check()
    assert p.inner_text('.track span')=='6 из 6' and not ledger(p)
    p.close()
    print('Original homepage, review links and six checkboxes')
if __name__=='__main__':
    with env['sync_playwright']() as pw:
        env['browser']=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for fn in [compact,modes,courses,review,extras]:
            if len(sys.argv)==1 or fn.__name__ in sys.argv[1:]:fn()
        env['browser'].close()
    assert not(env['errors'] or env['missing'] or warnings),(env['errors'][:2],env['missing'],warnings[:3])
