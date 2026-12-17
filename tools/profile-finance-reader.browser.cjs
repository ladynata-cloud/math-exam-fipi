'use strict';
// Exercise the production page (or its locally rebuilt standalone copy).
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root=path.resolve(__dirname,'..'), origin='https://mathexam.space';
const route = process.env.FINANCE_STANDALONE
  ? '/downloads/trainers/ege-profil-finance/ege-profil-finance.html' : '/ege-profil/trainers/finance.html';
const expected = {
  A1:10, B1:11, C1:400 * 54 / 1.125, D1:700 * 1.1 - 400, D2:600 * 1.2 - 300,
  E1:Math.floor((20 - 3*1.1 - 3*1.1**2)/1.1**4)+1,
  G1:(300*(1.2**2+1.2)+417.6)/1.2**3, G2:(800*1.2**3 - 1254.4)/(1.2**2+1.2-2),
  H1:594000, I1:280+400*.03*5+130*.03*9, J1:3*172800 - 364000*(1+.02*37/2),
  K1:Math.ceil(6/(.3+2*1.21/2.1))-1, L1:1300-5*((3380-2580)/5), M1:21**2/20**2-1
};
assert.equal((5200*(1.1**2-1.1)).toFixed(2),'572.00');
assert(1.13**2*1.10 < 1.12**3 && 1.13**2*1.11 > 1.12**3);
assert.equal(324000 + 324000/2 + 324000/3, expected.H1);
assert(Math.abs(((expected.H1-149000)*1.2-324000)*1.2**2-162000*1.2-108000)<1e-7);

async function check(browser,width) {
  const page=await browser.newPage({viewport:{width,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',request=>{
    const u=new URL(request.request().url());
    const file=path.resolve(root,'.'+u.pathname);
    if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return request.abort();
    return request.fulfill({path:file});
  });
  await page.goto(origin+route);
  page.setDefaultTimeout(4000);
  await page.locator('.steps-card .opt').nth(1).press('Enter');
  assert.match(await page.locator('.steps-card .feedback').innerText(),/Клиенты внесли/);
  await page.locator('.steps-card .opt').first().press('Space');
  assert(await page.locator('.step-actions button').first().evaluate(b=>document.activeElement===b));
  const observed=await page.evaluate(expected=>{
    let steps=0, errors=0, numeric=0;
    const get=s=>document.querySelector(s);
    const expect=(ok,msg)=>{if(!ok)throw new Error([STATE.currentTaskId,STATE.currentStepIdx,msg].join(' / '));};
    const fits=()=>expect(document.documentElement.scrollWidth <= innerWidth+1,'page overflow');
    const note=()=>get('.steps-card .feedback').textContent;
    const fill=(field,value)=>{
      field.value=String(value).replace('.',',');
      field.dispatchEvent(new Event('input',{bubbles:true}));
    };
    for(const task of TASKS){
      selectTask(task.id);
      expect(Math.abs(task.finalAnswer.value-expected[task.id])<1e-7,'final result');
      for(const [i,step] of task.steps.entries()){
        expect(STATE.currentStepIdx===i,'current step');
        steps++;
        const opts=()=>Array.from(document.querySelectorAll('.steps-card button.opt'));
        if(step.kind==='choose'){
          for(const [k,option] of step.options.entries()){
            if(option.correct)continue;
            opts()[k].click();
            expect(note()===option.explain&&!opts()[k].disabled,'diagnostic '+k);
            errors++;fits();
          }
        }else{
          numeric++;
          const submit=value=>{fill(get('.steps-card input'),value);get('.num-input-row button').click();};
          const before=getStats().attempts;
          for(const value of ['','3/','5..0']){
            submit(value);
            expect(note().includes('число')&&getStats().attempts===before,'format');
          }
          const [wrong,message]=Object.entries(step.mistakes)[0];
          submit(wrong);errors++;
          expect(note()===message,'targeted feedback');
          submit('987654321');errors++;
          expect(note()===step.check,'check');
          fits();
        }
        get('.step-actions button').click();
        expect(note().includes(step.hint),'hint');fits();
        if(step.kind==='choose'){
          opts()[step.options.findIndex(o=>o.correct)].click();
          expect(opts().every(b=>b.disabled),'locked');
        }else{
          expect(get('.steps-card input').value==='987654321','draft');
          fill(get('.steps-card input'),step.answer);get('.num-input-row button').click();
        }
        expect(note().includes('Верно.'),'correct');
        get('.step-actions button').click();
      }
      fill(get('#finalAnswerInput'),task.finalAnswer.value);
      get('.final-answer-row button').click();
      expect(get('.final-box .feedback.ok').textContent.includes('с помощью'),'help lost');
      fits();
    }
    const next=get('.final-box > button');
    next.click();
    expect(STATE.mode==='practice'&&STATE.currentTaskId!=='M1','next task');
    for(const task of TASKS){
      selectTask(task.id);fits();
      expect(!get('.steps-card,.requested-help,.model-details,.data-card'),'leaked support');
      if(task.id==='C1')expect(get('.given-model svg'),'missing chart');
      if(['D1','D2'].includes(task.id))expect(get('.condition-card table'),'missing balances');
      fill(get('#finalAnswerInput'),-98765);
      get('.final-answer-row button').click();
      expect(get('#finalAnswerInput').value==='-98765'&&!get('.requested-help'),'lost retry');
      fill(get('#finalAnswerInput'),task.finalAnswer.value);
      get('.final-answer-row button').click();
      expect(get('.final-box .feedback.ok'),'no completion');
    }
    return {tasks:TASKS.length,steps,numeric,errors};
  },expected);
  assert.equal(observed.tasks,14);
  assert.equal(observed.steps,67);
  assert.equal(observed.numeric,25);
  assert.deepEqual(errors,[]);
  console.log('FINANCE_READER_OK',width,observed);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {for(const width of [320,390,1280])await check(browser,width);}
  finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
