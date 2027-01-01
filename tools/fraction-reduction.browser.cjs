'use strict';
// Offline browser regression for the training page only. Answers recalculated independently.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), origin='https://mathexam.space', url=origin+'/route/fractions/';
const key='mathexam.route.fractions.v1';
const shots=process.env.ARTIFACT_DIR;
async function check(browser,width,height,blocked=false){
  const touch=width<768;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      errors.push(u.pathname);return r.abort();
    }
    return r.fulfill({path:file});
  });
  if(blocked) await page.addInitScript(()=>{
    for(const k of ['localStorage','sessionStorage']) Object.defineProperty(window,k,{get(){throw Error('blocked');}});
  });
  const el=s=>page.locator(s), fields=el('#work input'), note=el('#notice'), task=el('#task');
  const act=s=>touch?el(s).tap():el(s).press('Enter');
  const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 &&
    [...document.querySelectorAll('#work input,#work button')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)));
  const values=()=>fields.evaluateAll(xs=>xs.map(x=>x.value));
  async function enter(pair){
    await fields.first().fill(pair);
    if(touch)await act('#check');else await fields.last().press('Enter');
    await fit();
  }
  async function capture(name){
    if(!shots||width!==390||blocked)return;
    fs.mkdirSync(shots,{recursive:true});
    await el('#work').screenshot({path:path.join(shots,name+'.png')});
  }
  try{
    await page.goto(url);
    await el('#atlas-tools').waitFor();
    await capture('start');
    await enter('10/24');
    assert.match(await task.innerText(),/Сумма верна.*Сократи/);
    assert.equal(await el('#next').count(),0);
    assert.deepEqual(await values(),['','']);
    assert.deepEqual(await el('.reduction [role=img] span').allTextContents(),['10','24']);
    await capture('reduce');
    if(blocked){
      assert.match(await el('#saved').innerText(),/закрытия/);
      await enter('5/12');await act('#next');await enter('7/18');
      assert.match(await task.innerText(),/самостоятельно/);
      return;
    }
    await enter('10/24');assert.match(await note.innerText(),/исходная/);
    await enter('20/48');assert.match(await note.innerText(),/вырос/);
    await enter('5/0');assert.match(await note.innerText(),/нулём/);
    await enter('5/24');assert.match(await note.innerText(),/знаменатель остался/);
    await enter('10/12');assert.match(await note.innerText(),/числитель остался/);
    const draft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const before=await draft();
    await el('#factor').evaluate(b=>b.textContent='Какое число подойдёт для деления и знаменателя, и числителя этой дроби?');
    await fit();assert.deepEqual(await draft(),before);
    await act('#factor');
    assert.match(await note.innerText(),/10 и 24 делятся на 2/);
    assert.doesNotMatch(await note.innerText(),/5\/12/);
    await fields.first().fill('5');
    await page.reload();
    assert.deepEqual(await values(),['5','12']);
    assert.equal(await el('#next').count(),0);
    await act('#check');
    assert.match(await note.innerText(),/подсказкой о делителе/);
    assert.deepEqual(await el('.sameLength .ribbon').evaluateAll(rows=>rows.map(r=>[r.querySelectorAll('.filled').length,r.children.length])),[[10,24],[5,12]]);
    await capture('equal');
    await page.reload();assert(await el('#next').isVisible());
    await act('#next');
    await enter('14/36');
    assert.match(await task.innerText(),/Сократи/);
    assert.equal(await el('[aria-current]').innerText(),'2. Проверка');
    assert.equal(await el('#work [aria-label="Дробь с числителем 7 и знаменателем 18"]').count(),0);
    await enter('7/18');
    assert.equal(await el('[aria-current]').innerText(),'3. Итог');
    assert.match(await el('.lead').innerText(),/после напоминания/);
    assert.match(await el('.lead').innerText(),/предыдущем примере.*подсказка/);
    assert.doesNotMatch(await el('.lead').innerText(),/Оба примера решены без/);
    await page.reload();
    await capture('summary');
    // Exercise 1 is followed by check 1, then check 2, then check 0.
    for(const [terms,raw,partial,result] of [
      [[1,6,1,10],'8/30',null,'4/15'],[[3,10,1,6],'14/30',null,'7/15'],[[5,12,1,4],'8/12','4/6','2/3']
    ]){
      await act('#follow');
      assert.deepEqual(await el('.math [role=img] span').evaluateAll(xs=>xs.map(s=>+s.textContent)),terms);
      assert.equal(await el('#work .ribbon').count(),0);
      assert.doesNotMatch(await el('.lead').innerText(),/сокра/);
      await enter(raw);assert.match(await task.innerText(),/Сократи/);
      if(partial){
        await enter(partial);assert.match(await note.innerText(),/сократить ещё/);
        await act('#factor');assert.match(await note.innerText(),/4 и 6 делятся на 2/);
      }
      await enter(result);
      assert.match(await el('.lead').innerText(),partial?/подсказкой о делителе/:/после напоминания/);
      assert.doesNotMatch(await el('.lead').innerText(),/предыдущем/);
    }
    await act('#follow');await enter('4/15');
    assert.match(await el('.lead').innerText(),/без подсказки/);
    assert.equal(await el('#follow').count(),0);
    assert.deepEqual(await el('.math').last().locator('[role=img] span').allTextContents(),['8','30','4','15']);
    async function restore(data){
      await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,data]);
      await page.reload();
    }
    const old={i:0,phase:'solve',row:0,solo:false,help:false,table:false,fields:['10','24'],accepted:true};
    await restore(old);assert.match(await task.innerText(),/Сократи/);
    await restore({...old,phase:'reduce',reduction:[11,24]});assert.deepEqual(await values(),['','']);
    await enter('5/12');await act('#next');await enter('7/18');
    assert.match(await el('.lead').innerText(),/Оба примера решены без подсказок/);
    await act('#follow');await enter('4/15');
    assert.match(await el('.lead').innerText(),/без подсказки/);
    await restore({...old,fields:[],accepted:false});
    await act('#guide');await fields.first().fill('12');await act('#check');
    await fields.first().fill('3');await fields.last().fill('2');await act('#check');
    await enter('10/24');await enter('5/12');await act('#next');
    await enter('7/18');assert.match(await el('.lead').innerText(),/предыдущем примере/);
    await restore({...old,fields:[],accepted:false});
    await enter('400000/960000');
    await enter('5/12');
    assert.equal(await el('#notice .ribbon').count(),0);
    assert(await el('#next').isVisible());
    assert.deepEqual(errors,[]);
  }finally{await page.close();assert.deepEqual(errors,[]);}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const size of [[320,568],[360,740],[390,844],[768,900],[1280,800],[360,740,true]]){
      await check(browser,...size);
      console.log('FRACTION_REDUCTION_PASS',...size);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
