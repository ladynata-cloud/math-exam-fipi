'use strict';
// Headless, repository files only. Keys and replies are verified independently
// when authoring content. Here we check every mapping and real DOM transition.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const nav=require('../assets/assistant/navigator-data.js');
const root=path.resolve(__dirname,'..');
const origin='https://mathexam.space';
const lengths={5:38,6:47,7:29,8:24,9:26,11:97};
const target=(g,t)=>g===11?'/school/nikolsky11/#u'+t.code.replace('*',''):'/school/merzlyak/#g'+g+'/p'+t.n;
async function create(browser,width) {
  const context=await browser.newContext({viewport:{width,height:850}});
  const page=await context.newPage();
  page.setDefaultTimeout(18000);
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin)return route.abort();
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  return page;
}
async function sweep(browser,width) {
  const page=await create(browser,width);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let steps=0;
  for(const g of [5,6,7,8,9,11]) {
    const senior=g===11;
    const base=origin+(senior?'/school/nikolsky11/':'/school/merzlyak/#g'+g);
    await page.goto(base);
    await page.locator('#find').waitFor();
    await page.waitForFunction(g=>document.title.includes(g+' класс'),g);
    const list=await page.evaluate(g=>(window.MathExamNikolsky||window.MathExamMerzlyak)[g].topics.map(({n,code,page,chapter})=>({n,code,page,chapter})),g);
    assert.equal(list.length,lengths[g]);
    assert.equal(await page.locator('.entry').count(),lengths[g]);
    assert.equal(await page.locator('#lab svg').count(),1);
    if(senior) {
      assert.equal(list.filter(t=>t.code.includes('*')).length,46);
      await page.locator('#basic').check();
      assert.equal(await page.locator('.entry').count(),51);
      assert.equal(await page.locator('.entry').filter({hasText:'*'}).count(),0);
      await page.locator('#basic').uncheck();
    }
    if(width===320)for(const [i,t] of list.entries()) {
      assert.equal(t.n,i+1);
      assert(t.page>(list[i-1]?.page||0));
      const criteria=[senior?'пункт '+t.code:'§ '+t.n,'стр. '+t.page];
      for(const term of criteria) {
        const text=(senior?'Никольский ':'Мерзляк ')+g+' класс '+term;
        assert.equal(nav.respond({text,pathname:'/'}).links[0]?.url,target(g,t),text);
      }
    }
    const count=await page.evaluate(g=>{
      const $=s=>document.querySelector(s);
      const topics=(window.MathExamNikolsky||window.MathExamMerzlyak)[g].topics;
      const ok=(flag,n,label)=>{if(!flag)throw Error([g,n,label].join(' / '));};
      const fits=()=>document.documentElement.scrollWidth<=innerWidth+1;
      const test=(q)=>{const input=$('#answer');input.value=String(q).replace('.',',');input.form.requestSubmit();};
      const setFind=value=>{$('#find').value=value;$('#find').dispatchEvent(new Event('input'));};
      const urls=topics.map(t=>{
        ok(t.chapter>0&&t.steps.length===3,t.n,'topic');
        setFind('стр. '+t.page);
        ok(document.querySelectorAll('.entry').length===1 && $('.entry').id==='p'+t.n,t.n,'page');
        setFind(t.code||'§ '+t.n);
        ok(document.querySelectorAll('.entry').length===1 && $('.entry').id==='p'+t.n,t.n,'number');
        return $('.entry').href;
      });
      let checked=0;
      for(const t of topics) {
        history.replaceState(null,'',urls[t.n-1]);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        ok($('main h1').textContent.includes(t.title)&&fits(),t.n,'topic layout');
        ok($('#worksheet').querySelectorAll('section').length===3,t.n,'print');
        if(!$('#lab').hidden) {
          const range=$('#lab input');
          for(const k of [range.min,range.max]){
            range.value=k;range.dispatchEvent(new Event('input'));
            ok($('#lab output').textContent.length&&fits()&&!/undefined|NaN/.test($('#lab').innerHTML),t.n,'model');
          }
        }
        for(const [i,s] of t.steps.entries()) {
          const [question,answer,hint,explanation,wrong,diagnosis]=s;
          const check=(flag,label)=>ok(flag,t.n+'.'+(i+1),label);
          check(s.length===6 && [question,hint,explanation,diagnosis].every(v=>typeof v==='string'&&v.length>7),'content');
          check(answer!==wrong&&Number.isFinite(answer)&&Number.isFinite(wrong),'numbers');
          check($('#question').textContent===question,'prompt');
          test('0/0');check($('#answer').getAttribute('aria-invalid')==='true'&&!$('#next'),'invalid');
          test(wrong);
          check($('#feedback').textContent===diagnosis&&!$('#next')&&fits(),'typical error');
          $('#hint').click();check(!$('#tip').hidden&&$('#tip').textContent===hint&&fits(),'hint');
          test(answer);check($('#feedback.right')?.textContent.endsWith(explanation)&&fits(),'explanation');
          $('#next').click();checked++;
        }
        ok($('#repeat')&&fits(),t.n,'finish');
      }
      return checked;
    },g);
    assert.equal(count,lengths[g]*3);
    steps+=count;
    console.log('TOPIC_STEPS_OK',width,g,count);
  }
  assert.deepEqual(errors,[]);
  await page.context().close();
  return steps;
}
async function journeys(browser) {
  const p=await create(browser,390);
  const base=origin+'/school/merzlyak/';
  await p.goto(base+'#g5');
  await p.locator('#find').fill('проценты');
  await p.locator('#p37').click();
  await p.locator('#hint').click();
  await p.locator('#answer').fill('1/0');await p.locator('#answer').press('Enter');
  await p.locator('#answer[aria-invalid=true]').waitFor();
  await p.locator('.neighbors a[href="#g5"]').click();
  await p.locator('#p37').waitFor();
  assert.equal(await p.locator('#find').inputValue(),'проценты');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'p37');
  const t='mathexam.merzlyak.2022.v1.7.2';
  await p.goto(base+'#g7/p2');
  await p.locator('#answer').waitFor();
  const second=await p.context().newPage();
  await second.goto(base+'#g7/p2');
  const solve=(advance=true)=>{
    const i=document.querySelectorAll('.steps .passed').length,input=document.querySelector('#answer');
    input.value=String(window.MathExamMerzlyak[7].topics[1].steps[i][1]);
    input.form.requestSubmit();
    if(advance)document.querySelector('#next').click();
  };
  await p.evaluate(solve);await p.reload();await p.locator('#answer').waitFor();
  assert.equal(await p.locator('.passed').count(),1);
  await p.evaluate(solve);await p.evaluate(solve);
  const state=async()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),t);
  const completed=await state();
  // Submit a correct answer from the old step without an intervening input event.
  await second.evaluate(solve,false);
  assert.match(await second.locator('#feedback').innerText(),/другой вкладке/);
  assert.equal(await second.locator('#next').count(),0);
  assert.deepEqual(await state(),completed);
  await second.locator('#draft-reload').press('Enter');
  assert.equal(await second.locator('.passed').count(),3);
  assert(await second.locator('#repeat').isVisible());
  assert.equal(await second.locator('#work').innerText(),await p.locator('#work').innerText());
  assert.deepEqual(await state(),completed);
  assert.equal((await state()).solved,3);
  assert.equal((await state()).first,'clean');
  await p.locator('#repeat').click();
  assert.equal((await state()).first,'clean');
  assert((await state()).done);
  await p.emulateMedia({media:'print'});
  assert(await p.locator('#worksheet').isVisible());
  assert(!await p.locator('main').isVisible());
  await p.emulateMedia({media:'screen'});
  await p.goto(origin+'/school/nikolsky11/');
  await p.locator('#basic').check();
  await p.locator('#p6').click();
  await p.locator('a[href="#u2.1"]').first().waitFor();
  await p.reload();
  assert.equal(await p.locator('.neighbors a').last().getAttribute('href'),'#u2.1');
  await p.locator('.neighbors a[href="#contents"]').click();
  await p.locator('#basic').waitFor();
  assert(await p.locator('#basic').isChecked());
  assert.equal(await p.locator('.entry').count(),51);
  await p.goto(origin+'/school/nikolsky11/#u11.4');
  await p.locator('#answer').fill('25');
  await p.locator('#answer').press('Enter');
  await p.locator('#feedback.right').waitFor();
  await p.locator('.neighbors a[href="#contents"]').click();
  await p.locator('#basic').waitFor();
  assert(!await p.locator('#basic').isChecked());
  await p.goto(origin+'/trainers/');
  await p.locator('#chips [data-filter="По учебникам"]').click();
  for(const [query,href] of [['Мерзляк 5','#g5'],['Мерзляк 7','#g7'],['Мерзляк 8 алгебра','#g8'],['Мерзляк 9 2022','#g9'],['Никольский 11','/school/nikolsky11/']]){
    await p.locator('#search').fill(query);
    await p.locator('[data-lesson] a[href$="'+href+'"]').first().waitFor();
  }
  await p.locator('#search').fill('Мерзляк 6 проценты');
  await p.locator('.mx-picks a[href$="#g6/p21"]').waitFor();
  await p.locator('#search').fill('Никольский 11 пункт 6.1');
  await p.locator('.mx-picks a[href$="#u6.1"]').waitFor();
  await p.context().close();
  const limited=await create(browser,320);
  await limited.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};});
  await limited.goto(base+'#g7/p2');
  await limited.evaluate(solve);
  await limited.locator('.neighbors a[href="#g7"]').click();
  await limited.locator('#p2').click();
  await limited.locator('.passed').first().waitFor();
  assert.equal(await limited.locator('.passed').count(),1);
  await limited.context().close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  try{
    for(const width of [320,1240])assert.equal(await sweep(browser,width),783);
    await journeys(browser);
    console.log('MERZLYAK_SCHOOL_OK · 261 topics · 522 direct queries · 783 steps at each width · resume, retry, stale tab, print, denied storage');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
