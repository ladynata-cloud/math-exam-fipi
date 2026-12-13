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
  assert.match(await q('[data-mode]').innerText(),/запись изменена/);
  await q('[data-signal]').click();await q('[data-trap]').click();
  await page.goto(base+'#work19/A1/solo/1');
  await q('[data-body]').waitFor();
  assert.match(await q('[data-mode]').innerText(),/открыта помощь/);
  await q('[data-solution]').click();
  assert.match(await q('[data-explanation]').innerText(),/Обоснование/);
  await page.goto(base+'#work19/A1/learn/2');
  await q('[data-own] textarea').waitFor();
  assert.equal(await q('[data-hint]').count(),0);
  await q('#w19-proof').fill('Начну с деления обоих чисел на НОД.');
  await q('[data-start-steps]').click();
  await q('[data-hint]').waitFor();
  assert.equal(await q('#w19-proof').inputValue(),'Начну с деления обоих чисел на НОД.');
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
   const filter=get('[data-method-filter]');
   filter.value='Включение и исключение';filter.dispatchEvent(new Event('change'));
   expect(main.querySelectorAll('.w19 .row').length===2,'merged filter');
   filter.value='family:Игры и преобразования';filter.dispatchEvent(new Event('change'));
   expect(main.querySelectorAll('.w19 .row').length>=4,'method family');
   get('[data-clear]').click();
   expect(main.querySelectorAll('.w19 .pair').length>=12,'contrast pairs');
   expect(get('[data-transfer]'),'transfer from catalogue');
   get('[data-transfer]').click();
   const bankDialog=document.querySelector('dialog[data-method-search]');
   const bankUi=bankDialog?.firstElementChild?.shadowRoot;
   expect(bankDialog?.open&&bankUi.querySelectorAll('.grid [data-pick]').length===MathTransfer19.length,'new bank available');
   expect(!bankUi.querySelector('#near'),'catalogue without task association');
   bankDialog.close();
   expect(Profile19Examples.every(t=>MathTransfer19.some(n=>n.from.includes(t.id))),'missing linked transfer');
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
   const proofQuestions=new Set();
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
     if(i===3)expect(get('[data-near]')?.textContent.includes('Другая задача на близкую тему'),'related task on first repeat '+msg);
     expect(!get('.checks'),'proof prompts hidden until answer '+msg);
     send(p.answer);
     expect(get('[data-note]').classList.contains('ok'),'answer '+msg);
     expect(get('[data-mode]').textContent.includes('самостоятельно'),'status '+msg);
     expect(get('.checks')&&get('[data-reviewed]'),'rubric '+msg);
     if(i>=2)expect(get('[data-transfer]'),'more tasks '+msg);
     if(i===2){
      const questions=[...get('.checks').querySelectorAll('label')].map(l=>l.textContent);
      expect(questions.length===2&&questions.every(q=>q.endsWith('?')),'two proof prompts '+msg);
      expect(get('.contrast'),'compare reasoning '+msg);
      proofQuestions.add(questions.join(' '));
     }
     if(i===3){transfers++;return;}
     solo++;
    });
   }
   expect(proofQuestions.size===66,'distinct checks for each part c');
   const realNow=Date.now;
   try{
    const later=Date.now()+3*86400000+1;
    Date.now=()=>later;
    open('repeat');expect(get('[data-transfer]'),'more tasks from review');
    expect(main.querySelectorAll('.w19 a[href*="/recall/3"]').length===66,'delayed even after immediate practice');
    open('A1','recall',3);
    expect(!get('#w19-answer').value&&!get('textarea').value&&!get('[data-confirmed]'),'clean second attempt');
    expect(get('.condition-text').textContent===Profile19Examples[0].transfer.q,'retain the same problem on recall');
    expect(!get('.checks')&&get('[data-near]'),'another problem without revealing recall solution');
    get('[data-near]').click();
    expect(bankDialog.open&&MathTransfer19.some(t=>t.from.includes('A1')&&bankUi.querySelector('nav').textContent.includes(t.id)),'directly open related problem');
    bankDialog.close();
    expect(!get('#w19-answer').value&&!get('textarea').value,'transfer did not fill in the recall answer');
    send('30');open('repeat');
    expect(Array.from(main.querySelectorAll('.w19 .decks a')).filter(a=>a.textContent.includes('пора')).length===65,'late answer persisted');
    open('A1','solo',3);expect(get('#w19-answer').value==='30','early answer retained');
   }finally{Date.now=realNow;}
   localStorage.clear();
   const beforeRubric='mathExam.nineteen.notebook.v1.A1.2';
   localStorage.setItem(beforeRubric,JSON.stringify({draft:'Своё доказательство',answer:'348',solved:'solo',rubric:2,checks:[true,true]}));
   open('A1','solo',2);
   expect(get('textarea').value==='Своё доказательство'&&get('[data-confirmed]'),'answer and draft preserved on rubric change');
   expect(get('[data-check]')&&!get('[data-check]:checked'),'do not apply old marks to different questions');
   for(const [id,input,word] of [['A7','625','строго'],['B7','125','3–5'],['C7','28','492'],['D5','4','четыре'],['F4','3','16'],['E7','54','меток'],['G8','2','квадратов']]){
    open(id,'solo',3);
    send(input);
    expect(get('[data-reason-text]')?.hidden,'no automatic hints '+id);
    get('[data-reason]').click();
    expect(get('[data-reason-text]').textContent.includes(word)&&get('[data-mode]').textContent.includes('помощь'),'specific hint on repeat '+id);
   }
   const priorKey='mathExam.nineteen.notebook.v1.A1.1';
   const prior=JSON.stringify({step:2,answer:'нет',draft:'Старая версия <b>1</b>',solved:'solo',stamp:Date.now()});
   localStorage.setItem(priorKey,prior);
   open('A1','solo',1);
   expect(get('.old-draft')?.textContent==='Старая версия <b>1</b>'&&!get('.old-draft b'),'archived draft');
   expect(!get('#w19-answer').value&&!get('textarea').value&&!get('[data-confirmed]'),'new version starts clean');
   send('да');expect(localStorage.getItem(priorKey)===prior,'old record untouched');
   open('B7','learn',2);
   get('[data-transfer]').click();
   expect(bankDialog.open&&bankUi.querySelector('#near'),'find associated method');
   bankUi.querySelector('#near').click();
   const linking=MathTransfer19.filter(t=>t.from.includes('B7'));
   expect(linking.some(t=>bankUi.querySelector('nav').textContent.includes(t.id)),'linked problem selected');
   bankDialog.close();
   send('25');
   get('[data-reason]').click();
   expect(get('[data-reason-text]').textContent.includes('x = 1'),'specific error B7');
   send('15');expect(get('.checks').textContent.includes('повторы'),'count rather than extremum');
   open('A6','solo',0);send('14');
   expect(get('.checks').textContent.includes('взаимно просты'),'gcd');
   expect(!get('[data-reviewed]').textContent.includes('отмечена'),'no empty proof credit');
   main.querySelectorAll('.w19 [data-check]').forEach(box=>box.click());
   expect(!get('[data-reviewed]').textContent.includes('отмечена'),'need paper or draft');
   get('[data-paper]').click();
   expect(get('[data-reviewed]').textContent.includes('отмечена'),'paper accepted with self review');
   get('[data-teacher]').click();open('A6','solo',0);
   expect(get('[data-date]').textContent&&get('[data-paper]').checked,'discussion date and paper persisted');
   get('[data-paper]').click();
   get('textarea').value='154 = 14 · 11, 84 = 14 · 6, НОД(11,6) = 1.';
   get('textarea').dispatchEvent(new Event('input'));
   main.querySelectorAll('.w19 [data-check]').forEach(box=>box.click());
   expect(get('[data-reviewed]').textContent.includes('отмечена'),'explicit self review');
   expect(!get('[data-teacher]').checked,'discussion must be marked separately after editing');
   for(const [id,i] of [['D5',2],['F4',2],['E7',1],['E7',2]]){
    open(id,'learn',i);get('[data-construct]').click();
    const model=document.querySelector('dialog[data-construction="'+id+'"]');
    expect(model?.open,'construction '+id+' '+i);model.close();
   }
   localStorage.clear();
   for(const t of Profile19Examples)for(const [i,p] of t.parts.entries()){
    const msg=t.id+' '+i;
    open(t.id,'learn',i);fits(msg);
    expect(get('[data-own]')&&!get('[data-hint]')&&!get('[data-prev]')&&!get('[data-explanation]'),'free attempt '+msg);
    expect(get('label.question').textContent===p.q,'no leading question '+msg);
    expect(get('[data-mode]').textContent.includes('Без помощи'),'opening counted as help '+msg);
    get('[data-start-steps]').click();
    expect(get('[data-hint]'),'guided steps '+msg);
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
