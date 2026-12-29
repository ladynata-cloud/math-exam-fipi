'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../ege-profil/part-two');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
test('Written practice · mobile layout, topic handoff, three fields, old attempts, print and report',{
 skip:!(process.env.CI||process.env.TEST_CHROMIUM_PATH),timeout:90000
},async t=>{
 const browser=await require('playwright').chromium.launch({executablePath:process.env.TEST_CHROMIUM_PATH||undefined});
 t.after(()=>browser.close());
 const tab=await browser.newPage({viewport:{width:320,height:680}});
 const errors=[];tab.on('pageerror',e=>errors.push(e.message));
 const html=read('index.html');
 assert(html.indexOf('numbers-papers.js')>0&&html.indexOf('numbers-papers.js')<html.indexOf('numbers-proof.js'));
 const assets=['style.css','numbers-workshop.css','numbers-proof.css','numbers-explore.css',
  ...['workshop-data','extensions','proof-data','proof-labs','papers','proof','workshop'].map(s=>'numbers-'+s+'.js')];
 const page='<!doctype html><html lang="ru"><meta charset="utf-8"><main id="main"></main>'+assets.map(name=>{
  const body=read(name);return name.endsWith('css')?'<style>'+body+'</style>':'<script>'+body+'</script>';
 }).join('')+'</html>';
 await tab.route('http://localhost:3337/',route=>route.fulfill({body:page,contentType:'text/html; charset=utf-8'}));
 await tab.goto('http://localhost:3337/');
 await tab.evaluate(()=>{
  window.print=()=>{window.printed=document.querySelector('.print-only').textContent};
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}});
  Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data.text}});
 });
 const loc=s=>tab.locator(s),open=(...route)=>tab.evaluate(route=>Profile19Workshop.render(document.querySelector('main'),route),route);
 const write=id=>open('proof','write',String(id));
 const fits=async()=>assert(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const act=k=>loc('[data-pf="'+k+'"]').click();
 const field=i=>loc('[data-paper-part="'+i+'"]');
 const submit=()=>loc('.pf-writing form button').click();
 const key='mathExam.nineteen.notebook.v1.written.v1.';
 await open('proof','write');await fits();
 assert.equal(await loc('.pf-papers a').count(),24);
 assert.equal(await loc('.pf-exams a').count(),18);
 await open('proof','91');
 await loc('.pf-choice').filter({hasText:'44 полные четвёрки'}).click();await act('next');
 for(const v of ['1','15']){
  await loc('.pf-form input').fill(v);await loc('.pf-form button').click();await act('next');
 }
 assert.equal(await loc('a[href="#work19/proof/write/31"]').count(),1);
 for(let id=25;id<=42;id++){
  await write(id);await fits();
  assert.equal(await loc('[data-paper-part]').count(),3);
  assert.equal(await loc('.pf-key').count(),0);
  await field(0).fill('Разбор <img src=x> '+id);
  await field(2).fill('Моя оценка '+id);
  await write(id);assert.equal(await field(2).inputValue(),'Моя оценка '+id);
  await submit();await fits();
  assert.equal(await loc('.pf-key .pf-point').count(),4);
  assert.match(await loc('.pf-writing .pf-saved').innerText(),/б\) Пропущено/);
  assert.equal(await loc('img').count(),0);
  await act('paper');assert.doesNotMatch(await tab.evaluate(()=>window.printed),/учебная шкала/);
  await loc('.pf-notes > summary').first().click();await act('rubric');
  assert.match(await tab.evaluate(()=>window.printed),/учебная шкала/);
  assert.doesNotMatch(await loc('.print-only').textContent(),/учебная шкала/);
 }
 await write(25);await act('copy');await act('share');
 const copied=await tab.evaluate(()=>window.copied);
 assert.equal(await tab.evaluate(()=>window.shared),copied);
 assert(copied.includes('Моя оценка 25')&&!copied.includes('Расположим монеты'));
 const pending=tab.waitForEvent('download');await act('download');const download=await pending;
 assert.equal(fs.readFileSync(await download.path(),'utf8').replace(/^\uFEFF/,''),copied);
 await act('again');await field(1).fill('Вторая версия');await submit();
 await loc('[data-write-select]').selectOption('0');await act('copy');assert.equal(await tab.evaluate(()=>window.copied),copied);
 await tab.evaluate(k=>{
  const r=JSON.parse(localStorage.getItem(k+'25'));
  r.attempts.at(-1).time=Date.now()-4*86400000;
  localStorage.setItem(k+'25',JSON.stringify(r));localStorage.removeItem(k+'26');
 },key);
 await open('proof','write');
 assert.match(await loc('.pf-exams a[href$="/26"]').innerText(),/Пора повторить/);
 await write(26);assert.equal(await field(0).inputValue(),'');
 await field(1).fill('   ');await submit();assert.equal(await loc('form textarea').count(),3);
 await tab.evaluate(k=>localStorage.setItem(k+'26',JSON.stringify({draft:'Другой текст',parts:['Другой текст','',''],editing:true})),key);
 await field(0).fill('Конфликт');assert(await loc('[data-write-warning]').isVisible());
 await act('refresh');assert.equal(await field(0).inputValue(),'Другой текст');
 await write('__proto__');assert.equal(await loc('.pf-exams a').count(),18);
 assert.deepEqual(errors,[]);
});
