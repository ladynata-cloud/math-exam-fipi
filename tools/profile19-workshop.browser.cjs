'use strict';
// Run from repository root with Playwright. This exercises the real router,
// then iterates the full question bank in each delivery without network I/O.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const deliveries=['ege-profil/part-two/index.html','downloads/trainers/ege-profil-part-two/ege-profil-part-two.html'];
async function test(browser,file,width){
 const ctx=await browser.newContext({offline:true,viewport:{width,height:900}});
 const base=pathToFileURL(file).href;
 const errors=[];
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 ctx.setDefaultTimeout(6000);
 try{
  const page=await ctx.newPage(),q=s=>page.locator('.w19 '+s);
  const go=async hash=>{await page.goto(base+'#'+hash);await page.waitForSelector('.w19');};
  await page.goto(base+'#fipi/2027/19');
  await page.locator('.w19-entry').click();
  await q('.decks').waitFor();
  assert.equal(await q('.tile').count(),12);
  assert.equal(await q('.row').count(),66);
  await q('[data-method-filter]').selectOption({label:'НОД и НОК'});
  assert(await q('.row').count()>0);
  await q('[data-clear]').click();
  await q('input[type=search]').fill('несуществующий');
  assert.equal(await q('.row').count(),0);
  await q('[data-clear]').click();
  await q('.tile summary').first().click();
  await q('a[href="#work19/A1/solo/0"]').last().click();
  await q('#w19-answer').waitFor();
  const answer=async s=>{await q('#w19-answer').fill(s);await q('form button[type=submit]').click();};
  await answer('');assert.match(await q('[data-note]').innerText(),/Напиши/);
  await answer('нет');await answer('да');
  assert.match(await q('[data-mode]').innerText(),/после исправления/);
  await q('textarea').fill('Мой текст <b>1</b>');
  await page.reload();
  assert.equal(await q('textarea').inputValue(),'Мой текст <b>1</b>');
  await q('#w19-answer').fill('нет');
  assert.equal(await q('[data-confirmed]').count(),0);
  await q('[data-signal]').click();await q('[data-trap]').click();
  await page.goto(base+'#work19/A1/solo/1');
  await q('[data-body]').waitFor();
  assert.match(await q('[data-mode]').innerText(),/открыта помощь/);
  await q('[data-solution]').click();
  assert.match(await q('[data-explanation]').innerText(),/Обоснование/);
  await page.goto(base+'#work19/A1/learn/2');
  await q('[data-hint]').waitFor();
  await answer('да');assert(await q('.note:not([hidden])').isVisible());
  await q('[data-hint]').click();await q('[data-hint]').click();
  assert.match(await q('.ok').last().innerText(),/Введи результат/);
  await page.goto(base+'#work19/D1/solo/0');
  await q('#w19-proof').waitFor();
  const other=await ctx.newPage();await other.goto(page.url());
  await other.locator('#w19-proof').waitFor();
  await q('#w19-proof').fill('Версия А');
  await other.locator('#w19-answer').fill('2');
  await page.reload();assert.equal(await q('#w19-proof').inputValue(),'Версия А');
  await other.locator('#w19-proof').fill('Версия Б');
  await other.locator('[data-conflict] button').click();
  await page.reload();assert.equal(await q('#w19-proof').inputValue(),'Версия А\nВерсия Б');
  await other.close();
  await page.goto(base+'#work19/repeat');await q('[data-print]').waitFor();
  assert.equal(await q('.print-item').count(),66);
  const counts=await page.evaluate(()=>{
   localStorage.clear();
   const main=document.getElementById('main');
   const open=(...route)=>Profile19Workshop.render(main,route.map(String));
   const get=s=>main.querySelector('.w19 '+s);
   const expect=(ok,m)=>{if(!ok)throw Error(m);};
   const fits=m=>expect(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+m);
   open();fits('collection');
   get('[data-open]').click();fits('all tasks');
   const keys=[5,4,12,99,1,2,15,28,9,4,50,6];
   keys.forEach((key,i)=>{
    open('lab',i);
    const slider=get('#w19-range');
    for(let n=+slider.min;n<=+slider.max;n++){
     slider.value=n;slider.dispatchEvent(new Event('input'));fits('lab '+i+' value '+n);
    }
    get('#w19-try').value=key;get('form').requestSubmit();
    expect(get('[data-msg]').classList.contains('ok'),'lab '+i);
   });
   let steps=0,parts=0,transfers=0,solo=0;
   function send(v){
    const field=get('#w19-answer');
    field.value=v;field.dispatchEvent(new Event('input'));get('form').requestSubmit();
   }
   for(const t of Profile19Examples){
    [...t.parts,t.transfer].forEach((p,i)=>{
     const msg=t.id+' '+i;
     open(t.id,'solo',i);fits('solo '+msg);
     expect(!get('[data-prev]')&&!get('[data-explanation]')&&!get('[data-hint]'),'leaked '+msg);
     send(p.answer);
     expect(get('[data-note]').classList.contains('ok'),'answer '+msg);
     expect(get('[data-mode]').textContent.includes('самостоятельно'),'status '+msg);
     if(i===3){transfers++;return;}
     solo++;
    });
   }
   localStorage.clear();
   for(const t of Profile19Examples)for(const [i,p] of t.parts.entries()){
    const msg=t.id+' '+i;
    open(t.id,'learn',i);fits(msg);
    for(const s of p.steps){
     expect(get('label.question').textContent===s[0],'prompt '+msg);
     send('');expect(get('[data-note]').classList.contains('oops'),'empty '+msg);
     send(s[1]);expect(get('[data-prev]').textContent===s[4],'step '+msg);
     fits(msg+' step');steps++;
    }
    send(p.answer);
    expect(get('[data-note]').classList.contains('ok')&&get('[data-mode]').textContent.includes('опорой'),'guided '+msg);
    get('[data-solution]').click();expect(get('[data-explanation]').textContent.includes(p.proof),'solution '+msg);
    fits('proof '+msg);parts++;
   }
   open('repeat');fits('review');
   return {steps,parts,solo,transfers};
  });
  assert.deepEqual(counts,{steps:539,parts:198,solo:198,transfers:66});
  await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled');}});});
  await page.goto(base+'?blocked#work19/A1/solo/0');
  await q('#w19-answer').waitFor();
  await answer('да');
  assert.match(await q('[data-save]').innerText(),/недоступно/);
  assert.match(await q('[data-note]').innerText(),/верный/);
  assert.deepEqual(errors,[]);
  console.log('PASS',file,width,counts);
 }finally{await ctx.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{for(const file of deliveries)for(const width of [320,1180])await test(browser,file,width);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
