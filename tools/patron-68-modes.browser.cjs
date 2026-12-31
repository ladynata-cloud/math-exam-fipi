'use strict';
// node tools/patron-68-modes.browser.cjs — local files, disposable Chromium contexts.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),origin='https://mathexam.space';
const space='/ege-profil/space-methods/#';
const errors=[];
async function enter(browser,url){
  const p=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
    if(u.origin!==origin||!f.startsWith(root+path.sep)||r.request().method()!=='GET'||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return r.abort();
    return r.fulfill({path:f});
  });
  await p.goto(origin+url);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  return p;
}
async function written(browser,mode){
  const p=await enter(browser,'/books/ege/second-try.html#p13');
  if(mode==='steps'){
    await p.fill('#stepAnswer','−1/2');
    await p.click('#guided [type=submit]');
  }
  if(mode==='hint')await p.getByText('Подсказка к шагу',{exact:true}).first().click();
  await p.click('#solo');
  await p.reload();
  const tag={steps:'После тренировки',hint:'Верно с помощью',solo:'Сразу верно'}[mode];
  for(const j of [2,0,1]){
    await p.locator('#tabs button').nth(j).click();
    const idx=await p.evaluate(()=>{
      const rows=[...document.querySelectorAll('#panel .pick span')].slice(0,-1).map(e=>e.textContent);
      return JSON.parse(document.querySelector('#data').textContent).p13.items.find(q=>JSON.stringify(rows)===JSON.stringify(q.lines)).find;
    });
    await p.click('#panel .pick[value="'+idx+'"]');
    assert.equal(await p.locator('#tabs button span').nth(j).innerText(),tag);
    assert.equal(await p.locator('#againWritten').count(),j===1?1:0);
  }
  await p.reload();
  await p.click('#againWritten');
  await p.reload();
  assert.equal(await p.locator('#panel .solution').count(),0);
  assert(await p.evaluate(()=>Object.values(JSON.parse(sessionStorage['mathexam:book:second:v1:p13'])).filter(v=>v?.repeat===true&&!v.attempt).length===3));
  await p.close();
}
(async()=>{
  const opts=process.env.LOCAL_CHROMIUM?{executablePath:process.env.LOCAL_CHROMIUM}:{};
  const browser=await chromium.launch(opts);
  try{
    for(const mode of ['steps','solo','hint'])await written(browser,mode);
    let p=await enter(browser,space+'route/1');
    await p.click('[data-ans="1"]');
    for(const value of ['','1/0','999']){
      await p.fill('#r14-second input',value);
      await p.click('#r14-second [type=submit]');
      assert(await p.locator('#r14-after.notice').isVisible());
    }
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage['me.space14.v1.routeChecks'])[0].misses),1);
    await p.close();
    p=await enter(browser,space+'exam/b2601');
    await p.fill('[name=partA]','Доказательство для проверки формы');
    await p.fill('[name=partB]','Расчёт для проверки формы');
    await p.fill('[name=number14]','999');
    await p.click('#full14 [type=submit]');
    assert(await p.innerText('#verdict14'));
    await p.locator('[data-symbol14]').first().click();
    assert.equal(await p.innerText('#verdict14'),'');
    await p.fill('[name=number14]','27√3');
    await p.click('#full14 [type=submit]');
    await p.click('#sign14');
    assert(await p.innerText('#missing14'));
    for(const box of await p.locator('[data-criterion]').all())await box.check();
    assert.equal(await p.innerText('#missing14'),'');
    await p.click('#sign14');
    assert(await p.locator('#compare14 [data-act=export]').isVisible());
    await p.close();
    p=await enter(browser,'/ege-baza/path/index.html?guide=steps#lesson=practice-units-match');
    const tasks=await p.evaluate(()=>Array.from({length:9},(_,i)=>PathData.unitsMatchPractice(i+1)));
    assert.equal(new Set(tasks.map(t=>t.labels.slice().sort().join('|'))).size,3);
    for(const t of tasks){
      assert.equal(t.answer.split('').sort().join(''),'1234');
      assert.equal(t.labels.length,4);
      assert.equal(t.params.unitHints.length,4);
    }
    await p.close();
    p=await enter(browser,'/trainers/oge-1-5-trainers/practice-1-5-tariffs.html');
    await p.locator('.pv-controls button').first().click();
    await p.locator('.pv-calculation').first().fill('123');
    await p.reload();
    assert.equal(await p.locator('.pv-calculation').first().inputValue(),'123');
    await p.close();
    assert.deepEqual(errors,[]);
    console.log('PASS • B02, O02, P13, P14 • no external calls');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
