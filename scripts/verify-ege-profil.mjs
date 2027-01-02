// Run with node scripts/verify-ege-profil.mjs using the profile-start Playwright setup.
import './verify-profile-bank.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import math from '../ege-profil/shared/math-parser.js';
import store from '../ege-profil/shared/profile-store.js';
import map from '../ege-profil/exam-map.js';

for(const [mode,s,t] of [
  ['blank1','−12,50','-12.5'],['angles','-3π/2','-1,5pi'],['angles','π/3,5π/3','5pi/3; π/3'],
  ['angles','π/2 0 π/3 2 π','0; π/3; π/2; 2π'],['angles','π/2 π/3','π/3;π/2'],
  ['radical','(2 - √12)/2','1 - √3'],['radical','-3√5/2','-√45/2'],
  ['radical','arctg(2/4)','arctan 0.5'],['radical','√2 * √3','sqrt(6)'],
  ['intervals','(-inf; 2 - √3] U {1} U (4; +inf)','{1} ∪ (4;∞) ∪ (-∞; (4-√12)/2]'],
  ['intervals','(1; 3) U {3} U (3;5]','(1;5]']
])assert(math.equal(mode,s,t),s);
assert(math.parseBlank1('1/4').formatOnly);
assert(math.parseIntervalSet('[√2;131836323/93222358]').ok);
assert(!math.parseIntervalSet('[131836323/93222358;√2]').ok);
assert(math.equal('angles','0 π','{0; π}'));
assert(!math.parseRadicalExpr('arccos(√5/2)').ok);
assert(!math.parseAngleSet('π/3;2π/6').ok);
for (const raw of ['[5;2]','[1;1]','[0;+∞]','[3;NaN)'])assert(!math.parseIntervalSet(raw).ok,raw);
for (const raw of ['','1 2','√−1','1/0','sin(2)','3,4.1','arcsin 2','2;alert(1)'])assert(!math.parseRadicalExpr(raw).ok,raw);
assert(!math.equal('radical','1.73205','√3'));
assert(!math.equal('radical','arccos(1)/2','arccos(1/2)'));
assert(!math.equal('radical','arctan(1)+1','arctan(2)'));
assert(!math.equal('intervals','(1;2) U (2;4)','(1;4)'));

const legacy=new Map([
  ['mathExam:book:practice:1:profile:2','{"record":["done"]}'],
  ['mathExam:book:practice:2:base:3','{"input":"1"}'],
  ['MathExam:Profil:extra:2027:v3','{"progress":{"4":{"correct":3,"attempts":4}}}'],
  ['mathExam:ege:profile:proof30:v1','{"items":{"15.1":{"stage":"done"}}}'],
  ['mathexam:book:20261212:pro','{"work":{"4":{"checked":true}}}'],
  ['mathexam-ege19-cards-lab-v1','{"done":[1,2,3]}'],
  ['mathExam.profile.partTwo.v1.p2-15-projection-1','{"attemptCount":2}'],
  ['mathExamCourseProgress.v1','{"derivative-t8":{"total":3}}'],
  ['mathExam.studio.1.due17','{"date":42}'],
  ['mathexam.ege.mixed.2027.v1.profile','{"by":{"9":{"seen":1,"solo":1}}}']
]);
const memory=new Map(legacy);
const storage={get length(){return memory.size;},key:i=>[...memory.keys()][i],
  getItem:key=>memory.get(key),setItem:(k,v)=>memory.set(k,v)};
let time=1000;
const progress=store.create(storage,()=>time);
for(const no of [2,4,8,9,13,14,15,17,19])assert.equal(progress.get(no).status,'in_progress');
assert.equal(progress.get(3).status,'unseen');
assert.equal(store.create(storage).get(4).attempts,4);
for(const [k,v] of legacy)assert.equal(memory.get(k),v);
const record=(stage,id,extra={})=>progress.record(13,{stage,id,source:'extra',correct:true,...extra});
record('solo','wrong',{correct:false,errorTag:'odz_lost'});
assert.equal(record('solo','wrong').status,'assisted_pass');
record('solo','warm',{difficulty:'warmup'});
assert.equal(progress.get(13).cleanSolves,0);
record('solo','independent');
record('solo','independent');
assert.equal(progress.get(13).cleanSolves,1);
assert.equal(record('transfer','t',{assisted:true}).revisitDueAt,null);
const due=record('transfer','new').revisitDueAt;
assert.equal(due,time+72*3600000);
time=due-1;
assert.equal(record('revisit','early').status,'clean_pass');
time=due;
assert.equal(record('revisit','early').status,'clean_pass');
assert.equal(record('revisit','new').status,'mastered');
assert.equal(store.create(null).persistent,false);
const alternate={version:1,currentId:13,tasks:{13:{...progress.get(13),
  practice:{attempts:4,correct:2,points:3},recent:[null]}}};
memory.set(store.KEY,JSON.stringify(alternate));
const restored=store.create(storage,()=>time);
assert.equal(restored.get(13).status,'mastered');
assert.equal(restored.get(13).revisitDueAt,due);
assert.deepEqual(restored.load('extra').practice[13],{tries:4,score:3});
restored.save('lab',{idx:3});
assert.deepEqual(store.create(storage,()=>time).load('lab'),{idx:3});
const future='{"version":2,"tasks":{}}';
memory.set(store.KEY,future);
store.create(storage).record(13,{id:'new',stage:'solo',correct:true});
assert.equal(memory.get(store.KEY),future);

const root=realpathSync(fileURLToPath(new URL('..',import.meta.url)));
const server=createServer((req,res)=>{
  try {
    let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(statSync(file).isDirectory())file=resolve(file,'index.html');
    file=realpathSync(file);
    assert(file.startsWith(root+sep));
    const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
    res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
    res.end(readFileSync(file));
  }catch{res.writeHead(404).end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:390,height:866},locale:'ru-RU'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  page.setDefaultTimeout(7000);
  const book=origin+'/books/ege/profile';
  await page.goto(book+'-13.html');
  assert.equal(await page.locator('.sheet:visible').count(),0);
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.sheet:visible').count(),2);
  await page.emulateMedia({media:'screen'});
  await page.click('#openNotes');
  assert.equal(await page.locator('.sheet:visible').count(),2);
  assert(await page.evaluate(()=>ProfileStore.load('lesson13',{}).work[0].seen));
  await page.goto(book+'-19.html');
  assert(await page.locator('#compareProof').isDisabled());
  assert(await page.locator('#sample').isHidden());
  assert.equal(await page.inputValue('#smallS'),'');
  assert.equal(await page.locator('#blueValues input').count(),0);
  await page.goto(book+'.html#practice-a-13');
  assert.equal(await page.locator('article .more-formats').count(),19);
  assert.equal(await page.locator('.idea-options button').count(),76);
  assert.equal(await page.locator('dialog iframe').count(),0);
  const second=await page.context().newPage();
  await second.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await second.goto(book+'.html#practice-a-13');
  await second.waitForSelector('#work-value');
  await page.fill('#work-value','π/3');
  await second.fill('#work-value','π/3;5π/3');
  await second.click('#work-check');
  assert.equal(await page.evaluate(()=>ProfileStore.get(13).attempts),0);
  await second.close();
  for(const [step,bad,good] of [
    [0,'π/3; π; 5π/3','5π/3; π/3'],[1,'π/6; 5π/6; 3π/2','π/6; 5π/6'],[2,'−2π/3; 0; 2π/3','−2π/3; 2π/3']
  ]){
    await page.fill('#work-value',bad);
    await page.click('#work-check');
    const feedback=await page.innerText('#work-feedback');
    assert.match(feedback,/Пока неверно/);
    assert.doesNotMatch(feedback,/знаменатель/);
    if(step===1){
      await page.click('#work-question');
      assert.match(await page.innerText('#work-feedback'),/знаменатель/);
    }
    assert(await page.evaluate(()=>ProfileStore.get(13).errorTags.includes('odz_lost')));
    await page.fill('#work-value',good);
    await page.click('#work-check');
    assert.match(await page.innerText('#work-feedback'),step===1?/с помощью/:/после исправления/);
    if(step===0)await page.click('#work-next');
    if(step===1){
      await page.click('#work-compare');
      await page.getByRole('button',{name:'Всё обосновал'}).click();
      await page.getByRole('button',{name:'Потренироваться сейчас'}).click();
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  const routes=Object.entries(map.LEGACY_HASH_REDIRECTS);
  assert.equal(routes.length,39);
  const headings=new Map();
  for(const column of [0,1]) {
    for(const pair of routes){
      const hash=pair[column],id=hash.slice(8);
      const no=map.forLesson(id).number;
      assert.equal(map.writtenHref(id),'/ege-profil/part-two/'+pair[1]);
      const url=origin+'/ege-profil/part-two/'+hash;
      await page.goto(url);
      await page.waitForFunction(id=>[...document.querySelectorAll('#main a[href*="#task/"]')].some(a=>a.hash.startsWith('#task/'+id+'-')),map.lessonId(id));
      const h=await page.innerText('#main h1');
      assert(h && !h.includes('не найдено'),url);
      if(column===0)headings.set(pair[0],h);
      else assert.equal(h,headings.get(pair[0]),url);
      assert.equal(Number(pair[1].match(/\/t(\d+)/)[1]),no);
    }
  }
  // Two tabs can start with the same public givens before either record exists.
  const other=await context.newPage();
  other.on('pageerror',e=>errors.push(e.message));
  for(const tab of [page,other]){
    await tab.addInitScript(()=>{Math.random=()=>0.487;});
    await tab.goto(book+'-extra.html?task=1');
  }
  const answer=await page.evaluate(()=>ProfileBank.generate(1,'exam',+document.querySelector('#task-text').dataset.seed).answer);
  for(const tab of [page,other]){
    await tab.fill('#short-answer',answer);
    await tab.click('#check-short');
  }
  assert.match(await page.innerText('#feedback'),/В зачёт 1 из 1/);
  assert.match(await other.innerText('#feedback'),/В зачёт 0 из 1/);
  assert.equal(await other.evaluate(()=>ProfileStore.load('extra').practice[1].score),1);
  assert.equal(await other.evaluate(()=>ProfileStore.get(1).cleanSolves),1);
  // A hint in tab A must count in tab B, even if tab A never submits.
  for(const tab of [page,other]) await tab.goto(book+'-extra.html?task=8');
  const sharedTask=await page.innerHTML('#task-visual');
  assert.equal(await other.innerHTML('#task-visual'),sharedTask);
  const derivative=await page.evaluate(()=>ProfileBank.generate(8,'exam',+document.querySelector('#task-text').dataset.seed).answer);
  await page.click('#hint');
  assert.equal(await other.evaluate(()=>ProfileStore.get(8).attempts),0);
  await page.reload();
  assert.notEqual(await page.innerHTML('#task-visual'),sharedTask);
  await other.fill('#short-answer',derivative);
  await other.click('#check-short');
  assert.match(await other.innerText('#feedback'),/Решено с опорой. В зачёт 0 из 1/);
  assert.equal(await other.evaluate(()=>ProfileStore.get(8).cleanSolves),0);
  // A submitted wrong value is an attempt, not a request for help.
  // Keep the original task open in the second tab for the entire sequence.
  for (const [number,action] of [[4,'#show-model'],[5,'#check-short']]) {
    for(const tab of [page,other]) await tab.goto(book+'-extra.html?task='+number);
    const prior=await other.innerText('#task-text');
    const value=await other.evaluate(no=>ProfileBank.generate(no,'exam',+document.querySelector('#task-text').dataset.seed).answer,number);
    if(action==='#check-short')await page.fill('#short-answer','777');
    await page.click(action);
    assert.equal(await page.evaluate(no=>ProfileStore.load('extraHelp',{})[no]?.length||0,number),number===4?1:0);
    assert.equal(await page.evaluate(no=>ProfileStore.load('extraErrors',{})[no]?.length||0,number),number===5?1:0);
    await page.click('#next');
    assert.notEqual(await page.innerText('#task-text'),prior);
    await page.click('#show-model');
    await page.click('#next');
    assert.notEqual(await page.innerText('#task-text'),prior);
    await other.fill('#short-answer',value);
    await other.click('#check-short');
    assert.match(await other.innerText('#feedback'),number===4?/Решено с опорой. В зачёт 0 из 1/:/После исправления без подсказки. В зачёт 0 из 1/);
    const progress=await other.evaluate(no=>ProfileStore.get(no),number);
    assert.equal(progress.assistedSolves,number===4?1:0);
    assert.equal(progress.correctedSolves||0,number===5?1:0);
    assert.equal(await other.evaluate(no=>ProfileStore.get(no).cleanSolves,number),0);
  }
  // Opening a fifth hint must not erase the first one.
  for(const tab of [page,other]) await tab.goto(book+'-extra.html?task=13');
  assert.equal(await page.innerText('#task-text'),await other.innerText('#task-text'));
  for(let i=0;i<6;i++){
    await page.click('#hint');
    await page.click('#next');
  }
  assert.equal(await other.evaluate(()=>ProfileStore.load('extraHelp',{})[13].length),6);
  const fields=await other.evaluate(()=>ProfileBank.generate(13,'exam',+document.querySelector('#task-text').dataset.seed).fields);
  for(const field of fields) {
    const input=other.locator('#answer-'+field.id);
    if(field.options) await input.selectOption(String(field.answer));
    else await input.fill(String(field.answer));
  }
  await other.click('#check-written');
  assert.match(await other.innerText('#feedback'),/Решено с опорой. В зачёт 0 из/);
  assert.equal(await other.evaluate(()=>ProfileStore.get(13).cleanSolves),0);
  await other.close();
  assert.deepEqual(errors,[]);
  console.log('PROFILE_2027_OK — parser, migration, delayed review, book practice, 78 written lesson routes');
}finally{
  await browser?.close();
  server.closeAllConnections();
  server.close();
}
