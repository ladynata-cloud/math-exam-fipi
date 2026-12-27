'use strict';
// node tools/fractions-lesson.browser.cjs. No real network, accounts or learner records.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='https://mathexam.space';
const start=origin+'/route/fractions/', lesson=start+'lesson/';
const tasks=[
  [12,3,2,5,12],[18,4,3,7,18],[24,9,4,13,24],[21,6,7,13,21],[20,8,5,13,20],
  [24,8,9,17,24],[24,4,3,7,24],[36,9,8,17,36],[20,6,5,11,20],[30,5,12,17,30]
];
async function test(browser,width,height,mode){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block',javaScriptEnabled:mode!=='static'});
  const errors=[];
  await ctx.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!==origin)return r.abort();
    const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){errors.push(url.pathname);return r.abort();}
    return r.fulfill({path:file});
  });
  if(mode==='blocked')await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw Error('unavailable');}}));
  const p=await ctx.newPage();
  p.setDefaultTimeout(3500);
  p.on('pageerror',e=>errors.push(e.message));
  const loc=id=>p.locator('#'+id);
  const label=async id=>loc(id).innerText();
  let actions=0;
  const fits=async()=>{
    const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(overflow<=1,mode+' '+width+' overflow '+overflow+' at '+await label('ask'));
    assert.deepEqual(errors,[]);
  };
  const click=async id=>{await loc(id).click();actions++;await fits();};
  const check=async(u,v)=>{
    if(u!=null)await loc(v==null?'den':'u').fill(String(u));
    if(v!=null)await loc('v').fill(String(v));
    await click('check');
  };
  const next=()=>click('next');
  const result=async()=>{await p.locator('summary').first().click();return label('result');};
  const correct=async(...numbers)=>{await check(...numbers);assert(await loc('next').isVisible(),await label('notice'));await next();};
  const ribbon=async(i,factor=1)=>{
    const [n,a,b,u,v]=tasks[i];
    await correct(n*factor);
    await correct(a*factor,b*factor);
    await correct(u*factor,v*factor);
  };
  try{
    if(mode==='static'){
      await p.goto(lesson);assert.match(await label('paper'),/5\/12/);assert.equal(await loc('quick').getAttribute('href'),'/route/fractions/');
      return;
    }
    if(mode==='normal'){
      await p.goto(start);
      await p.locator('#work input').first().fill('2/10');await loc('check').click();
      assert.equal(await p.locator('#notice a').getAttribute('href'),'/route/fractions/lesson/');
      await p.locator('#notice a').click();
    }else await p.goto(lesson);
    assert.equal(p.url(),lesson);
    assert(await loc('navslot').locator('.launcher').isVisible());
    const box=await loc('join').boundingBox();
    assert(box.y+box.height<=height+1,JSON.stringify(box));
    if(mode==='blocked')assert.match(await label('saved'),/закрытия/);
    if(mode==='tabs'){
      const p2=await ctx.newPage();await p2.goto(lesson);
      await click('direct');await correct(5,12);
      await p2.locator('#newer').waitFor({timeout:3000});
      await p2.locator('#join').click();
      await p2.locator('#sync').click();await p2.locator('#u').waitFor({timeout:3000});
      assert.match(await p2.locator('#ask').innerText(),/без рисунка/);
      await p2.close();
    }else if(mode==='fast'){
      await click('direct');
      await check(2,10);assert.match(await label('notice'),/четверт|1\/4/);
      await loc('v').fill('');await loc('u').fill('');
      await loc('u').pressSequentially('5/12');await loc('u').press('Enter');
      assert(await loc('next').isVisible());assert.equal(await loc('u').inputValue(),'5');assert.equal(await loc('v').inputValue(),'12');
      await next();
      await check(350000,900000);
      assert(await loc('next').isVisible());
      for(const id of ['u','v'])assert(await loc(id).evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await next();
      await check(13,0);assert.match(await label('notice'),/Ноль/);await correct(13,24);await correct(13,21);
      await check('0,65',2);assert(!await loc('next').count());await check('0,65','');await next();
      await click('hint');await click('hint');await click('pick0');await next();
      await check(10,10);assert.match(await label('notice'),/осталось/);await correct(10,9);
      await p.reload();
      const log=await result();
      assert.match(log,/13\/24 — после исправления/);assert.match(log,/Обоснование выбрано с подсказкой/);assert.match(log,/целые ответ исправлен/);
      await click('again');await correct(7,24);await check('0.55','');await next();
      assert.match(await result(),/дней между попытками: 0/);
    }else if(mode==='all'){
      await click('join');await click('pick1');await next();
      for(let i=0;i<10;i++){
        if(i)await click('strips');
        await ribbon(i);
        if(i===5){await click('pick0');await next();await click('skip');assert.match(await result(),/пропущена/);await click('again');}
      }
      const log=await result();
      assert.equal(log.split('Ошибок:').length-1,10);
      assert.match(log,/17\/30/);
      assert(!log.includes('с первой попытки'));
      await loc('history').click();assert(await loc('record').isVisible());
      await click('closeRecord');
    }else{
      await click('join');await click('undo');await click('join');
      await click('pick0');await click('pick2');await click('pick1');await next();
      await check();assert.match(await label('notice'),/Заполни/);
      await check(10);assert.equal(await p.locator('.miss').count(),2);
      await check(8);assert.equal(await p.locator('.miss').count(),1);
      await check(10);assert(await loc('add').isVisible());
      await loc('add').fill('6');await click('count');assert.match(await label('adder'),/Начни с 4/);
      for(const val of [8,12,12]){
        await loc('add').fill(String(val));await click('count');
        if(val===8&&mode==='normal')await p.reload();
      }
      assert((await loc('den').boundingBox()).y>=-1);
      const rows=await loc('notice').boundingBox();
      assert(rows.y+rows.height<=height+1);
      await check(72);assert.match(await label('notice'),/верный общий/);
      await check(24);assert.match(await label('notice'),/общий знаменатель/);
      assert.equal(await p.locator('#aid input').count(),0);await next();
      await check(1,1);await check(6,1);assert.equal(await loc('u').inputValue(),'6');
      await check(6,1);assert.match(await label('notice'),/нижн/);
      await check(6,4);assert.match(await label('notice'),/множитель/);
      if(mode==='normal')await p.reload();await next();
      await check(2,10);assert.equal(await p.locator('.bar .tick').count(),23);
      await check(10,48);assert.match(await label('notice'),/клетк/);
      await check(10,24);assert.match(await label('notice'),/5\/12/);assert.equal(await p.locator('.bar').count(),2);
      await next();await correct(14,36);await correct(13,24);await correct(13,20);
      await click('pick1');assert.match(await label('notice'),/всегда/);await click('pick0');await next();await correct(10,9);
      const log=await result();assert.match(log,/Обоснование выбрано после исправления/);
      assert.match(log,/Тренировка.*14\/36/);
      if(mode==='normal'){
        await loc('quick').click();
        assert.equal(await p.locator('#work input').first().inputValue(),'2');
        await p.locator('.lesson-link').click();
        assert.match(await label('ask'),/самостоятельно/);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,mode,actions);
  } finally {await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [width,height] of [[320,568],[390,844],[768,900],[1280,720]]){
      for(const mode of ['normal','fast'])await test(browser,width,height,mode);
    }
    for(const mode of ['blocked','all','tabs','static'])await test(browser,390,844,mode);
    console.log('FRACTIONS_LESSON_PASS');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
