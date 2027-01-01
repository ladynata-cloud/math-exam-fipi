"""Run with the other #1029 book tests. No external network and no pupil data."""
import os
from fractions import Fraction
from playwright.sync_api import sync_playwright
from practice import server


def maths():
    for limit, result in [(120,(150,45,105)), (80,(100,30,70)), (100,(122,37,85))]:
        pairs = []
        for s in range(1,121):
            for k in range(1,181):
                blue = [x for x in range(1-limit,k+1) if x % 5 == 0]
                red = [x for x in range(1-limit,2*s+1) if x % 2 == 0]
                feasible = len(blue)>=s and blue[-1]==k and len(red)>=k and red[-1]==2*s
                assert feasible == (k % 5 == 0 and 5*s-limit<=k<=s+limit//2)
                if feasible:
                    assert len(set(blue[-s:]))==s and max(blue[-s:])==k
                    assert len(set(red[-k:]))==k and max(red[-k:])==2*s
                    pairs.append((s+k,s,k))
        assert max(pairs)==result and not any(k-s==90 for _,s,k in pairs)
        assert (6,1,5) in pairs and sum(t==result[0] for t,s,k in pairs)==1
    assert [36+24+6*n for n in range(1,5)] == [int(Fraction(n*90+(5-n)*60,5)) for n in range(1,5)]
    assert 240/(120/60+120/40)==48
    assert (75*2+90)/(2+1+1)==60 and (72*5-120)/3==80
    print('64800 card pairs, witnesses, changed bounds and speed models OK',flush=True)


def run(browser,site,width,blocked):
    ctx=browser.new_context(viewport={'width':width,'height':810},reduced_motion='reduce',
                            locale='ru-RU',service_workers='block')
    if blocked:
        ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('storage blocked')}})")
    p=ctx.new_page()
    errors=[]
    p.set_default_timeout(4200)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(site+'/') else r.abort())
    def fit():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(p.url,width)
    def at(name):
        return p.locator('#'+name)
    def try_answer(name,v):
        at(name).fill(str(v))
        at(name).press('Enter')
        fit()
    def choice(i,v):
        p.locator(f'button[data-q="{i}"][data-v="{v}"]').click()
        fit()
    def advance():
        assert at('next').is_enabled()
        at('next').click()
        fit()
    p.clock.install()
    p.goto(site+'/books/ege/profile-19.html')
    fit()
    choice(0,'7')
    assert at('next').is_disabled()
    choice(0,'14')
    advance()
    cards=p.locator('#pool button')
    assert at('blueValues').input_value()==at('blueCount').input_value()==''
    assert not p.locator('[data-stage="1"] .chip.b').count()
    at('blueCount').select_option('1')
    at('blueValues').fill('5')
    for i in range(4,9):
        cards.nth(i).press('Space')
        assert cards.nth(i).evaluate("e=>e===document.activeElement")
    at('checkBuild').click()
    assert at('next').is_enabled()
    cards.nth(8).click()
    assert at('next').is_disabled()
    cards.nth(8).click()
    at('checkBuild').click()
    advance()
    at('redSlider').press('Home')
    assert at('redCap').inner_text()=='61'
    choice(2,'eq')
    assert at('next').is_disabled()
    choice(2,'le')
    advance()
    at('overSlider').press('End')
    assert at('overGap').inner_text()=='30'
    choice(3,'gap')
    advance()
    at('blueSlider').press('Home')
    assert at('blueCap').inner_text()=='25'
    choice(4,'right')
    advance()
    at('graphSlider').press('End')
    assert at('graphN').inner_text()=='0'
    at('graphSlider').evaluate("e=>{e.value=45;e.dispatchEvent(new Event('input'))}")
    assert at('graphN').inner_text()=='1' and '105' in at('graphInfo').inner_text()
    try_answer('maxSInput',44)
    assert at('next').is_disabled()
    try_answer('maxSInput',45)
    advance()
    choice(6,'exact')
    assert at('next').is_disabled()
    def witness(step,*nums):
        for field,v in zip(('s','k','first','step','last'),nums,strict=True):
            at('rows'+str(step)).locator('[name="'+field+'"]').fill(str(v))
        fit()
    witness(6,45,105,-120,5,90)
    at('checkRows').click()
    assert at('next').is_disabled() and '−120' in at('f6').inner_text()
    witness(6,45,105,-115,5,90)
    at('checkRows').click()
    assert at('rows6').locator('.chip').count()==150
    assert at('maxValidation').is_visible()
    choice(6,'exact')
    advance()
    at('proofText').fill('Сначала ограничиваю число мест.')
    assert at('compareProof').is_disabled() and not at('proofSample').is_visible()
    first='Сначала считаю красные карточки. Их не больше s + 60. Синих не больше 24 + k/5. Совмещаю оценки, проверяю максимум на примере.'
    at('proofText').fill(first)
    at('compareProof').click()
    assert at('proofSample').is_visible()
    at('proofText').fill(first+' Исправляю.')
    at('compareProof').click()
    assert at('firstProofView').text_content()==first
    try_answer('transferInput',100)
    assert at('next').is_disabled()
    witness(7,30,70,-75,5,60)
    try_answer('transferInput',101)
    assert at('next').is_disabled()
    try_answer('transferInput',100)
    assert at('transferSolution').is_visible()
    at('transferInput').fill('10')
    assert at('next').is_disabled() and not at('transferSolution').is_visible()
    try_answer('transferInput',100)
    assert '8 из 9' in at('progressCount').inner_text()
    if not blocked:
        p.reload()
        assert at('transferInput').input_value()=='100' and at('proofText').input_value().startswith('Сначала')
    else:
        assert at('storageNote').is_visible()
    advance()
    assert not at('revisitInput').is_visible()
    if not blocked:
        key='mathexam-ege19-cards-lab-v2'
        persisted=p.evaluate('key=>JSON.parse(localStorage.getItem(key))',key)
        assert persisted['firstProofSnapshot']==first and persisted['assistedSteps']['1']
        assert persisted['stepErrors']['1']==1 and persisted['revisitDueAt']
        p.clock.fast_forward(72*3600*1000+60000)
    else:
        at('early').click()
    assert at('revisitInput').is_visible()
    try_answer('revisitInput',122)
    assert at('next').is_disabled()
    witness(8,37,85,-95,5,74)
    try_answer('revisitInput',122)
    assert at('next').is_enabled() and '9 из 9' in at('progressCount').inner_text()
    p.goto(site+'/books/ege/base-20.html')
    for i,(bad,good) in enumerate([(75,360),(75,72),(75,78),(50,48),(80,60),(72,80)]):
        assert str(i+1) in at('counter').inner_text()
        if i==2:
            try_answer('answer',78)
            assert at('next').is_disabled()
            at('fast').press('ArrowRight')
        try_answer('answer',bad)
        assert not at('why').is_visible()
        if i==1:
            at('help').locator('summary').click()
            assert at('answer').input_value()=='75'
        try_answer('answer',str(good)+',0')
        assert at('why').is_visible()
        if i==1:
            at('even').click()
            assert p.locator('#graph .band').all_text_contents()==['72 км']*5
            assert 'подсказкой' in at('reply').inner_text()
        if i<5:advance()
    assert at('end').is_visible() and '6 из 6' in at('score').inner_text()
    if not blocked:
        p.reload()
        assert at('end').is_visible()
    else:
        assert at('noSave').is_visible()
    at('answer').fill('')
    assert not at('end').is_visible()
    at('answer').press('Enter')
    assert 'Введи' in at('reply').inner_text()
    assert not errors,errors
    ctx.close()
    print(width, 'blocked' if blocked else 'storage','both labs OK',flush=True)


if __name__=='__main__':
    maths()
    with server() as site, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for w in [320,360,390,768,1280]:
            run(browser,site,w,False)
        run(browser,site,360,True)
        browser.close()
