'use strict';
// Run with CHROMIUM_PATH if using a system Chromium. No data leaves the browser.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const entry='http://localhost/trainers/vilenkin6-percent/index.html?lesson=chocolate';
const keys={
  one:[1],ten:[10],quarter:[5],half:[4,'12,5'],rest:['13','65'],
  book41:['37/100','0,37'],like41:['7/100','0.07'],book42:['0.75','75'],like42:['0,4','40'],
  book47:['3,4','85'],like47:['2.6','39'],book54:['4','400'],like54:['3','300'],
  book60:['1/5','20'],like60:['0,3','30%'],book49:['40','4,5','180'],like49:['65','8','520'],
  book87:['5','500'],like87:['0,8','80'],book93:['6','0,02','2'],like93:['12','0.05','5'],
  price:['85','1071'],plan:['175','75'],sugar:['400','12'],plums:['85','3,1','310'],
  cocoa:['b','=','63'],machines:['c','=','60'],music:['a','=','25'],production:['b','=','345 000'],
  wheat:['=','21'],inverse:['=','6'],game:['680'],album:['80'],twice:['90','9','19']
};
require('./lesson-practice');
require('./lesson-data');
require('./lesson-core');
const unit=require('../../courses/vilenkin-6-part-1/textbook-data/units-A.json').find(u=>u.id===2);
const c=chocolateCore(chocolateTasks(unit),require('../../courses/vilenkin-6-part-1/textbook-math'));
assert.deepEqual(c.tasks.map(t=>t.id),Object.keys(keys));
assert.equal(c.main.length,16);
function permutations(a) {
  return a.length?a.flatMap((n,i)=>permutations(a.filter((_,j)=>i!==j)).map(t=>[n,...t])):[[]];
}
for(const t of c.tasks){
  const cursor=c.initial(t.id);
  const bad=c.initial(t.id);
  bad.work[t.id].done=['999'];
  assert(!c.validateState(bad));
  const i=t.steps.findIndex(s=>s.kind==='ratio');
  if(i<0)continue;
  const terms=t.steps[i].terms;
  const value=x=>x==='x'?Number(t.steps.at(-1).answer):Number(x.replace(',','.'));
  if(i)cursor.work[t.id].done.push(t.steps[0].answer);
  for(const order of permutations([0,1,2,3])){
    cursor.work[t.id].draft=order.join(',');
    const [a,b,d,e]=order.map(j=>value(terms[j]));
    const actual=c.change(cursor,'check').work[t.id].message==='right';
    assert.equal(actual,a*e===b*d,t.id+' '+order);
  }
}
for(const mutate of [
  s=>s.taskId='unknown',s=>s.work.one.draft='0,0',s=>s.work.one.draft='100',
  s=>s.work.one.note='<b>',s=>s.work.one.note='а'.repeat(161),s=>s.work.music.extra=true,
  s=>s.work.cocoa.draft='8',s=>s.work.album.draft='123456789'.repeat(3)
]) {
  const s=c.initial();
  mutate(s);
  assert.throws(()=>c.normalize(s));
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const p=await browser.newPage({viewport:{width:390,height:850}});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>{
      const url=new URL(route.request().url());
      const file=path.resolve(root,'.'+url.pathname);
      if(url.origin!=='http://localhost'||!file.startsWith(root+path.sep)||!require('node:fs').existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    await p.goto(entry);
    await p.waitForSelector('#lesson-check',{timeout:5000});
    assert.equal(await p.locator('#lesson-task option').count(),16);
    await p.click('#lesson-full');
    const count=await p.evaluate(keys=>{
      const el=id=>document.getElementById('lesson-'+id);
      const click=id=>el(id).click();
      const verify=(condition,msg)=>{if(!condition)throw Error(el('task').value+' '+msg);};
      const type=text=>{el('answer').value=text;el('answer').dispatchEvent(new Event('input',{bubbles:true}));};
      const tile=n=>el('chocolate').children[n].click();
      const piece=n=>el('controls').querySelector('[data-value="'+n+'"]').click();
      const answer=(target,correct)=>{
        if(typeof target==='number'){
          click('clear');
          for(let i=0;i<(correct?target:target===1?2:1);i++)tile(i);
        }else if(target==='='){
          el('controls').querySelector('[data-action=clear]').click();
          (correct?[1,0,3,2]:[0,1,3,2]).forEach(piece);
        }else if(/^[abc]$/.test(target)){
          piece(('abc'.indexOf(target)+(correct?0:1))%3);
        }else type(correct?target:'999');
      };
      let n=0;
      for(const [id,steps] of Object.entries(keys)){
        el('task').value=id;el('task').dispatchEvent(new Event('change'));
        verify(getBoardTrainerState().taskId===id,'selected');
        for(const [i,target] of steps.entries()){
          const work=()=>getBoardTrainerState().work[id];
          click('hint');
          verify(el('help').innerText.length>10,'first hint '+i);
          click('hint');
          click('check');
          verify(!work().misses,'empty answer');
          answer(target,false);click('check');
          verify(work().message==='wrong'&&work().done.length===i,'wrong answer '+i);
          click('hint');
          verify(!el('help').hidden && el('help').innerText.trim().length>10,'retry '+i);
          click('check');click('reveal');
          verify(!el('solution').hidden&&el('solution').innerText.length>5,'explanation '+i);
          answer(target,true);click('check');
          verify(work().done.length===i+1,'accepted '+target);
          verify(document.documentElement.scrollWidth<=innerWidth,'overflow '+i);
          n++;
        }
      }
      const snapshot=getBoardTrainerState();
      for(const w of Object.values(snapshot.work))w.note='花'.repeat(160);
      verify(MathExamBoard.validateState(snapshot).ok&&ChocolateBoard.validateState(snapshot),'payload');
      click('next');
      verify(el('summary').innerText.includes('34 из 34'),'summary');
      return n;
    },keys);
    assert.equal(count,73);
    await p.reload();
    await p.waitForSelector('#lesson-summary');
    assert.match(await p.locator('#lesson-summary').innerText(),/34 из 34/);
    for(const width of [320,390,768,1280]){
      if(width!==320)await p.evaluate(()=>sessionStorage.clear());
      await p.setViewportSize({width,height:900});
      for(const task of ['one','book47','production']){
        await p.goto(entry+'&task='+task);
        await p.waitForSelector('#lesson-card');
        if(width===320)await p.click('#lesson-again');
        assert(await p.isVisible('#lesson-check'));
        assert.equal(await p.locator('#lesson-task').inputValue(),task);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if(task==='book47'){
          await p.fill('#lesson-answer','3,4');await p.click('#lesson-check');
          await p.fill('#lesson-answer','3,4');await p.click('#lesson-check');
          assert.match(await p.innerText('#lesson-message'),/1 %|процент/);
          await p.reload();await p.waitForSelector('#lesson-answer');
          assert.equal(await p.locator('#lesson-answer').inputValue(),'3,4');
        }
        if(task==='production'){
          await p.locator('.alternatives button').nth(1).click();await p.click('#lesson-check');
          assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        }
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PERCENT_LESSON_OK: 34 tasks, 73 steps, hints and retries, 144 arrangements, payload, reload and 4 widths');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
