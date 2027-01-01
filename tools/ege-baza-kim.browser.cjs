'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='https://mathexam.space';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{
    const page=await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      const file=path.resolve(root,'.'+url.pathname,url.pathname.endsWith('/')?'index.html':'');
      if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)){
        errors.push('Unexpected request '+url);
        return route.abort();
      }
      return route.fulfill({path:file});
    });
    const read=key=>page.evaluate(key=>EgeProgress.read()[key],key);
    const $=selector=>page.locator(selector);
    const click=selector=>$(selector).click();
    const open=slug=>page.goto(origin+'/ege-baza/'+slug);
    const shot=async name=>{
      const dir=process.env.EGE_KIM_SHOTS;
      if(!dir)return;
      fs.mkdirSync(dir,{recursive:true});
      await page.screenshot({path:path.join(dir,name+'.png')});
    };
    const fit=async label=>{
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label);
    };
    for(const size of [[320,700],[390,700],[390,866],[1280,900]]){
      await page.setViewportSize({width:size[0],height:size[1]});
      for(const route of ['kim/?task=2','kim/?task=18','contrast-7/','contrast-7/?mode=audit','contrast-7/?mode=match','contrast-7/?mode=match&n=2','contrast-7/?mode=class']){
        await open(route);
        await fit(route+' '+size);
        assert.equal(await $('input').count(),0);
        if(size[0]===390&&!route.includes('class'))assert((await $('[data-check]').boundingBox()).y+40<=size[1],route);
        if(route==='contrast-7/')await shot('pairs-'+size[0]+'-'+size[1]);
      }
    }
    await page.setViewportSize({width:390,height:700});
    await open('kim/?task=18');
    const current=()=>read('kim-18-log-0');
    assert.equal((await current()).status,'viewed');
    await click('[data-check]');
    assert.equal((await current()).attemptsCount,0);
    await click('[data-sheet]');
    await $('.ks-cards h3').first().waitFor();
    assert((await $('dialog').boundingBox()).height<=700*.64+.5);
    await shot('sheet-390');
    for(const section of ['plane','solid','graphs','equations','trig','squares']){
      await click('[data-ks="'+section+'"]');
      await fit('lookup '+section);
      if(section==='graphs')assert.match(await $('.ks-cards').innerText(),/f′/);
    }
    await click('[data-decade="7"]');
    assert.match(await $('.ks-results').innerText(),/73² = 5329/);
    await page.keyboard.press('Escape');
    assert.equal((await current()).usedRefSheet,true);
    const code=async expected=>{
      const order=await $('[data-option]').evaluateAll(bs=>bs.map(b=>b.lastChild.textContent.trim()));
      return expected.map(s=>{assert(order.includes(s),s);return order.indexOf(s)+1;}).join('');
    };
    const enter=async s=>{
      await click('[data-slot="0"]');
      for(let i=0;i<s.length;i++) {
        if(i)await click('[data-slot="'+i+'"]');
        await click('[data-'+(i%2?'digit':'option')+'="'+s[i]+'"]');
      }
      await click('[data-check]');
    };
    const answers=['(4; +∞)','(0; 4)','(0; 2)','(0,5; +∞)'];
    const first=await code(answers);
    await enter(first);
    assert.equal((await current()).status,'solved_independent');
    assert.equal((await current()).attemptsCount,1);
    await open('kim/?task=18&format=4x4');
    await click('[data-check]');
    assert.equal((await current()).status,'solved_independent');
    const second=await code(answers);
    await enter(second[1]+second[0]+second.slice(2));
    assert.equal(await $('[data-anchor]').count(),0);
    assert.match(await $('#reply').innerText(),/Верно 2 из 4. А/);
    await shot('feedback-390');
    await enter(second);
    assert.equal(await $('[data-anchor]').count(),3);
    await click('[data-anchor="minus"]');
    assert.equal((await current()).reason,'elimination_caught');
    assert.equal((await current()).status,'needs_review');
    await click('[data-next]');
    const third=await code(['(8; +∞)','(0; 8)','(0; 4)','(0,5; +∞)']);
    await click('[data-hint]');
    await $('dialog').getByText('logₐ a = 1',{exact:true}).click();
    assert.match(await $('dialog [role=status]').innerText(),/степень/);
    await $('dialog').getByText('a⁻ⁿ = 1/aⁿ',{exact:true}).click();
    await $('dialog').getByText('Проверить следующий шаг').click();
    await $('dialog').getByText('Убывает при x > 0').click();
    await $('dialog').getByText('Вернуться к задаче').click();
    await enter(third);
    await click('[data-anchor="base"]');
    assert.equal((await read('kim-18-log-1')).status,'solved_with_hint');
    await open('kim/?task=2');
    await click('[data-solve]');
    const before=await code(['5 мл','12 м','1 ч 30 мин','48 г']);
    await click('#reply [data-new]');
    const after=await code(['5 мл','12 м','1 ч 30 мин','75 г']);
    assert.notEqual(before,after);
    await enter(after);
    assert.equal((await read('kim-2-units-1')).status,'solved_independent');
    await open('contrast-7/');
    await click('[data-check]');
    const pair=()=>read('pair-7-0-0');
    assert.equal((await pair()).attemptsCount,0);
    for(const row of [0,1])for(const tag of 'БВЕ')await click('[data-select="'+row+tag+'"]');
    await click('[data-check]');
    assert.match(await $('#reply').innerText(),/высоту/);
    assert.equal((await pair()).status,'needs_review');
    await click('[data-hint]');
    await $('[data-point="А"]').press('Enter');
    assert.equal(await $('[marker-end]').count(),1);
    await shot('lens-390');
    // Replace visible labels only. A mid-attempt language change must preserve
    // the diagram, choices, selected letters, assistance state and checking.
    const graph=await $('.graph').innerHTML();
    await page.evaluate(()=>{
      document.querySelectorAll('[data-row]').forEach(b=>b.textContent='Выберите точки, удовлетворяющие этому условию '+b.dataset.row);
      document.querySelector('[data-check]').textContent='Проверить оба ответа';
    });
    await fit('alternate labels');
    assert.equal(await $('.graph').innerHTML(),graph);
    assert.equal(await $('.points [aria-pressed=true]').count(),6);
    for(const tag of 'ВЕАД')await click('[data-select="1'+tag+'"]');
    await click('[data-check]');
    assert.equal((await pair()).status,'solved_with_hint');
    assert.equal((await pair()).attemptsCount,2);
    await open('contrast-7/?mode=match&n=2');
    await enter(await code(['2,2','−0,4','−1,8','0,7']));
    assert.equal((await read('match-7-1-0')).status,'solved_independent');
    await open('contrast-7/?mode=audit');
    await click('[data-choice="tangent"]');
    await click('[data-check]');
    assert.equal((await read('audit-7-0')).status,'solved_independent');
    const local=()=>page.evaluate(()=>JSON.stringify(localStorage));
    const saved=await local();
    await open('contrast-7/?mode=class&exercise=match&n=2&c=ignore');
    await enter(await code(['2,2','−0,4','−1,8','0,7']));
    await click('footer summary');
    assert.equal(await $('#share svg').count(),1);
    const publicLink=new URL(await $('[data-class-link]').getAttribute('href'));
    assert.equal(publicLink.origin,origin);
    assert.deepEqual(Object.fromEntries(publicLink.searchParams),{mode:'class',exercise:'match',n:'2'});
    assert(await $('header').isHidden());
    assert.equal(await local(),saved);
    assert.deepEqual(errors,[]);
    console.log('EGE_BAZA_KIM_OK');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
