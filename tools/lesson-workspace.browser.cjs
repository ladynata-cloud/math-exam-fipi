'use strict';
// Serve the repository root at BASE_URL. Optional SHOTS directory receives
// synthetic attempts only. No account, board server or remote analytics needed.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {mkdirSync} = require('node:fs');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const host = process.env.BASE_URL || 'http://127.0.0.1:8052';
const shots = process.env.SHOTS;
const oge = '/trainers/oge-task15-triangles.html?seed=42';
const v5 = '/school/index.html?course=vilenkin5';
const lesson = '#lesson/v5f-division-column';
const errors = [];
const desktop = {width:1366,height:768};
const mobile = {width:390,height:844};
const scene = page => page.evaluate(()=>Vilenkin5Quality.getState().scene);
const layout = page => page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const next = '#task-panel [data-cmd=next]';
const mode = name => '[data-cmd=mode][data-value='+name+']';
const checkScene = page => page.evaluate(()=>{
  const s=Vilenkin5Quality.getState().scene;
  const {total,divisor}=WorkshopMath.generate(s.id,s.seed).data;
  return {total,divisor,answer:total/divisor,index:s.checkIndex};
});
async function shot(p,name) {
  if (!shots) return;
  mkdirSync(shots,{recursive:true});
  await p.screenshot({path:join(shots,name+'.png'),animations:'disabled'});
}
async function open(browser,url) {
  const p = await browser.newPage({viewport:desktop});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>{console.error(e);errors.push(String(e));});
  await p.route('**/*',r=>r.request().url().startsWith(host+'/') ? r.continue() : r.abort());
  await p.goto(host+url);
  await p.waitForSelector('[data-lesson-workspace]');
  return p;
}
async function answer(p,field,value) {
  await p.fill(field,String(value));
  await p.press(field,'Enter');
}
async function screens(p,name,field) {
  for (const vp of [desktop,mobile,{width:320,height:720},{width:768,height:1024}]) {
    await p.setViewportSize(vp);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    assert.ok((await layout(p))<=1,'first screen width '+vp.width);
    const box=await p.locator(field).boundingBox();
    console.log(name,vp.width,'answer y/bottom',Math.round(box.y),Math.round(box.y+box.height));
    assert.ok(box.y>0 && box.y+box.height<=vp.height);
    assert.equal(await p.evaluate(()=>scrollY),0);
    if(name==='oge') {
      const book=p.locator('[data-oge-reader-path="02"]');
      const course=await book.locator('a.full').boundingBox();
      assert(course && course.y>=0 && course.y+course.height<=740 && course.height>=44);
      await book.locator('button').press('Enter');
      assert(await book.locator('a[href="/books/oge-practice/?edition=75&t=02&p=49"]').isVisible());
      assert((await layout(p))<=1);
      await book.locator('button').press('Escape');
      assert.equal(await book.locator('button').getAttribute('aria-expanded'),'false');
    }
    if(vp===mobile||vp===desktop) await shot(p,name+'-'+vp.width);
  }
  await p.setViewportSize(desktop);
}
async function printTest(p,kind) {
  await p.evaluate(()=>{ window.print=()=>{window.printed=document.querySelector('.mx-worksheet').cloneNode(true);}; });
  await p.click('.mx-teacher-toggle');
  assert.match(await p.locator('#mx-teacher a').first().getAttribute('href'),/trainer-board.html\?trainer=/);
  const link=await p.locator('#mx-teacher [data-view=projector]').getAttribute('href');
  assert(!/token|private/.test(link));
  const lists=[];
  for(const title of ['Лист А4','Ответы учителю']){
    await p.getByRole('button',{name:title,exact:true}).click();
    const modal=p.locator('.mx-print-modal');
    assert(await modal.isVisible());
    assert.equal(await modal.locator('article').count(),4);
    assert.equal(await p.evaluate(()=>window.printed),undefined);
    await modal.getByRole('button',{name:'Печать А4'}).click();
    const cards=await p.evaluate(()=>[...window.printed.querySelectorAll('article')].map(a=>({
      text:a.querySelector('.mx-paper-task').textContent, key:a.querySelector('strong')?.textContent,
      svg:!!a.querySelector('svg')
    })));
    assert.equal(new Set(cards.map(c=>c.text)).size,4);
    assert(cards.every(c=>c.svg===(kind==='oge')&&!!c.key===(title!=='Лист А4')));
    if(kind==='v5' && cards[0].key) for(const c of cards){
      const [a,b]=c.text.match(/\d+/g).map(Number);
      assert(c.key.endsWith(String(a/b)));
    }
    lists.push(cards.map(c=>c.text));
    await p.evaluate(()=>{delete window.printed;});
    await p.keyboard.press('Escape');
    await modal.waitFor({state:'detached'});
    assert(await p.locator('.mx-teacher-toggle').evaluate(b=>b===document.activeElement));
    assert.equal(await p.locator('.mx-worksheet').count(),0);
  }
  assert.deepEqual(...lists);
  await p.click('.mx-teacher-toggle');
  return link;
}
async function fractions(browser) {
  const page=await open(browser,'/trainers/oge-task6-fractions.html');
  await screens(page,'fractions','#ans');
  await page.setViewportSize(mobile);
  const button=await page.locator('#check').boundingBox();
  assert(button.y+button.height<=mobile.height);
  await page.fill('#ans','-62/100');
  assert.equal(await page.innerText('#answerPreview .fn'),'62');
  assert.equal(await page.innerText('#answerPreview .fd'),'100');
  await page.press('#ans','Enter');
  assert.match(await page.innerText('#mark'),/Сократи/);
  assert.equal(await page.evaluate(()=>currentRecord().wrongAttempts),0);
  await shot(page,'fractions-reduce');
  const share=await printTest(page,'fractions');
  assert.match(share,/mode=projector/);
  assert.equal(await page.inputValue('#ans'),'-62/100');
  await answer(page,'#ans','-31/50');
  assert.equal(await page.evaluate(()=>currentRecord().status),'solved-first');
  await page.close();
  console.log('Fractions OK');
}
async function geometry(browser) {
  const p=await open(browser,oge);
  await screens(p,'oge','#ans');
  const {solve}=await import('./oge-task15-triangles.solve.mjs');
  const samples=await p.evaluate(()=>__oge15.TASK_VARIANTS.flatMap(v=>Array.from({length:15},(_,i)=>{
    const {k,ans,text}=__oge15.buildSeeded(v.id,173+(i+1)*71);
    return {k,ans,text};
  })));
  for (const s of samples) {
    const {ans}=solve(s.k,s.text);
    assert(Math.abs(ans-s.ans)<1e-5,JSON.stringify({s,ans}));
  }
  console.log('Solved independently:',samples.length);
  const share=await printTest(p,'oge');
  assert.equal(await p.evaluate(()=>__oge15.debug().tr.t.ans),41);
  await p.waitForFunction(()=>performance.now()-__oge15.debug().tr.t0>400);
  await p.click('.mx-legs summary');
  await p.waitForSelector('.mx-leg',{state:'attached'});
  assert(await p.evaluate(()=>__oge15.debug().tr.hinted));
  await p.getByRole('button',{name:'Отметить сторону AB'}).click();
  assert.match(await p.innerText('.mx-response'),/напротив/);
  await p.getByRole('button',{name:'Отметить сторону AC'}).click();
  // A vertical SVG line has zero box width but a 16-unit hit stroke.
  const point=await p.locator('.mx-leg').last().evaluate(line=>{
    const box=line.getBoundingClientRect();
    return [box.left+box.width/2,box.top+box.height/2];
  });
  await p.mouse.click(...point);
  assert.equal(await p.locator('.mx-chosen').count(),2);
  assert.equal(await p.inputValue('#ans'),'');
  await shot(p,'oge-legs');
  await p.click('.mx-legs summary');
  await answer(p,'#ans','49');
  assert.match(await p.innerText('#fb'),/катет|гипотенуз|квадрат|слож/i);
  await p.click('#ladBtn');
  await p.click('.lstep .soft');
  assert(await p.locator('.hintbox').isVisible());
  await p.fill('.lstep input','1681');
  await p.click('[data-tab=razbor]');
  await p.click('[data-tab=train]');
  assert.equal(await p.inputValue('.lstep input'),'1681');
  await p.locator('.hintbox').scrollIntoViewIfNeeded();
  await shot(p,'oge-hint');
  await p.click('.lstep .sec');
  await answer(p,'.lstep:last-of-type input','41');
  assert.match(await p.innerText('#fbDone'),/показан/);
  assert.equal(await p.evaluate(()=>__oge15.debug().st.solved),0);
  await p.waitForFunction(()=>performance.now()-__oge15.debug().tr.doneAt>400);
  await p.click('#next2');
  assert.equal(await p.inputValue('#ans'),'');
  await p.selectOption('.mx-topic',{index:1});
  assert.equal(await p.evaluate(()=>__oge15.debug().trTopic),await p.inputValue('.mx-topic'));
  await p.waitForFunction(()=>performance.now()-__oge15.debug().tr.t0>400);
  await answer(p,'#ans',await p.evaluate(()=>fmtNum(__oge15.debug().tr.t.ans)));
  assert.match(await p.innerText('#fb'),/Верно/);
  await p.evaluate(()=>scrollTo(0,0));
  await shot(p,'oge-result');
  await require('./oge-task15-model.browser.cjs')(p);
  await p.click('[data-tab=quiz]');
  await p.click('#qStart');
  for(let i=0;i<10;i++){
    await p.waitForFunction(()=>performance.now()-__oge15.debug().qz.t0>400);
    assert(await p.locator('[data-tab=refs]').isDisabled());
    assert.equal(await p.locator('#ladBtn:visible,.mx-teacher-toggle:visible,.mx-more:visible').count(),0);
    const value=await p.evaluate(()=>{const q=__oge15.debug().qz;return fmtNum(q.items[q.i].ans);});
    await answer(p,'#qAns',i<8?value:'-10');
    assert(await p.locator('#qCheck').isDisabled());
    await p.waitForFunction(()=>performance.now()-__oge15.debug().qz.ansAt>400);
    await p.click('#qNext');
  }
  assert.equal(await p.evaluate(()=>__oge15.debug().st.best),8);
  const records=await p.evaluate(()=>localStorage.getItem(KEY));
  assert(records);
  await p.goto(share);
  await p.waitForSelector('.mx-class-note');
  assert.equal(await p.evaluate(()=>__oge15.debug().st.solved),0);
  await p.waitForFunction(()=>performance.now()-__oge15.debug().tr.t0>400);
  await answer(p,'#ans','41,0');
  assert.match(await p.innerText('#fb'),/Верно/);
  assert.equal(await p.evaluate(()=>localStorage.getItem(KEY)),records);
  await p.setViewportSize({width:320,height:720});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const widest=await p.evaluate(async()=>{
    const bad=[];
    for(const v of __oge15.TASK_VARIANTS){
      const t=__oge15.buildSeeded(v.id,789);
      __oge15.trainWith(t.k,t.p);
      await Promise.resolve();
      const diff=document.documentElement.scrollWidth-innerWidth;
      const chip=document.querySelector('#trSubOff');
      if(diff>1||chip.getBoundingClientRect().right>innerWidth+1) bad.push([v.id,diff]);
    }
    return bad;
  });
  assert.deepEqual(widest,[]);
  await p.evaluate(()=>{const t=__oge15.buildSeeded('rtTrig:id',244); __oge15.trainWith(t.k,t.p);});
  await printTest(p,'oge');
  await p.goto(host+oge+'&board=1');
  assert.equal(await p.locator('[data-lesson-workspace]').count(),0);
  await p.close();
  console.log('Geometry OK');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    await fractions(browser);
    await geometry(browser);
    await division(browser);
    await phoneEntry(browser);
    await touchKeys(browser);
    await offline(browser);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
async function division(browser) {
  const p=await open(browser,v5+lesson);
  await screens(p,'division','#answer');
  const share=await printTest(p,'v5');
  const written=()=>p.locator('.mx-written').allTextContents();
  const question=()=>p.innerText('#task-panel');
  assert.match(await question(),/404\s*:\s*2/);
  assert.doesNotMatch(await question(),/Ноль в частном/);
  assert.equal(await p.locator('.v5q-workspace #model').count(),0);
  assert.equal(await p.locator('.mx-experiment #model').count(),1);
  await p.fill('[data-v5-prediction]','3');
  await p.click('#model form button');
  assert.equal((await scene(p)).model.step,1);
  assert.deepEqual(await written(),[]);
  await answer(p,'#answer','2');
  assert.deepEqual(await written(),['2']);
  await p.click(next);
  await answer(p,'#answer','2');
  assert.match(await question(),/цифра единиц/);
  assert.deepEqual(await written(),['2']);
  await p.click('[data-cmd=hint]');
  assert.match(await p.innerText('#help'),/Сравни 0 и 2/);
  assert.doesNotMatch(await question(),/Ноль в частном/);
  await shot(p,'division-hint');
  await p.fill('#answer','0');
  await p.click('.v5q-notes > details > summary');
  await p.fill('#v5-quality-note','Проверяю разряды.');
  await p.reload();
  await p.waitForSelector('.mx-notebook');
  assert.equal((await scene(p)).model.step,1);
  assert.equal(await p.inputValue('#v5-quality-note'),'Проверяю разряды.');
  assert.equal(await p.inputValue('#answer'),'0');
  assert.equal((await scene(p)).assisted,true);
  assert.match(await p.innerText('#help'),/Сравни 0 и 2/);
  assert.deepEqual(await written(),['2']);
  await p.setViewportSize(mobile);
  await p.evaluate(()=>{
    const label=document.querySelector('label[for=answer]');
    label.textContent='Which digit belongs in the tens place of the quotient? Check the value of this place before bringing down the next digit.';
    document.querySelector('.mx-teacher-toggle').textContent='Teacher materials and additional classroom exercises';
  });
  assert.equal(await layout(p),0);
  assert.equal((await scene(p)).attempt,1);
  await p.press('#answer','Enter');
  assert.deepEqual(await written(),['2','0']);
  assert.doesNotMatch((await p.locator('.mx-minus').allTextContents()).join(''),/0/);
  await p.click(next);
  await answer(p,'#answer','2');
  await p.click(next);
  await answer(p,'#answer','202');
  assert.match(await question(),/202 × 2 = 404/);
  await p.setViewportSize(desktop);
  await p.evaluate(()=>scrollTo(0,0));
  await shot(p,'division-result');
  await p.click('.mx-review summary');
  await p.locator('.mx-review button').first().click();
  assert.match(await p.innerText('.mx-response'),/шаг верный/);
  await p.locator('.mx-review button').last().click();
  assert.match(await p.innerText('.mx-response'),/раньше/);
  await p.locator('.mx-review button').nth(1).click();
  await p.locator('.mx-reasons button').filter({hasText:'полной группы'}).click();
  assert.match(await p.locator('.mx-response').last().innerText(),/22 × 2 = 44/);
  assert.equal(await p.inputValue('#answer'),'202');
  await shot(p,'division-review');
  await p.click(next);
  assert.equal((await scene(p)).mode,'practice');
  assert.deepEqual(await written(),[]);
  const practice=await checkScene(p);
  assert.notEqual(practice.total,404);
  const missing=String(practice.answer).replace('0','');
  await answer(p,'#answer',missing);
  assert((await question()).includes('получается '+Number(missing)*practice.divisor));
  assert.deepEqual(await written(),[]);
  await answer(p,'#answer',practice.answer);
  assert.match(await question(),/после исправления/i);
  assert.equal((await written()).join(''),String(practice.answer));
  assert.deepEqual(await p.locator('.mx-minus').allTextContents(),[...String(practice.divisor*Math.floor(practice.answer/100)),...String(practice.divisor*(practice.answer%10))]);
  await p.click(mode('check'));
  for(let i=0;i<3;i++){
    const c=await checkScene(p);
    assert.equal(c.index,i);
    assert.equal(await p.locator('#task-panel [data-cmd=hint]:visible,#model:visible,.v5-media:visible,.mx-slot,.mx-written,.mx-teacher-toggle:visible').count(),0);
    if(!i){
      await answer(p,'#answer',String(c.answer).replace('0',''));
      assert.doesNotMatch(await question(),/Подсказка|получается|разряд ты/);
      await p.click(mode('learn'));
      await p.click(mode('check'));
      assert.deepEqual(await checkScene(p),c);
      assert.equal((await scene(p)).assisted,true);
      assert(await p.locator('.v5-media > summary').isVisible());
    }
    await answer(p,'#answer',c.answer);
    assert((await scene(p)).correct);
    await p.click(next);
  }
  await p.waitForURL('**#progress');
  await p.waitForFunction(()=>!document.body.dataset.lessonWorkspace);
  await p.goto(host+v5+lesson);
  await p.waitForSelector('.mx-notebook');
  await p.click(mode('learn'));
  const saved=await p.evaluate(()=>localStorage.getItem(Vilenkin5Quality.key));
  assert(saved);
  for (const url of [share,host+v5+'&wl=1'+lesson,host+v5+'&work=practice&mode=class'+lesson]) {
    await p.goto(url);
    await p.waitForSelector('.mx-class-note');
    assert(await p.evaluate(()=>Vilenkin5Quality.memoryOnly));
    assert.equal(await p.inputValue('#v5-quality-note'),'');
    assert.equal(await p.inputValue('#answer'),'');
    if(url.includes('practice')) assert.equal((await scene(p)).mode,'practice');
    await answer(p,'#answer','8');
    assert.equal(await p.evaluate(()=>localStorage.getItem(Vilenkin5Quality.key)),saved);
  }
  await p.goto(host+v5+'#course/vilenkin5');
  await p.waitForSelector('.v5-unit-card');
  assert.equal(await p.locator('[data-lesson-workspace]').count(),0);
  await p.goto(host+v5+lesson);
  await p.waitForSelector('.mx-notebook');
  await p.goto(host+v5+'#lesson/v5f-fraction-add');
  await p.waitForFunction(()=>!document.body.dataset.lessonWorkspace);
  assert.equal(await p.locator('.mx-notebook:visible,.mx-home:visible').count(),0);
  await p.close();
  console.log('Division OK');
}
async function phoneEntry(browser) {
  // Simulate the remaining space when a native keyboard is open. Verify
  // hit-testing as well as the box, since a floating control can cover it.
  for(const [route,prompt,input,action] of [
    ['/trainers/oge-task6-fractions.html','#card>.expr','#ans','#check'],
    [oge,'#taskText','#ans','#check'],
    [v5+lesson,'.mx-active','#answer','#answer-form button']
  ]){
    const p=await browser.newPage({viewport:mobile,isMobile:true,hasTouch:true});
    p.setDefaultTimeout(4200);
    p.on('pageerror',e=>errors.push(String(e)));
    await p.route('**/*',r=>r.request().url().startsWith(host+'/')?r.continue():r.abort());
    await p.goto(host+route);
    await p.waitForSelector('.mx-teacher-toggle');
    assert.ok((await p.locator('.mx-teacher-toggle').boundingBox()).height>=44,route);
    for (const height of [420,360]){
      await p.setViewportSize(mobile);
      await p.tap(input);
      await p.setViewportSize({width:390,height});
      await p.waitForFunction(({prompt,input,action,height})=>{
        const ok=selector=>{
          const el=document.querySelector(selector);
          if(!el)return false;
          const r=el.getBoundingClientRect();
          return r.top>=0 && r.bottom<=height && r.height>0 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        };
        return document.activeElement.matches(input) && [prompt,input,action].every(ok);
      },{prompt,input,action,height});
      assert.ok((await layout(p))<=1);
    }
    await p.close();
    console.log('Phone entry OK',route);
  }
}
async function touchKeys(browser) {
  const p=await browser.newPage({viewport:{width:768,height:844},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(String(e)));
  await p.route('**/*',r=>r.request().url().startsWith(host+'/') ? r.continue() : r.abort());
  // The public keypad is loaded only on direct visits without a query.
  await p.goto(host+oge.split('?')[0]);
  await p.waitForSelector('.mx-topic');
  await p.waitForFunction(()=>!!window.MathExamAtlasKeys);
  await p.evaluate(()=>__oge15.trainWith('pythHyp',__oge15.SUBS.pythHyp.proto));
  await p.waitForFunction(()=>performance.now()-__oge15.debug().tr.t0>400);
  await p.tap('#ans');
  await p.locator('#mx-atlas-keys-trigger').tap();
  const group=p.getByRole('group',{name:'Математическая клавиатура'});
  for (const name of ['1','7','Проверить']) await group.getByRole('button',{name,exact:true}).tap();
  assert.match(await p.innerText('#fb'),/Верно.*17/);
  assert.equal(await layout(p),0);
  await p.close();
  console.log('Tablet keypad OK');
}
async function offline(browser) {
  const p=await browser.newPage();
  await p.context().setOffline(true);
  await p.goto(pathToFileURL(join(__dirname,'../downloads/trainers/oge-task15-triangles/oge-task15-triangles.html')).href+'?seed=42');
  await p.waitForFunction(()=>performance.now()-__oge15.debug().tr.t0>400);
  assert.equal(await p.locator('[data-lesson-workspace]').count(),0);
  await answer(p,'#ans','41');
  assert.match(await p.innerText('#fb'),/Верно/);
  await p.close();
  console.log('Offline OGE OK');
}
