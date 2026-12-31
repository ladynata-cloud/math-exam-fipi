'use strict';
// Compare five paths through each review. The pupil's text stays the same,
// so a different timestamp cannot hide a lost attempt or a missing help flag.
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const {chromium}=require('playwright');
const {handler}=require('./preview.cjs');
const {proofs}=require('../../ege-profil/masterskaya/proofs.js');
const server=http.createServer(handler);
const errors=[];
const noHelp='На этой странице помощь не открывалась.';
const taskList=Object.entries(proofs).flatMap(([n,items])=>items.map((task,i)=>({
  route:'review/'+n+'/'+(i+1),task
})));

async function reader(browser,base,width){
 const p=await browser.newPage({viewport:{width,height:860},reducedMotion:'reduce',hasTouch:width<600});
 p.setDefaultTimeout(7500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await p.route('**/*',route=>{
   const url=route.request().url();
   if(url.startsWith(new URL(base).origin+'/'))return route.continue();
   errors.push('External request '+url);return route.abort();
 });
 return p;
}
const notes=(p,id)=>p.evaluate(id=>Object.keys(localStorage)
 .filter(k=>k.startsWith('mathExam.studio.1.note.'))
 .map(k=>JSON.parse(localStorage.getItem(k))).filter(n=>n.id===id)
 .map(({time,...content})=>content),id);
async function enter(p,base,{route,task}){
 await p.goto(base+'#'+route);
 await p.locator('.work textarea').waitFor();
 assert.equal(await p.locator('.sample p').textContent(),task.claim);
 assert.equal(await p.locator('.choices button').count(),3);
 assert.equal(await p.locator('.work textarea').inputValue(),'');
 assert.equal(await p.locator('.work details[open],.transfer[open]').count(),0);
}
async function checkChoice(p,task,index){
 const choice=task.choices[index];
 await p.locator('.choices button').nth(index).click();
 const reply=p.locator('.work .response');
 assert.equal((await reply.textContent()).trim(),'','A choice must not reveal a verdict');
 assert.equal(await p.locator('.work .response.success').count(),0);
 await p.locator('.verify-opinion').click();
 assert((await reply.innerText()).includes(choice.feedback.replace(/^Верно[.] /,'')),choice.text);
 assert.equal(await reply.evaluate(el=>el.classList.contains('success')),choice.correct);
}
async function save(p,route){
 assert.deepEqual(await notes(p,route),[],'Nothing should enter the notebook before explicit save');
 await p.locator('.save-panel button').click();
 await p.locator('.save-panel [role=status] a').waitFor();
 const rows=await notes(p,route);
 assert.equal(rows.length,1,route);
 return rows[0];
}
async function checkFive(browser,base){
 const pages=[];
 let runs=0;
 try{
   for(const w of [1280,390,390,1280,390])pages.push(await reader(browser,base,w));
   for(const item of taskList){
     const {task,route}=item;
     const own='Проверю, из чего следует вывод.';
     const good=task.choices.findIndex(c=>c.correct);
     const bad=task.choices.findIndex(c=>!c.correct);
     const rows=[];
     for(const [i,p] of pages.entries()){
       await enter(p,base,item);
       if(i===2||i===3)await p.locator('.extra.transfer > summary').click();
       if(i===3)await p.locator('.transfer details summary').click();
       if(i===4)await p.locator('.work .model summary').click();
       await p.locator('.work textarea').fill(own);
       if(i<=1){
         await p.locator('.options > summary').click();
         if(i===1)await checkChoice(p,task,bad);
         await checkChoice(p,task,good);
       }
       const row=await save(p,route);
       assert.equal(row.first,own,route);
       assert.equal(row.draft,own,route);
       rows.push(row);runs++;
     }
     const [direct,revised,condition,explained,model]=rows;
     assert.notDeepEqual(direct,revised,route+' lost a previous choice');
     for(const [i,row] of [direct,revised].entries()){
       assert.equal(row.opinions.count,i+1,route);
       assert.equal(row.opinions.first,task.choices[i?bad:good].text,route);
       assert.equal(row.opinions.last,task.choices[good].text,route);
     }
     assert.notDeepEqual(condition,explained,route+' did not distinguish the question from its answer');
     assert.notDeepEqual(model,condition,route+' question alone was treated as a model');
     assert.notDeepEqual(model,explained,route+' two solutions were conflated');
     assert.equal(condition.help,noHelp);
     assert.equal(explained.help,'К основной задаче помощь не открывалась.');
     assert.match(model.help,/основной разбор/);
     // A learner can open the model first without ever opening the opinions.
     assert.deepEqual(model.atOpening,{label:'Сверить рассуждение',blank:true,oral:false});
     assert.match(model.before,/Когда открыли «Сверить рассуждение», поле было пустым/);
     assert.doesNotMatch(model.before+' '+model.help,/мнения|комментарий к мнению/);
     assert.equal(model.opinions.count,0);
     assert.equal(condition.atOpening,null);
     assert.equal(model.follow,null);
     for(const row of [condition,explained])assert.equal(row.follow.question,task.extension);
     assert.equal(condition.follow.revealed,false);
     assert.equal(explained.follow.revealed,true);
     assert.notEqual(explained.follow.help,condition.follow.help);
   }
   assert.equal(runs,60);
   console.log('PASS 12 reviews × 5 paths. Different first choices, check counts, transfer question and two distinct solutions.');
 }finally{await Promise.all(pages.map(p=>p.close()));}
}

async function versionsAndExport(browser,base){
 const item=taskList.find(t=>t.route==='review/14/2');
 const {route,task}=item;
 const p=await reader(browser,base,320);
 const a='Сравню стороны.',b='Сначала докажу равенство острых углов.';
 const x='Если поменять рёбра, высота изменится.',y='Диагональ основания и угол прежние, поэтому высота та же.';
 try{
   await enter(p,base,item);
   const main=p.locator('.work textarea'),follow=p.locator('.transfer textarea');
   await main.fill(a);
   await p.locator('.work .model summary').click();
   await main.fill(b);
   await p.locator('.extra.transfer > summary').click();
   await follow.fill(x);
   await p.locator('.transfer details summary').click();
   await follow.fill(y);
   const row=await save(p,route);
   assert.equal(row.first,a);
   assert.equal(row.draft,b);
   assert.equal(row.follow.first,x);
   assert.equal(row.follow.draft,y);
   assert.equal(row.follow.revealed,true);
   assert.equal(row.follow.question,task.extension);
   const unsaved='Эта правка ещё не сохранена.';
   await follow.fill(unsaved);
   assert.equal(await p.locator('.save-panel [role=status] a').count(),0);
   assert.deepEqual(await notes(p,route),[row]);
   await p.locator('a.notebook').click();
   await p.locator('.entry .follow-note').waitFor();await p.reload();
   const entry=p.locator('.entry');
   await entry.waitFor();
   const stored=await entry.locator('.versions').first().innerText();
   assert(stored.includes(a)&&stored.includes(b));
   const extra=await entry.locator('.follow-note').innerText();
   for(const text of [task.extension,x,y])assert(extra.includes(text),text);
   const pending=p.waitForEvent('download');
   await p.locator('#download').click();
   const raw=fs.readFileSync(await (await pending).path(),'utf8');
   for(const text of [task.problem,task.claim,a,b,task.extension,x,y])assert(raw.includes(text),'TXT omitted '+text);
   assert(!raw.includes(unsaved));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   console.log('PASS separate first and revised arguments, explicit save, notebook reload and text download.');

   // The two paper checkboxes are independent, even with no text in the form.
   for(const [index,paper] of ['.work','.transfer'].entries()){
     const next=taskList[index+3];
     await enter(p,base,next);
     await p.locator('.extra.transfer > summary').click();
     await p.locator(paper+' .on-paper').check();
     const record=await save(p,next.route);
     assert.equal(record.oral,index===0);
     assert.equal(record.follow.oral,index===1);
     assert.equal(record.help,noHelp);
     assert.equal(record.follow.revealed,false);
     assert.equal(record.opinions.count,0);
   }
   console.log('PASS oral or written on paper, separate main and transfer responses.');
 }finally{await p.close();}
}
async function reselectedAndDiagrams(browser,base){
 const p=await reader(browser,base,390);
 try{
   const item=taskList.find(t=>t.route==='review/18/2');
   await enter(p,base,item);
   const argument='Подставлю корень в исходное уравнение.';
   await p.locator('.work textarea').fill(argument);
   await p.locator('.options > summary').click();
   const index=item.task.choices.findIndex(c=>c.correct);
   await checkChoice(p,item.task,index);
   const button=p.locator('.choices button').nth(index);
   await button.click();
   assert.equal(await button.getAttribute('aria-pressed'),'false');
   await button.click();
   assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('.work .response').textContent(),'');
   assert(await p.locator('.verify-opinion').isEnabled());
   const row=await save(p,item.route);
   const opinion=item.task.choices[index].text;
   assert.deepEqual(row.opinions,{count:1,first:opinion,last:opinion});
   assert.match(row.status,/После последнего выбора сверки не было\./);
   assert.doesNotMatch(row.status,/Это мнение ещё не сверяли/);
   await p.locator('.save-panel a').click();
   const text=await p.locator('.entry').filter({hasText:argument}).innerText();
   assert.match(text,/После последнего выбора сверки не было\./);
   assert.doesNotMatch(text,/Это мнение ещё не сверяли/);

   for(const route of ['review/17/1','review/14/2']){
     await enter(p,base,taskList.find(t=>t.route===route));
     await p.locator('.challenge > summary').click();
     await p.locator('.challenge .diagram-answer > summary').click();
     const own='Проверю по чертежу № '+route.split('/')[1]+'.';
     await p.locator('.work textarea').fill(own);
     const note=await save(p,route);
     assert.deepEqual(note.atOpening,{label:'Сверить с чертежом',blank:true,oral:false},route);
     assert.equal(note.first,own);
     assert.match(note.before,/Когда открыли «Сверить с чертежом», поле было пустым/);
     assert.match(note.help,/разбор с чертежом/);
     assert.equal(note.follow,null);
     await p.locator('.save-panel a').click();
     const entry=p.locator('.entry').filter({hasText:own});
     const marks=entry.locator('.versions section small');
     assert.match(await marks.first().innerText(),/Сверить с чертежом», поле было пустым/);
     assert.match(await marks.last().innerText(),/разбор с чертежом/);
     assert.doesNotMatch(await entry.innerText(),/К основной задаче помощь не открывалась|Открывался разбор с чертежом/);
   }
   console.log('PASS checked opinion selected again without rechecking, both diagram answers opened before writing.');
 }finally{await p.close();}
}
async function chronology(browser,base){
 const item=taskList.find(t=>t.route==='review/18/2');
 const p=await reader(browser,base,390);
 try{
   await enter(p,base,item);
   await p.locator('.options > summary').click();
   await checkChoice(p,item.task,0);
   const own='Проверю 2 подстановкой.';
   const submitted='Если a = 3, в списке 1 и 2.';
   const main=p.locator('.work textarea'),extra=p.locator('.transfer textarea');
   await main.fill(own);
   await p.locator('.transfer>summary').click();
   await extra.fill(submitted);
   await p.locator('.transfer-answer>summary').click();
   await main.fill('');await extra.fill('');
   await checkChoice(p,item.task,1);
   const row=await save(p,item.route);
   assert.equal(row.opinions.count,2);
   assert.equal(row.atOpening.blank,true);
   assert.equal(row.atOpening.oral,false);
   assert.match(row.before,/поле было пустым/);
   assert.match(row.before,/три мнения, комментарий к мнению/);
   assert.equal(row.first,own);
   assert.equal(row.draft,'');
   assert.equal(row.follow.atOpening.blank,false);
   assert.equal(row.follow.first,submitted);
   assert.equal(row.follow.draft,'');
   assert(!row.follow.before.includes('решение новой задачи'));
   assert.equal(row.follow.revealed,true);
   await p.locator('.save-panel a').click();
   await p.locator('.follow-note').waitFor();
   const record=p.locator('.entry');
   for(const value of [own,submitted,'поле было пустым','Сверок мнений — 2'])assert((await record.innerText()).includes(value));
   const next=taskList.find(t=>t.route==='review/17/2');
   await enter(p,base,next);
   await p.locator('.transfer>summary').click();
   await p.locator('.transfer-answer>summary').click();
   await extra.fill('P не середина.');await p.locator('.transfer-answer>summary').click();
   const after=await save(p,next.route);
   assert.equal(after.follow.atOpening.blank,true);
   assert.match(after.follow.before,/поле было пустым/);
   assert.match(after.follow.before,/решение новой задачи/);
   assert.equal(after.atOpening,null);
   console.log('PASS blank before opinions, correction, erase, second check and blank before transfer answer.');
 }finally{await p.close();}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
   await savedBeforeHelp(browser,base);
   await retryWithoutOpinions(browser,base);
   await reselectedAndDiagrams(browser,base);
   await chronology(browser,base);
   await versionsAndExport(browser,base);
   await checkFive(browser,base);
   assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

async function retryWithoutOpinions(browser,base){
 const p=await reader(browser,base,320);
 try{
   for(const [i,item] of taskList.entries()){
     await enter(p,base,item);
     const retry=p.locator('.retry-alone button');
     assert(await retry.isHidden());
     await p.locator('.work textarea').fill('Мой первый довод.');
     const source=i%2?'.options':'.model';
     await p.locator(source+' > summary').click();
     await retry.waitFor();
     await p.locator('.work textarea').fill('После обсуждения.');
     await retry.click();
     assert(await p.locator('.transfer h2').evaluate(el=>document.activeElement===el));
     assert(await retry.isHidden());
     assert.equal(await p.locator('.work details[open],.transfer-answer[open]').count(),0);
     assert.equal(await p.locator('.transfer textarea').inputValue(),'');
     assert.deepEqual(await notes(p,item.route),[]);
     await p.locator('.transfer textarea').fill('Я нашёл другой способ.');
     await p.locator('.save-panel button').click();
     await p.locator('.save-panel a').waitFor();
     const [n]=await notes(p,item.route);
     assert.equal(n.first,'Мой первый довод.');
     assert.equal(n.draft,'После обсуждения.');
     assert(n.help.includes(i%2?'три мнения':'основной разбор'));
     assert.equal(n.follow.question,item.task.extension);
     assert.equal(n.follow.draft,'Я нашёл другой способ.');
     assert.equal(n.follow.revealed,false);
     assert.equal(n.opinions.count,0);
   }
   console.log('PASS 12 optional transfers, hidden solutions, keyboard focus and retained opening history');
 }finally{await p.close();}
}

// Viewing another answer can change the next saved copy, never an earlier one.
async function savedBeforeHelp(browser,base){
 const p=await reader(browser,base,390);
 try{
   for(const route of ['review/17/1','review/14/2']){
     await enter(p,base,taskList.find(t=>t.route===route));
     await p.locator('.work textarea').fill('Моя первая версия.');
     const initial=await save(p,route);
     assert.equal(initial.help,noHelp);
     await p.locator('.transfer>summary').click();
     await p.locator('.transfer textarea').fill('Проверю другое условие.');
     await p.locator('.transfer-answer summary').click();
     await p.locator('.transfer textarea').fill('Теперь получилось иначе.');
     const copy=async()=>{
       await p.locator('.save-panel button').click();
       await p.locator('.save-panel a').waitFor();
       return notes(p,route);
     };
     const two=await copy();
     assert.equal(two.length,2);
     assert(two.some(t=>!t.follow));
     const next=two.find(t=>t.follow);
     assert.equal(next.help,'К основной задаче помощь не открывалась.');
     assert.equal(next.follow.revealed,true);
     assert.equal(next.follow.first,'Проверю другое условие.');
     assert.equal(next.follow.draft,'Теперь получилось иначе.');
     await p.locator('.challenge>summary').click();
     await p.locator('.diagram-answer summary').click();
     const three=await copy();
     assert.equal(three.length,3);
     assert.deepEqual(three.find(t=>!t.follow),initial);
     assert.deepEqual(three.find(t=>t.follow&&!t.help.includes('чертежом')),next);
     assert(three.some(t=>t.help.includes('чертежом')&&t.follow.revealed));
   }
   console.log('PASS two independent help histories, three immutable saved versions for each diagram.');
 }finally{await p.close();}
}
