"""Run with the other #1029 book tests. No external network and no pupil data."""
import os
from fractions import Fraction
from playwright.sync_api import sync_playwright
from practice import server


PROOF='Сначала считаю красные карточки. Их не больше s + 60. Синих не больше 24 + k/5. Совмещаю оценки, проверяю максимум на примере.'


def scoring(browser,site):
    for mode in ('clean','hint','mistake','skip','no-proof','early','early-open','early-hint'):
        p=browser.new_page(locale='ru-RU',reduced_motion='reduce',service_workers='block')
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(site+'/') else r.abort())
        p.set_default_timeout(4200)
        p.clock.install()
        p.goto(site+'/books/ege/profile-19.html')
        def score():
            return p.evaluate('ProfileStore.get(19)')
        # A clean score from another trainer must not turn assisted work here into a pass.
        early=mode.startswith('early')
        clean=mode in ('clean','early','early-open')
        if not clean:
            p.evaluate("""ProfileStore.record(19,{source:'studio',id:'other',stage:'solo',
                         difficulty:'exam',correct:true,assisted:false})""")
        p.evaluate("""mode=>{
            const click=selector=>document.querySelector(selector).click();
            const enter=(selector,v)=>{
                const el=document.querySelector(selector);
                el.value=v; el.dispatchEvent(new Event('input'));
            };
            if(mode==='mistake')click('[data-q="0"][data-v="7"]');
            if(mode!=='skip')click('[data-q="0"][data-v="14"]');
            enter('#smallS',1);enter('#blueValues input',5);
            for(let i=4;i<9;i++)document.querySelector('#pool').children[i].click();
            click('#checkBuild');
            for(const [n,v] of [[2,'le'],[3,'gap'],[4,'right']])
                click('[data-q="'+n+'"][data-v="'+v+'"]');
            enter('#maxSInput',45);click('#checkMaxS');
            window.build=(n,values)=>['s','first','step','max'].forEach((field,i)=>
                enter('#'+field+n,values[i]));
            build(6,[45,-115,5,90]);click('#buildButton6');click('[data-q="6"][data-v="exact"]');
            if(mode==='hint'||mode==='early-hint')click('[data-stage="6"] details.hint summary');
            click('#progress button:nth-child(8)');
        }""",mode)
        assert score()['cleanSolves']==int(not clean)
        p.locator('#proofText').fill('Синие и красные карточки можно рассматривать по отдельности. У красных есть максимум. Теперь попробуем построить пример.')
        assert p.locator('#compareProof').is_disabled()
        if mode!='no-proof':
            p.locator('#proofText').fill(PROOF)
        p.evaluate('build(7,[30,-75,5,60])')
        p.locator('#transferInput').fill('100')
        p.locator('#checkTransfer').click()
        assert p.locator('#transferSolution').is_visible()
        assert not p.locator('#sample').is_visible()
        assert score()['cleanSolves']==1 and score()['transferPassedClean']==clean,(mode,score())
        if mode=='skip':
            assert not p.evaluate("ProfileStore.load('lab').revisitDueAt")
            p.locator('#progress button').first.click()
            p.locator('[data-q="0"][data-v="14"]').click()
            p.locator('#progress button').nth(7).click()
        if mode=='no-proof':
            p.locator('#proofText').fill(PROOF)
            p.locator('#compareProof').click()
        if not clean:
            assert 'С опорой' in p.locator('#support').inner_text()
            assert score()['assistedSolves'] and not score()['transferPassedClean']
            # Even a transfer passed elsewhere cannot make this lab's delayed attempt clean.
            p.evaluate("""ProfileStore.record(19,{source:'studio',id:'other-transfer',stage:'transfer',
                         difficulty:'exam',correct:true,assisted:false})""")
            assert score()['transferPassedClean']
        assert p.evaluate("!!ProfileStore.load('lab').revisitDueAt")
        p.locator('#next').click()
        if early:
            p.locator('#early').click()
        else:
            p.clock.fast_forward(72*3600*1000+60000)
        p.evaluate('build(8,[37,-95,5,74])')
        p.locator('#total8').fill('122')
        p.locator('#buildButton8').click()
        assert p.locator('#next').is_enabled()
        assert (score()['status']=='mastered')==(mode=='clean'),(mode,score())
        assert ('Самостоятельно' in p.locator('#support').inner_text())==(mode=='clean')
        if early:
            fields={'total8':'122','s8':'37','first8':'-95','step8':'5','max8':'74'}
            p.locator('#repeatSolution summary').click()
            p.locator('#repeat details.hint summary').click()
            if mode!='early-open':
                p.reload()
                assert p.locator('#total8').input_value()=='122'
            p.clock.fast_forward(72*3600*1000+60000)
            if mode=='early-open':
                assert 'Начать повтор' in p.locator('#early').inner_text()
                p.locator('#early').click()
            else:
                p.reload()
            assert p.locator('#next').is_disabled()
            assert p.locator('#repeatSolution').is_hidden() and not p.locator('#repeat details[open]').count()
            assert not p.locator('#line8 span').count()
            assert all(p.locator('#'+id).input_value()=='' for id in fields)
            saved=p.evaluate("ProfileStore.load('lab')")
            assert not saved['earlyRevisit'] and '9' not in saved['assistedSteps']
            assert saved['earlyWork']['done'] and saved['earlyWork']['errors']>=2
            assert saved['earlyWork']['rows']=={key[:-1]:value for key,value in fields.items()}
            assert (not saved['assistedSteps'])==clean and not score()['revisitPassedClean']
            p.reload()
            for id,value in fields.items():
                p.locator('#'+id).fill(value)
            p.locator('#buildButton8').click()
            p.locator('#repeatSolution summary').click()
            assert '122' in p.locator('#earlyValues').inner_text()
            assert (score()['status']=='mastered')==clean,(mode,score())
            assert ('Самостоятельно' in p.locator('#support').inner_text())==clean
            assert len([v for v in score()['recent'] if v['id'].startswith('lab:revisit:')])==2
        p.close()
    print('Proof, transfer and delayed credit OK',flush=True)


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
    p.goto(site+'/books/ege/profile-19.html')
    fit()
    choice(0,'7')
    assert at('next').is_disabled()
    choice(0,'14')
    advance()
    cards=p.locator('#pool button')
    assert not p.locator('#blueValues input').count()
    at('smallS').fill('1')
    p.locator('#blueValues input').fill('5')
    for i in range(4,9):
        cards.nth(i).press('Space')
        assert cards.nth(i).evaluate("e=>e===document.activeElement")
    at('checkBuild').click()
    assert at('next').is_enabled()
    cards.nth(6).click()
    assert at('next').is_disabled()
    cards.nth(6).click()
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
    for name,value in [('s6','45'),('first6','-120'),('step6','5'),('max6','90')]:
        at(name).fill(value)
    at('buildButton6').click()
    assert at('maxValidation').is_hidden() and p.locator('#line6 .invalid').count()
    at('first6').fill('-115')
    at('buildButton6').click()
    assert p.locator('#line6 span').count()==150
    fit()
    assert at('maxValidation').is_visible()
    choice(6,'exact')
    advance()
    at('proofText').fill('Сначала ограничиваю число мест.')
    assert at('compareProof').is_disabled() and not at('sample').is_visible()
    proof='Сначала ограничиваю число мест. Красных не больше s + 60 с учётом нуля, синих не более 24 + k/5. Отсюда s ≤ 45, k ≤ 105 и всего не более 150 карточек.'
    at('proofText').fill(proof)
    at('compareProof').click()
    assert at('sample').is_visible()
    at('proofText').fill(proof+' Сохраняю правку.')
    at('compareProof').click()
    assert at('firstProof').text_content()==proof
    try_answer('transferInput',101)
    assert at('next').is_disabled()
    try_answer('transferInput',100)
    assert at('next').is_disabled() and not at('transferSolution').is_visible()
    for name,value in [('s7','30'),('first7','-80'),('step7','5'),('max7','60')]:
        at(name).fill(value)
    at('checkTransfer').click()
    assert at('next').is_disabled() and p.locator('#line7 .invalid').count()
    at('first7').fill('-75')
    try_answer('transferInput',100)
    assert at('transferSolution').is_visible() and p.locator('#line7 span').count()==100
    at('transferInput').fill('10')
    assert at('next').is_disabled() and not at('transferSolution').is_visible()
    try_answer('transferInput',100)
    assert '8 из 9' in at('progressCount').inner_text()
    if not blocked:
        p.reload()
        assert at('first7').input_value()=='-75' and p.locator('#line7 span').count()==100
        assert at('transferInput').input_value()=='100' and at('proofText').input_value().startswith('Сначала')
    else:
        assert at('storageNote').is_visible()
    advance()
    assert at('repeat').is_hidden() and at('countdown').is_visible()
    at('early').click()
    for name,value in [('total8','122'),('s8','37'),('first8','-95'),('step8','5'),('max8','74')]:
        at(name).fill(value)
    at('buildButton8').click()
    assert p.locator('#line8 span').count()==122 and at('next').is_enabled()
    assert '9 из 9' in at('progressCount').inner_text() and 'опорой' in at('support').inner_text()
    fit()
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
        scoring(browser,site)
        for w in [320,360,390,768,1280]:
            run(browser,site,w,False)
        run(browser,site,360,True)
        browser.close()
