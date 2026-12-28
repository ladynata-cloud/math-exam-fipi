'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const {isActive,resolveEntries,directEntries,loadEntries,renderPreview,renderEntry,renderIndex}=require('./oge-book-entry-pilot.cjs');
const root=path.resolve(__dirname,'..');
const active=isActive(root);
const rows=loadEntries(root),record=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/oge-published-20261118-links.json'))),manifest=JSON.parse(fs.readFileSync(path.join(root,'book/oge/2026-10-31/v2/manifest.json')));
const copy=x=>JSON.parse(JSON.stringify(x));
const bad=copy(record);bad.rows.find(r=>r.id==='05').recommended='https://mathexam.space/ege-profil/';
assert.throws(()=>resolveEntries(bad,manifest));
const swapped=copy(record);swapped.rows.find(r=>r.id==='05').expectedFrozen=record.rows.find(r=>r.id==='14').expectedFrozen;
assert.throws(()=>resolveEntries(swapped,manifest));
const duplicate=copy(record);duplicate.rows.push(duplicate.rows.find(r=>r.id==='01'));
assert.throws(()=>resolveEntries(duplicate,manifest));
for(const e of rows){
 const changed=copy(record);changed.rows.find(r=>r.id===e.id).recommended='https://mathexam.space/ege-baza/';
 assert.throws(()=>resolveEntries(changed,manifest),'Reject wrong topic '+e.id);
}
const wrongDirect=copy(record);wrongDirect.rows.find(r=>r.printed.endsWith('?place=1')).recommended='https://mathexam.space/trainers/rounding-stepwise.html?place=2';
assert.throws(()=>directEntries(wrongDirect));
const direct=directEntries(record);
assert.equal(rows.length,65);assert.equal(direct.length,10);
const pages=new Map(rows.map(e=>['/books/oge-live/'+e.id+'/',renderPreview(e)]));
pages.set('/books/oge-live/',renderIndex(rows,direct));
const candidate=e=>active?e.printed:'/candidate'+e.printed;
for(const e of rows)pages.set(e.printed,active?renderEntry(e):fs.readFileSync(path.join(root,'docs/book-archive/oge26-2-original/'+e.id+'.html.txt'),'utf8'));
for(const [url,html] of pages){
 assert.equal(fs.readFileSync(path.join(root,url.slice(1),'index.html'),'utf8'),html,'Generated preview '+url);
}
// On a revert verify the actual redirects AND continue exercising the candidate in isolation.
if(!active)for(const e of rows)pages.set(candidate(e),renderEntry(e));
const practicePath='/books/oge-practice/';
const practiceHTML=fs.readFileSync(path.join(root,'books/oge-practice/index.html'),'utf8');
pages.set(practicePath,practiceHTML);
const bank=JSON.parse(practiceHTML.match(/id="bank">([^<]+)<\/script>/)[1]);
const short={'05':'Масштаб на плане','07':'Форматы бумаги','14':'Порядок действий','19':'Умножение и деление','40':'Стр. 31 · Корни на прямой','42':'Проценты и пропорции'};
const full={'01':'Все 25 заданий ОГЭ','05':'Пройти диагностику №1–5','07':'Выбрать сюжет','14':'Выбрать навык','19':'Выбрать навык','40':'Стр. 11 и 13 · Отрицательные числа','42':'Выбрать навык','52':'Открыть карту заданий'};
async function checkBrief(page,e,origin,edition){
 const pdf=edition==='79',suffix=pdf?'79':'',context=pdf?'?edition=79':'';
 if(pdf)await page.locator('label[for=pdf]').click();
 assert(await page.locator(pdf?'#pdf':'#litres').isChecked());
 assert(await page.locator(pdf?'#brief':'#brief79').isHidden());
 const row=record.rows.find(r=>r.id===e.id),number=row.qrPages[0]||row.pages[0];
 const overview=['01','52'].includes(e.id);
 const href=practicePath+'?edition='+edition+(overview?'':'&t='+e.id+'&p='+number);
 const link=page.locator('#brief'+suffix);
 assert.equal(await link.getAttribute('href'),href);
 const written=/^6[1-4]$/.test(e.id);
 const label=overview?'Найти страницу книги':written?'Разминка · три задачи':short[e.id]||'Три задачи по теме';
 assert.equal(await link.textContent(),label+' →');
 const lesson=page.locator('#practice'+suffix);
 const first=page.locator('.route:visible a').first();
 const firstId=['05','07','14','19','42'].includes(e.id)?'practice':'brief';
 assert.equal(await first.getAttribute('id'),firstId+suffix,'First action from the book '+e.id);
 assert((await first.boundingBox()).y<(await (firstId==='practice'?link:lesson).boundingBox()).y);
 assert.equal(await lesson.getAttribute('href'),e.current+context);
 assert.equal(await lesson.textContent(),(written?'Задание №'+(Number(e.id)-41)+' целиком':full[e.id]||'Открыть тренажёр')+' →');
 const numbers=pdf&&overview?(e.id==='01'?[4]:[5,79]):row.pages;
 assert.equal(await page.locator('.route:visible p').textContent(),(numbers.length===1?'Страница ':'Страницы ')+numbers.join(', '));
 assert.deepEqual(await page.locator('.route:visible .more a').evaluateAll(links=>links.map(a=>[a.textContent,a.getAttribute('href')])),
  (overview?[]:numbers.filter(p=>p!==number)).map(p=>['с. '+p,practicePath+'?edition='+edition+'&t='+e.id+'&p='+p]));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert((await lesson.boundingBox()).y<850);
 assert((await link.boundingBox()).y<850);
 await link.click();await page.waitForURL(origin+href);
 assert.equal(await page.locator('#edition').inputValue(),edition);
 if(overview){
  assert(await page.locator('#picker').isVisible());
  assert.equal(await page.locator('#choices button').count(),76);
 }else{
  assert(await page.locator('#form').isVisible());
  assert.equal(await page.locator('#page').innerText(),'Стр. '+number+' · '+edition+' стр.');
  const problem=await page.locator('#problem').evaluate(el=>Array.from(el.childNodes,
   n=>n.nodeType===1&&n.classList.contains('fraction')?Array.from(n.children,x=>x.textContent).join('/'):n.textContent).join(''));
  const card=bank.find(c=>c.key===e.id);
  if(e.id==='40'){
   assert.equal(number,31);assert.match(problem,/√56/);
   assert.equal(await page.locator('#course').getAttribute('href'),origin+'/trainers/oge-task7-number-line.html'+context);
  }else{
   assert(card.pages.includes(number));
   assert.equal(await page.locator('#title').textContent(),card.title);
   assert.equal(problem,card.problems[0].question,'First question '+e.id);
   assert.equal(await page.locator('#course').getAttribute('href'),origin+e.current+context);
  }
  assert.equal(await page.locator('#original').getAttribute('href'),origin+e.archived);
  assert.equal(await page.locator('#back').getAttribute('href'),origin+'/books/oge-links.html?edition='+edition+'&p='+number+'#find-topic');
 }
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
const targets=new Set(rows.flatMap(e=>[e.current,e.archived]));
(async()=>{
 // Short practice uses its real HTML. Full-trainer routing fixtures deliberately
 // do not substitute for a mathematical/interactive test of the real trainers.
 const server=http.createServer((req,res)=>{
  const pathname=(req.url||'/').split('?')[0],html=pages.get(pathname);
  if(html){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});return res.end(html);}
  if(targets.has(pathname)){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});return res.end('<!doctype html><title>Routing fixture</title><p id="target">Routing fixture</p>');}
  res.writeHead(404);res.end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,checks=0;
 try{
  browser=await chromium.launch({headless:true});
  const origin='http://127.0.0.1:'+server.address().port;
  for(const width of [320,390,1280])for(const e of rows){
   const page=await browser.newPage({viewport:{width,height:850}});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   const preview=origin+candidate(e);
   if(!active){
    for(const suffix of ['','?mode=old&task=7#step-2','#part','?next=https%3A%2F%2Fexample.org']){
     await page.goto(origin+e.printed+suffix);await page.waitForURL(origin+e.archived+suffix);
     assert.equal(page.url(),origin+e.archived+suffix);
    }
   }
   await page.goto(preview);
   assert.equal(await page.locator('h1').textContent(),e.title);
   assert.equal(await page.locator('#practice').getAttribute('href'),e.current);
   assert.equal(await page.locator('#archive').getAttribute('href'),e.archived);
   assert((await page.locator('#practice').boundingBox()).y<850);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await checkBrief(page,e,origin,'75');await page.goto(preview);
   await checkBrief(page,e,origin,'79');await page.goto(preview);
   await page.locator('label[for=pdf]').click();
   await page.locator('#practice79').click();await page.waitForURL(origin+e.current+'?edition=79');
   await page.goto(preview);
   await page.locator('label[for=litres]').click();
   await page.locator('#practice').click();await page.waitForURL(origin+e.current);
   await page.goto(preview);
   await page.locator('#archive').click();await page.waitForURL(origin+e.archived);
   for(const suffix of ['?mode=old&task=7#step-2','#part','?next=https%3A%2F%2Fexample.org']){
    await page.goto(preview+suffix);await page.waitForURL(origin+e.archived+suffix);
    assert.equal(page.url(),origin+e.archived+suffix);
   }
   assert.deepEqual(errors,[]);checks++;await page.close();
  }
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:850}});
  for(const e of rows){
   const page=await nojs.newPage();
   if(!active){await page.goto(origin+e.printed);await page.waitForURL(origin+e.archived);}
   await page.goto(origin+candidate(e));
   assert(await page.locator('#brief').isVisible());assert(await page.locator('#practice').isVisible());assert(await page.locator('#archive').isVisible());
   assert.equal(await page.locator('#practice').getAttribute('href'),e.current);
   assert.equal(await page.locator('#archive').getAttribute('href'),e.archived);
   await page.locator('label[for=pdf]').click();
   assert(await page.locator('#brief79').isVisible());assert(await page.locator('#practice79').isVisible());
   assert(await page.locator('#brief').isHidden());assert(await page.locator('#archive').isVisible());
   await page.close();
  }
  await nojs.close();
  assert.equal(checks,195);
  console.log('BOOK_ENTRY_PREVIEW_OK — '+checks+' entry/viewport scenarios, 65 no-JS screens, original alias/archive hashes verified; real brief exercises and search checked; full trainer interaction not part of this check.');
  const index=await browser.newPage({viewport:{width:320,height:850}});
  await index.goto(origin+'/books/oge-live/');
  assert.equal(await index.locator('ol li').count(),75);
  assert.deepEqual((await index.locator('ol li a').evaluateAll(links=>links.map(a=>a.getAttribute('href')))).sort(),
   [...rows.map(e=>e.printed),...direct.map(e=>e.current)].sort());
  await index.close();
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
