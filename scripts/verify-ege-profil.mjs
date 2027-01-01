// Run from the repository root. Use --browser for real pages (requires Playwright).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import math from '../ege-profil/shared/math-parser.js';
import createStore from '../ege-profil/shared/profile-store.js';
import map from '../ege-profil/exam-map.js';

const {parseBlank1:blank,parseRadicalExpr:exact,parseIntervalSet:set,parseAngleSet:angles}=math;
const eq=(parse,a,b)=>{
  const x=parse(a),y=parse(b);
  assert(x.ok && y.ok,JSON.stringify([a,x,b,y]));
  assert.equal(x.key,y.key);
};
eq(blank,'−0,250','-0.25');
eq(blank,'-0','0');
for (const raw of ['1/4','1 / 0','1 2','1e4','','.','12,','3.4.5']) {
  assert.equal(blank(raw).ok,false);
  assert.equal(blank(raw).countsAttempt,false);
}
eq(angles,'-3π/2','-1,5pi');
eq(angles,'π/3 π','π/3; π');
eq(angles,'-1/2 π; 2 π','-π/2; 2π');
eq(angles,'pi/3; -π; 0','0 -1pi 2π/6');
eq(angles,'π/2,3π/2','1/2π; 1,5π');
for(const s of ['π;π','π/2;0,5pi','1; 2; 3','π/0','π;']) assert.equal(angles(s).ok,false);
eq(exact,'(2 - √12)/2','1 − sqrt(3)');
eq(exact,'1/(2+√3)','2-√3');
eq(exact,'√12/2','√3');
eq(exact,'-3√5','-√45');
eq(exact,'arctan(0.5)','arctg 1/2');
for(const s of ['1/0','arccos(2)','arcsin(1)/2','arctg(1)+1','arctg 1+1','NaN','√-1','alert(2)','3 2','2.3.4','sqrt(3))']) assert.equal(exact(s).ok,false,s);
assert.notEqual(exact('1.7320508075688772').key,exact('√3').key);
eq(set,'(-inf; 2 - √3] U {1} U (4; +inf)','(4;∞) ∪ {1} ∪ (-∞;(4-√12)/2]');
eq(set,'(0;1) U {1} U (1;2]','(0;2]');
eq(set,'[√2;√8) ∪ (√3;3)','[√2;3)');
assert.notEqual(set('(0;1) U (1;2)').key,set('(0;2)').key);
for(const s of ['[5;2]','[2;2]','[-inf;0)','[0;+∞]','[1;√-1]','[1;2] U ']) assert.equal(set(s).ok,false,s);

const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const profile=read('books/ege/profile.html');
const row=JSON.parse(profile.split('id="chapter-questions">')[1].split('</script>')[0])[12];
const book={ProfileMath:math};
vm.runInNewContext(read('books/ege/profile-checks.js'),book);
for (const [i,hole] of ['π','3π/2','0'].entries()) {
  const expected=row[[1,9,13][i]];
  const check=raw=>book.ProfileBookChecks.check(13,0,i,raw,expected);
  assert(check(expected).correct);
  const ghost=check(expected+'; '+hole);
  assert.equal(ghost.correct,false);
  assert.equal(ghost.errorTag,'odz_lost');
}
const aliases=Object.entries(map.LEGACY_HASH_REDIRECTS);
assert.equal(aliases.length,39);
assert.equal(new Set(aliases.map(([,alias])=>alias)).size,39);
for (const [old,alias] of aliases) {
  const id=old.slice(8),next=alias.slice(8);
  assert.equal(map.lessonId(next),id);
  assert.equal(map.forLesson(next),map.forLesson(id));
  assert.equal(map.forLesson(id).number,+next.slice(1,3));
}
assert.equal(map.LEGACY_HASH_REDIRECTS['#lesson/p14-circle-selection'],'#lesson/t13-circle-selection');
assert.equal(map.LEGACY_HASH_REDIRECTS['#lesson/p16-repeated-root'],'#lesson/t15-repeated-root');
let now=1000000000000;
const records=new Map();
const storage={
  get length(){return records.size;},key:i=>[...records.keys()][i],
  getItem:key=>records.get(key)??null,setItem:(key,val)=>records.set(key,val)
};
for(const [k,v] of Object.entries({
  'mathExam:book:practice:1:base:1':{input:'2'},
  'mathExam:book:practice:1:profile:2':{input:'2'},
  'mathExam:book:practice:2:profile:3':{correct:true},
  'MathExam:Profil:extra:2027:v3':{progress:{4:{attempts:6,correct:6,points:6}}},
  'mathExam:ege:profile:proof30:v1':{items:{'15.1':{stage:'done'}}},
  'mathexam:book:20261212:pro':{work:{3:{checked:true}}},
  'mathexam-ege19-cards-lab-v1':{done:[1]},
  'mathExam.studio.1.notes':[{id:'lesson/18/solve'}],
  'mathExam.profile.partTwo.v1.p2-15-projection-1':{attemptCount:2},
  'mathExamCourseProgress.v1':{'derivative-t8':{total:3}}
})) storage.setItem(k,JSON.stringify(v));
const original=[...records];
const store=createStore(storage,()=>now);
for(const n of [2,3,4,8,13,14,15,18,19]) assert.equal(store.get(n).status,'in_progress');
assert.equal(store.get(1).status,'unseen');
assert.equal(store.get(4).cleanSolves,0);
const submit=(id,stage,other={})=>store.record(13,{id,stage,correct:true,source:'extra',difficulty:'exam',points:2,...other});
assert.notEqual(submit('warm','solo',{difficulty:'warmup'}).status,'clean_pass');
submit('hint','solo',{correct:false,submitted:false,assisted:true});
assert.equal(submit('hint','solo').status,'assisted_pass');
submit('wrong','solo',{correct:false,errorTag:'odz_lost',points:0});
assert.equal(submit('wrong','solo').cleanSolves,0);
assert.equal(submit('first','solo',{condition:1}).status,'clean_pass');
assert.equal(submit('first','solo',{condition:1}).cleanSolves,1);
assert.equal(submit('duplicate','transfer',{condition:1}).revisitDueAt,null);
const due=submit('other','transfer',{condition:2}).revisitDueAt;
assert.equal(due,now+72*3600000);
now=due-1;
assert.equal(submit('early','revisit').status,'clean_pass');
now=due;
assert.equal(submit('early','revisit').status,'clean_pass');
assert.equal(submit('late','revisit').status,'mastered');
assert.equal(createStore(storage,()=>now).get(13).status,'mastered');
assert.deepEqual(store.get(13).errorTags,['odz_lost']);
store.resetPractice();
assert.equal(store.get(13).status,'mastered');
assert.equal(store.get(13).practice.attempts,0);
for(const [k,v] of original) assert.equal(storage.getItem(k),v);
const blocked=createStore({getItem(){throw Error('blocked');}});
blocked.record(1,{id:'mem',source:'lab',correct:true,stage:'solo',difficulty:'exam'});
assert.equal(blocked.get(1).status,'clean_pass');
assert.equal(blocked.persistent,false);
storage.setItem(store.key,JSON.stringify({version:1,tasks:{}}));
assert.equal(Object.keys(store.snapshot().tasks).length,19);
assert.equal(store.get(13).status,'unseen');
console.log('OK · exact inputs, book domain traps, 39 aliases, storage migration and 72-hour rule');
if (!process.argv.includes('--skip-bank')) await import('./verify-profile-bank.mjs');
if (process.argv.includes('--browser')) {
  const require=createRequire(import.meta.url);
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const context=await browser.newContext({viewport:{width:390,height:866},locale:'ru-RU'});
    const page=await context.newPage();
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    // Serve local repository files only, including the page's own linked resources.
    const base='https://mathexam.test';
    await page.context().route('**/*',async route=>{
      const url=new URL(route.request().url());
      if (url.origin!==base) return route.abort();
      const file=new URL('..'+url.pathname+(url.pathname.endsWith('/')?'index.html':''),import.meta.url);
      if (!fs.existsSync(file)) return route.fulfill({status:404,body:''});
      return route.fulfill({path:file.pathname});
    });
    const at=sel=>page.locator(sel);
    await page.goto(base+'/books/ege/profile-13.html');
    assert.equal(await at('.sheet:visible').count(),0);
    await page.emulateMedia({media:'print'});
    assert.equal(await at('.sheet:visible').count(),2);
    await page.emulateMedia({media:'screen'});
    await at('#paper-open').click();
    assert.equal(await at('.sheet:visible').count(),2);
    assert(await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('mathexam:book:20261212:pro')).work).filter(r=>r.seen).length===6));
    await page.goto(base+'/books/ege/profile-19.html');
    assert.equal(await at('#blueValues').inputValue(),'');
    assert.equal(await at('#blueCount').inputValue(),'');
    assert.equal(await at('[data-stage="1"] .chip.b').count(),0);
    assert.equal(await at('#proofText').inputValue(),'');
    assert(await at('#compareProof').isDisabled());
    assert(!await at('#proofSample').isVisible());
    await page.goto(base+'/ege-profil/part-two/');
    await page.waitForFunction(()=>!!window.ProfilePartTwoApp);
    for (const [old,alias] of aliases) {
      const titles=[];
      for (const hash of [old,alias]) {
        const title=await page.evaluate(async hash=>{
          history.replaceState(null,'',hash);
          await window.ProfilePartTwoApp.render();
          const heading=document.querySelector('main h1');
          return document.querySelector('main a[href^="#task/"]') && heading?.textContent.trim();
        },hash);
        assert(title,hash);
        titles.push(title);
      }
      assert.equal(titles[0],titles[1]);
    }
    const second=await page.context().newPage();
    for (const tab of [page,second]) {
      await tab.addInitScript(()=>{Math.random=()=>0.487;});
      await tab.goto(base+'/books/ege/profile-extra.html?task=1');
    }
    const answer=await page.evaluate(()=>ProfileBank.generate(1,'exam',+document.querySelector('#task-text').dataset.seed).solution.answer);
    for (const tab of [page,second]) {
      await tab.fill('#short-answer',answer);
      await tab.click('#check-short');
    }
    assert.match(await at('#feedback').innerText(),/1 из 1 б/);
    assert.match(await second.innerText('#feedback'),/0 из 1 б/);
    assert.equal(await second.evaluate(()=>ProfileStore.get(1).practice.points),1);
    assert.deepEqual(errors,[]);
    console.log('OK · print, spoiler controls and 78 lesson links and duplicate grading in Chromium');
  } finally { await browser.close(); }
}
