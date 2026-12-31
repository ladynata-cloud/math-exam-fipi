// Run from the repository with Playwright and Chromium. Only synthetic student data.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),file='/trainers/fractions-to-equations.html';
const answers=[['8','7/12','8/15','13/24','0,7'],['9','11/24','11/18','0.3','13/20'],['15','9/20','7/24','8/15','17/24'],['15','5/24','7/12','1/2','13/21']];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{
 try{
   const url=new URL(req.url,'http://localhost');let src=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(src!==root&&!src.startsWith(root+path.sep))throw Error();
   if(fs.statSync(src).isDirectory())src=path.join(src,'index.html');
   if(!mime[path.extname(src)])throw Error();
   res.setHeader('content-type',mime[path.extname(src)]);res.end(fs.readFileSync(src));
 }catch{res.statusCode=404;res.end()}
});
const checkFit=async(page,where)=>{
 const delta=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 assert(delta<=1,where+' overflow '+delta);
};
const settled=page=>page.evaluate(()=>navigator.locks?.request('mathExam.fractionsToEquations.v1',()=>{}));
const submit=async(page,field,str)=>{await page.fill(field,str);await page.press(field,'Enter');await settled(page)};
const txt=(p,s)=>p.locator(s).innerText();
const choose=async(p,n)=>{await p.locator('#path button').nth(n-1).click();await settled(p)};
const click=async(p,s)=>{await p.getByRole('button',{name:s,exact:true}).click();await settled(p)};
async function exercise(page,href){
 await page.goto(href);
 await checkFit(page,'start');
 await page.fill('#answer','not a number');
 assert(!await page.evaluate(()=>JSON.stringify(localStorage).includes('not a number')));
 await page.fill('#answer','');
 await choose(page,2);
 for(const bad of ['1/0','7/12tail','7e12','0,5.3','7/12/1']){
  await submit(page,'#answer',bad);assert.match(await txt(page,'#feedback'),/Попытка не засчитана/);
 }
 await submit(page,'#answer','2/10');
 await click(page,'Что проверить?');assert.match(await txt(page,'#feedback'),/Знаменатель/);
 await page.fill('#answer','7/');
 await click(page,'Разобрать по шагам');
 await submit(page,'#part','24');assert.match(await txt(page,'#reply'),/наименьший/);
 await submit(page,'#part','12');
 await page.fill('#part','9');await settled(page);
 await page.reload();
 assert.equal(await page.inputValue('#answer'),'7/');
 assert.equal(await page.inputValue('#part'),'9');
 assert.match(await txt(page,'#guideBody'),/Первая дробь/);
 await checkFit(page,'hint');
 if(process.env.MX_INSPECT)await page.screenshot({path:process.env.MX_INSPECT+'-hint-'+page.viewportSize().width+'.png',fullPage:true});
 for(const a of ['9','2','7'])await submit(page,'#part',a);
 await click(page,'Записать ответ');
 assert.equal(await page.inputValue('#answer'),'7/');
 await submit(page,'#answer','14/24');assert.match(await txt(page,'#feedback'),/С опорой/);
 assert.match(await txt(page,'#summary'),/Без подсказки решено 0/);
 await click(page,'Похожая задача без помощи');assert.match(await txt(page,'#question'),/ВАРИАНТ Б/i);
 const back=page.getByRole('button',{name:'← Назад к заданию 2 · А',exact:true});
 await page.fill('#answer','11/');await settled(page);
 await page.reload();
 assert.match(await txt(page,'#question'),/ВАРИАНТ Б · 2 ИЗ 5/i);
 assert.equal(await page.inputValue('#answer'),'11/');
 assert.equal(await back.count(),1);

 // Choosing a print variant and reloading the teacher view must not switch
 // the exercise or remove its way back when the learner resumes.
 await page.click('#switch');await page.locator('#teacher:visible').waitFor();
 await page.getByRole('button',{name:'Вариант В',exact:true}).press('Enter');
 await page.reload();await page.locator('#teacher:visible').waitFor();
 assert.match(await page.inputValue('#url'),/#set-C$/);
 assert.match(await txt(page,'#worksheet .tag'),/ВАРИАНТ В/i);
 assert.match(await page.textContent('#solutions .tag'),/ВАРИАНТ В/i);
 await page.click('#switch');await page.locator('#student:visible').waitFor();
 assert.match(await txt(page,'#question'),/ВАРИАНТ Б · 2 ИЗ 5/i);
 assert.equal(await page.inputValue('#answer'),'11/');
 assert.equal(await back.count(),1);

 const shared=await page.context().newPage();
 try{
   await shared.goto(href+'#set-C');
   assert.match(await txt(shared,'#question'),/ВАРИАНТ В/i);
   assert.equal(await shared.getByRole('button',{name:'← Назад к заданию 2 · А',exact:true}).count(),0);
 }finally{await shared.close()}
 await submit(page,'#answer','11/24');assert.match(await txt(page,'#feedback'),/С первой попытки/);
 await back.press('Enter');await settled(page);
 assert.match(await txt(page,'#question'),/ВАРИАНТ А · 2 ИЗ 5/i);
 assert.match(await txt(page,'#feedback'),/С опорой/);
 await page.reload();assert.equal(await back.count(),0);
 await page.locator('#chooser summary').click();await click(page,'Вариант Б');
 await choose(page,3);await submit(page,'#answer','1');await submit(page,'#answer','11/18');
 assert.match(await txt(page,'#feedback'),/После исправления/);
 await choose(page,4);await click(page,'Показать решение');
 await submit(page,'#answer','3/10');assert.match(await txt(page,'#feedback'),/Разбор открыт/);
 await checkFit(page,'solved equation');
 await choose(page,5);await click(page,'Разобрать по шагам');
 await submit(page,'#part','-');assert.match(await txt(page,'#reply'),/двух частей/);
 await submit(page,'#part','+');assert.match(await txt(page,'#guideBody'),/Общая доля/);
 await click(page,'К своему примеру');await checkFit(page,'story');
 await page.click('#switch');await page.waitForSelector('#teacher:visible');
 const choice=page.getByRole('button',{name:'Вариант В',exact:true});
 await choice.press('Enter');assert.match(await page.inputValue('#url'),/#set-C$/);
 assert.equal(await choice.evaluate(node=>document.activeElement===node),true);
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'url');
 assert.equal(await page.locator('#worksheet li').count(),5);
 assert.equal(await page.locator('#solutions li').count(),5);
 await checkFit(page,'teacher');
 await page.evaluate(()=>{window.print=()=>{}});
 if(process.env.MX_INSPECT)await page.pdf({path:process.env.MX_INSPECT+'-list.pdf',format:'A4'});
 await page.click('#printA');await settled(page);assert.match(await page.textContent('#print'),/Ключи и проверка/);
 if(process.env.MX_INSPECT)await page.pdf({path:process.env.MX_INSPECT+'-key.pdf',format:'A4'});
 await page.click('#printQ');assert.doesNotMatch(await page.textContent('#print'),/Ключи|подстановкой:/);
 await page.click('#open');await page.waitForSelector('#student:visible');
 assert.match(await txt(page,'#question'),/ВАРИАНТ В/i);
 await submit(page,'#answer','15');
 assert.match(await txt(page,'#feedback'),/С опорой/);
 await page.click('#clear');await page.click('#yes');await settled(page);
}
async function variants(page,href){
 for(const [j,variant] of answers.entries()){
   await page.goto(href+'#set-'+'ABCR'[j]);
   for(const [k,str] of variant.entries()){
     await choose(page,k+1);await submit(page,'#answer',str);
     assert.match(await txt(page,'#feedback'),/С первой попытки/,j+'-'+k);
     await checkFit(page,'solution '+j+'-'+k);
   }
   assert.match(await txt(page,'#summary'),/Без подсказки решено 5 из 5/);
   assert.match(await txt(page,'#end'),/Вариант завершён/);
 }
}
async function entrances(page,origin){
 await page.goto(origin+'/');await page.waitForSelector('#mx-school-query');
 for(const query of ['Виленкин 5 § 35','Виленкин 5 пункт 35']){
   await submit(page,'#mx-school-query',query);
   await page.waitForSelector('#mx-school-answer a[href*="v5-unit/35"]');
   assert.equal((await txt(page,'#mx-school-answer')).includes('Возможно'),query.includes('§'));
 }
 for(const id of ['drobi','uravneniya']){
   await page.goto(origin+'/#'+id);
   await page.locator('#'+id+' a[href="'+file+'"]').click();await page.waitForURL(origin+file);
   await checkFit(page,id);
 }
 await page.goto(origin+'/#learning-journey');
 await page.selectOption('#sj-topic','fractions');
 assert.equal(await page.locator('#sj-resources a[href="'+file+'"]').count(),1);
 await page.goto(origin+'/pedagogam/');
 await submit(page,'#mx-school-query','общий знаменатель');
 await page.waitForSelector('#mx-school-answer a[href$="#fraction-common"]');
 await page.locator('#mx-school-answer a[href$="#teacher"]').click();
 await page.waitForSelector('#teacher:visible');
 const task=origin+'/trainers/oge-task6-fractions.html';
 await page.goto(origin+'/#ekzameny');
 await page.locator('#ekzameny a[href$="/oge-task6-fractions.html"]').click();
 await page.waitForURL(task);
 await page.click('#hintToggle');await page.fill('#ans','5/');await page.fill('#stepAnswer','17/');
 await page.click('#settings summary');
 await page.getByRole('link',{name:'Потренировать общий знаменатель',exact:true}).click();
 await page.locator('[data-oge6-return]').click();
 await page.waitForSelector('#hintPanel:visible');
 assert.equal(await page.inputValue('#ans'),'5/');assert.equal(await page.inputValue('#stepAnswer'),'17/');
 await page.goto(origin+'/#otkryt-21');await page.waitForSelector('#home-view-link:visible');
 assert.equal(await page.getAttribute('#home-view-link','href'),task);
 await page.frameLocator('#home-view-stage iframe:visible').locator('#ans').waitFor();
 await page.goto(origin+'/');await submit(page,'#mx-school-query','ОГЭ 6 дроби');
 await page.locator('#mx-school-answer a[href$="/oge-task6-fractions.html"]').click();await page.waitForURL(task);
}
async function tabs(context,href){
 const a=await context.newPage(),b=await context.newPage();
 await a.goto(href+'#set-A');
 await b.goto(href+'#set-B');
 await submit(a,'#answer','8');
 await choose(a,2);
 await click(a,'Разобрать по шагам');
 await submit(a,'#part','12');
 await a.fill('#part','9');
 await a.fill('#answer','7/');
 await submit(b,'#answer','9');
 assert.match(await txt(b,'#feedback'),/С первой попытки/);
 await a.reload();
 assert.match(await txt(a,'#question'),/ВАРИАНТ А · 2 ИЗ 5/i);
 assert.match(await txt(a,'#summary'),/Без подсказки решено 1 из 5/);
 assert.equal(await a.inputValue('#answer'),'7/');
 assert.equal(await a.inputValue('#part'),'9');
 assert.match(await txt(a,'#guideBody'),/Первая дробь/);
 for(const value of ['9','2','7'])await submit(a,'#part',value);
 await click(a,'Записать ответ');
 await submit(a,'#answer','7/12');
 assert.match(await txt(a,'#feedback'),/С опорой/);
 await b.reload();
 assert.match(await txt(b,'#question'),/ВАРИАНТ Б/i);
 assert.match(await txt(b,'#summary'),/Без подсказки решено 1 из 5/);

 await a.goto(href+'#set-C');
 await b.goto(href+'#set-C');
 await submit(a,'#answer','5');
 await submit(b,'#answer','15');
 assert.match(await txt(b,'#feedback'),/После исправления/);
 await a.fill('#answer','999');await settled(a);
 assert.match(await txt(a,'#feedback'),/После исправления/);
 assert.equal(await a.inputValue('#answer'),'15');

 await choose(a,4);await choose(b,4);
 await click(b,'Показать решение');
 await submit(a,'#answer','8/15');
 assert.match(await txt(a,'#feedback'),/Разбор открыт/);
 assert.match(await txt(a,'#summary'),/Без подсказки решено 1 из 5/);

 await a.click('#clear');await a.click('#yes');await settled(a);
 await choose(b,2);
 await submit(b,'#answer','9/20');
 await a.goto(href+'#set-A');
 assert.match(await txt(a,'#summary'),/Без подсказки решено 0 из 5/);
 await b.reload();
 assert.match(await txt(b,'#summary'),/Без подсказки решено 1 из 5/);

 await choose(a,1);
 await a.fill('#answer','8');await settled(a);
 await b.click('#clear');await b.click('#yes');await settled(b);
 await b.goto(href+'#set-B');await choose(b,2);
 await submit(b,'#answer','11/24');
 await a.evaluate(()=>{
   const form=document.getElementById('answerForm');
   form.requestSubmit();form.requestSubmit();
 });
 await settled(a);
 assert.equal(await a.inputValue('#answer'),'');
 assert.match(await txt(a,'#summary'),/Без подсказки решено 0 из 5/);
 await b.click('#clear');await b.click('#yes');await settled(b);

 await a.goto(href);await a.goto(href+'#set-A');
 await b.goto(href);await b.goto(href+'#set-B');
 if(await a.evaluate(()=>typeof navigator.locks?.request==='function')){
   await choose(a,1);await choose(b,1);
   // Schedule both native form submissions at the same wall time in two pages.
   const runAt=Date.now()+200;
   await Promise.all([[a,'8'],[b,'9']].map(([page,value])=>page.evaluate(({runAt,value})=>{
     document.getElementById('answer').value=value;
     setTimeout(()=>document.getElementById('answerForm').requestSubmit(),Math.max(0,runAt-Date.now()));
   },{runAt,value})));
   for(const page of [a,b])await page.getByText('Верно. С первой попытки.',{exact:false}).first().waitFor();
   await a.reload();await b.reload();
   for(const page of [a,b])assert.match(await txt(page,'#summary'),/Без подсказки решено 1 из 5/);
 }
 await a.close();await b.close();
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true});
  for(const width of [320,360,1280]){
    const context=await browser.newContext({viewport:{width,height:820}});
    await context.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('file:')?r.continue():r.abort());
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(4500);page.on('pageerror',e=>errors.push(String(e)));
    await exercise(page,origin+file);await variants(page,origin+file);
    await entrances(page,origin);
    assert.deepEqual(errors,[]);
    await context.close();
    const shared=await browser.newContext({viewport:{width,height:820}});
    await shared.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await tabs(shared,origin+file);
    await shared.close();
    console.log(width+'px OK');
  }
  const repeat=await browser.newContext();
  const day=await repeat.newPage();
  const start=Date.parse('2026-12-27T04:00:00Z'),delay=2*86400000;
  await day.clock.setFixedTime(start);
  await day.goto(origin+file);
  for(const [k,str] of answers[0].entries()){
   await choose(day,k+1);await submit(day,'#answer',str);
  }
  await day.clock.setFixedTime(start+delay-1);
  await click(day,'К вариантам');
  assert.match(await txt(day,'#later'),/Попробуй повторение с/);
  await day.locator('#chooser summary').click();
  await day.clock.setFixedTime(start+delay);
  await click(day,'К вариантам');
  await day.getByText('Повторение уже доступно.',{exact:true}).waitFor();
  assert.match(await txt(day,'#later'),/Прошло два дня/);
  await click(day,'Повторение');
  assert.match(await day.textContent('#later'),/Прошло два дня/);
  await submit(day,'#answer','15/0');
  assert.match(await day.textContent('#later'),/Прошло два дня/);
  await submit(day,'#answer','15');
  assert.match(await day.textContent('#later'),/через два дня или позже/);
  await repeat.close();

  const early=await browser.newContext();
  const practice=await early.newPage();
  await practice.clock.setFixedTime(start);
  await practice.goto(origin+file+'#set-R');
  await practice.locator('#answer:visible').waitFor();
  assert.match(await practice.textContent('#later'),/После первого варианта/);
  await submit(practice,'#answer','15');
  assert.match(await practice.textContent('#later'),/Вариант считается тренировкой/);
  await practice.clock.setFixedTime(start+3*86400000);
  await practice.reload();
  await practice.locator('#question h2').waitFor();
  assert.match(await practice.textContent('#later'),/Вариант считается тренировкой/);
  await early.close();
  const offline=await browser.newContext({offline:true,viewport:{width:360,height:720}});
  const tab=await offline.newPage();tab.setDefaultTimeout(4500);
  const online=await browser.newPage();
  await online.goto(origin+file);
  await online.fill('#answer','1938577/11553');
  await online.click('#switch');
  await online.locator('#keys summary').click();
  const [download]=await Promise.all([online.waitForEvent('download'),online.click('#download')]);
  const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mx-fractions-'));
  try{
    const saved=path.join(tmp,'lesson.html');
    await download.saveAs(saved);
    const source=fs.readFileSync(saved,'utf8');
    assert.doesNotMatch(source,/<script\b[^>]*\bsrc\s*=|1938577/i);
    assert.doesNotMatch(source.split('<script>')[0],/<li>/i);
    await exercise(tab,pathToFileURL(saved).href);
  }finally{fs.rmSync(tmp,{recursive:true,force:true});await online.close()}
  await offline.close();
  const noLocks=await browser.newContext({viewport:{width:360,height:720}});
  await noLocks.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  await noLocks.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await tabs(noLocks,origin+file);
  await noLocks.close();
  const blocked=await browser.newContext();await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}));
  const no=await blocked.newPage();await no.goto(origin+file);
  await submit(no,'#answer','8');assert.match(await txt(no,'#feedback'),/С первой попытки/);assert.match(await txt(no,'#storage'),/открытой вкладке/);
  console.log('FRACTIONS_EQUATIONS_OK');
 }finally{if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
