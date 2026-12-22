// Run from repository root with Playwright. No requests to the live classroom.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const origin='https://mathexam.space', prefix='/trainers/oge-basics/';
const root=path.resolve(__dirname,'..');
const topics = ['order-of-operations','negative-add-subtract','negative-number-line','rounding',
  'units-length-time','units-area','multiplication-division','fraction-meaning'];

async function checkSeries() {
  const $=id=>document.getElementById(id);
  const api=window.__trainerDebug;
  const checked=new Set();
  const settle=()=>Promise.resolve().then(()=>Promise.resolve());
  const ok=(condition,label)=>{
    if(!condition) throw Error(label+' · '+api.state().current.prompt+'\n'+$('view-practice').innerText);
  };
  const fill=(target,task,correct)=>{
    if(task.kind==='choice'){
      const i=task.options.findIndex(o=>(o.id===task.answer)===correct);
      target.querySelectorAll('button')[i].click();
    } else target.querySelector('input').value=correct?api.fmtAnswer(task.answer):'987654321';
  };
  let drawn;
  const generate = api.makePracticeTask;
  api.makePracticeTask = (...args) => (drawn=generate(...args));
  for(let iter=0;iter<55;iter++){
    const state=api.state(), t=state.current;
    const key=t.label+(t.skill==='parts'?t.answer:'');
    const original=$('practicePrompt').textContent;
    const start=state.independent;
    const vanilla=checked.has(key);
    if(!vanilla) {
      $('checkTask').click();
      ok(!state.attempts,'empty field was counted');
      fill($('practiceAnswer'),t,false);
      $('checkTask').click();await settle();
      ok($('practiceFeedback').classList.contains('bad'),'missing correction');
      const draft=$('practiceAnswer').querySelector('input')?.value;
      document.querySelector('.bs-open').click();
      const panel=$('bs-work');
      ok(!panel.hidden && state.help>0,'assistance was not recorded');
      const ns=t.prompt.match(/-?\d+(?:,\d+)?/g).map(s=>Number(s.replace(',','.')));
      const [a,b,c]=ns;
      const data={
        mcm:[100],cmm:[100],kmm:[1000],time:[60],m2cm2:[10000],cm2m2:[10000],
        area:[b/100],equal:[c/b],simplify:[a/t.answer.n],brackets:[a+b],left:[a/b],
        priority:[t.prompt.includes(' − ')?b/c:b*c],full:[b+c,2*(b+c)],
        int:[t.label.includes('десятков')?a%10:Math.floor(a/10)%10],
        dec:[Number(String(a).split('.')[1]?.[t.label.includes('десятых')?1:2])]
      };
      const nums=data[t.skill]||[a+Math.sign(t.answer-a)];
      for(let i=0;i<4;i++){
        const step=panel.querySelector('.bs-step'), field=step.querySelector('input');
        const choices=step.querySelectorAll('button');
        if(field) {
          field.value='987654321';choices[0].click();
          ok(panel.querySelector('.bs-note').textContent,'numeric hint');
          field.value=String(nums.shift()).replace('.',',');choices[0].click();
        } else if(choices.length===2){
          ok(choices[0].textContent!==choices[1].textContent,'ambiguous choices');
          choices[0].click();
          if(choices[1].isConnected){
            ok(panel.querySelector('.bs-note').textContent,'choice hint');
            choices[1].click();
          }
        } else {
          ok(choices[0]?.textContent==='К моему ответу','incomplete steps');
          choices[0].click();break;
        }
        ok(!/undefined|NaN/.test(panel.innerText),'bad value');
        ok(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
      }
      ok(panel.hidden,'no return from steps');
      ok(original===$('practicePrompt').textContent && draft===$('practiceAnswer').querySelector('input')?.value,'draft changed');
      checked.add(key);
    }
    fill($('practiceAnswer'),t,true);
    $('checkTask').click();await settle();
    ok($('practiceFeedback').classList.contains('good'),'native answer');
    ok(state.independent===start+Number(vanilla),'wrong credit');
    if(!vanilla){
      const extra=document.querySelector('.bs-follow');
      const before=JSON.stringify(state);
      extra.querySelector('button').click();
      ok(drawn.skill===t.skill && drawn.prompt!==t.prompt && extra.querySelector('.bs-work'),'fresh same-skill retry missing');
      for(const correct of [false,true]) {
        fill(extra,drawn,correct);
        if(drawn.kind!=='choice')extra.querySelector('button').click();
        ok(!!extra.querySelector('.bs-note.bs-done')===correct,'transfer check');
      }
      ok(JSON.stringify(state)===before,'transfer changed the grade');
    }
    $('nextTask').click();await settle();
    ok($('bs-work').hidden && !document.querySelector('.bs-follow button'),'stale task');
  }
  document.querySelector('[data-route="check"]').click();
  ok($('view-practice').hidden && !$('view-check').hidden,'help in checkpoint');
  return [...checked];
}
(async()=>{
  const browser=await chromium.launch({...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
  const errors=[];
  try {
    const p=await browser.newPage({viewport:{width:320,height:700}});
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      const file=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
      if(u.origin!==origin || !file.startsWith(root+path.sep)) return r.abort();
      return r.fulfill({path:file}).catch(()=>r.abort());
    });
    await p.addInitScript(()=>{let seed=637;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);});
    await p.goto(origin+prefix);
    assert.equal(await p.locator('.bs-start a').count(),5);
    const expected = [5,4,4,5,4,3,3,5];
    for (const topic of topics) {
      await p.goto(origin+prefix+topic+'.html');
      await p.locator('.bs-open').waitFor();
      const keys=await p.evaluate(checkSeries);
      console.log(topic,keys.join(', '));
      assert.equal(keys.length,expected[topics.indexOf(topic)]);
      await p.reload();
      await p.locator('.bs-open').press('Enter');
      assert(await p.locator('#bs-work').isVisible());
      await p.locator('.bs-open').press('Space');
      assert(await p.locator('#bs-work').isHidden());
      await p.setViewportSize({width:1280,height:860});
      await p.locator('.bs-open').click();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await p.setViewportSize({width:320,height:700});
    }
    await p.goto(origin+prefix+topics[0]+'.html?board=1');
    assert.equal(await p.locator('.bs-open').count(),0);
    assert.deepEqual(errors,[]);
    console.log('LIKBEZ_PRACTICE_FIRST_OK');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
