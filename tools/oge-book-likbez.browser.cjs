'use strict';
// Run on the candidate by default. BOOK_BASELINE=/path/to/original selects a
// read-only inventory of the previous course. No request leaves this process.
const assert = require('node:assert/strict');
const {writeFileSync, existsSync} = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const before = Boolean(process.env.BOOK_BASELINE);
const root = path.resolve(process.env.BOOK_BASELINE || path.join(__dirname, '..'));
const origin = 'http://127.0.0.1:4165';
const address = origin + '/books/oge-practice/';

// Verify a cold load without pre-importing any drill module. The first exercise
// asks for a third of 18, and the pupil first enters the other two thirds.
async function keyboard(page) {
  await page.goto(address+'?edition=75&t=01&p=4');
  const input=page.locator('#answer');
  const open=page.locator('[data-book-drill="01:0"]');
  const modal=page.locator('#book-drill[open]');
  const reply=async (field, value) => {await field.fill(value); await field.press('Enter');};
  await reply(input, '2 3');
  assert.equal(await open.count(),0);
  await reply(input, '12');
  const oldURL=page.url();
  await open.press('Enter');
  await modal.waitFor();
  await page.keyboard.press('Escape');
  await modal.waitFor({state:'hidden'});
  assert.equal(await input.inputValue(),'12');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mathexam_likbez_v1')),null);
  await open.click();
  await modal.locator('[data-close]').click();
  assert.equal(page.url(),oldURL);
  assert.equal(await input.inputValue(),'12');
  // A storage failure must never strand a learner or invalidate the book.
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Quota','QuotaExceededError');};});
  await open.click();
  const field=modal.locator('input');
  await reply(field,'0');
  assert.equal(await modal.locator('[data-next]:visible').count(),0);
  // One assisted, then four unaided. Independent answers for the share drill.
  for(const [n,value] of ['14','20','12','28','21'].entries()){
    await reply(field,value);
    await modal.locator(n<4?'[data-next]':'[data-return]').press('Enter');
  }
  assert.equal(page.url(),oldURL);
  assert.equal(await input.inputValue(),'12');
  assert.equal(await page.evaluate(()=>record.grades.length),0);
  await reply(input,'6');
  assert.equal(await page.evaluate(()=>record.grades[0]),'guided');
  // Escape must leave only the overlay, not the underlying review.
  await page.goto(address+'?edition=75&t=01&p=4&review=1');
  await reply(page.locator('#recallInput'),'9999');
  await page.locator('[data-book-drill="01:5"]').click();
  await modal.waitFor();
  await page.keyboard.press('Escape');
  await modal.waitFor({state:'hidden'});
  assert.equal(await page.locator('#recallInput').inputValue(),'9999');
  assert(await page.locator('#recallInput').isVisible());
  // The storage event may not have reached a suspended tab yet. Do not
  // restore a field from the first checkpoint over the second one.
  await page.goto(address+'?school=check&t=01&p=4');
  await reply(page.locator('#check-input'),'123456');
  await page.evaluate(()=>{
    const latest=school.checkData('01');
    localStorage.setItem('mathexam.oge.book.practice.v1.school.2.check.01',
      JSON.stringify({...latest, i:1, grades:['fixed'], misses:0}));
  });
  await page.locator('#school button.minor').click();
  await page.locator('#school-links .return').click();
  assert.equal(await page.locator('#check-input').getAttribute('data-question'),'01:1:0');
  assert.equal(await page.locator('#check-input').inputValue(),'');
  await page.evaluate(()=>localStorage.clear());
}

async function audit(page, width) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(root, '.' + url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
    if (url.origin !== origin || !file.startsWith(root + path.sep) || !existsSync(file)) {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  page.setDefaultTimeout(15000);
  if(!before) await keyboard(page);
  await page.goto(address + '?school=plan&edition=' + (width === 320 ? '75' : '79'));
  await page.locator('#school [data-lesson]').first().waitFor();
  const rows = await page.evaluate(async baseline => {
    const visible = element => !!element?.getClientRects().length;
    const buttons = selector => [...document.querySelectorAll(selector)].filter(visible);
    const delayed = JSON.parse($('recallBank').textContent);
    const keys = [...document.querySelectorAll('#school [data-lesson]')].map(b=>b.dataset.lesson);
    const rows = [];
    const modules = baseline ? null : await import('/likbez/oge-book-skills.js');
    const drills = baseline ? null : {...(await import('/likbez/oge-drills.js')).drills, ...modules.extraDrills};
    const parallel = {taskId:'oge13_c', taskSeed:123, trapId:'ineq-div-neg'};
    if (!baseline) localStorage.setItem('mathexam_oge_course_v1',JSON.stringify({activePitstopReturn:parallel}));
    for (const key of keys) {
      const c = data.get(key);
      const result = {
        key, title:c.title, pages:c.pages, alternate:c.alternate, hints:0, priorLesson:false,
        steps:0, links:0, series:0, returns:0, priorReturn:0, priorInput:0, checkReturn:0, checkInput:0, skills:[]
      };
      const check = (condition,reason) => {if (!condition) throw Error(key+' '+reason);};
      school.learn(key);
      result.url = location.pathname+location.search;
      for (let i=0;i<7;i++) {
        if (i===3) $('school-check').click();
        if (i===4) document.querySelector('#school .steps button').click();
        if (i>=5) {school.clear(); recall.open(key,i-4,pages(c)[0],'none');}
        let input = $(i<3?'answer':i<5?'check-input':'recallInput');
        const q = i<3?c.problems[i]:i<5?ogeBookMastery[key][i-3]:delayed[key][i-5];
        const wrong = String(q.wrong??q[4]), answer = String(q.answer??q[1]);
        const submit = value => {input.value=value;input.form.requestSubmit();};
        const grade = () => i<3?record.grades[i]:i<5?school.checkData(key).grades[i-3]:recall.state(key).results[i-5]?.grade;
        check(visible(input) && !grade(), 'initial state '+i);
        check(!buttons('[data-book-drill]').length, 'offered before attempt '+i);
        submit(wrong);
        const hint = i<3?$('tip'):i<5?document.querySelector('#school .msg'):$('recallTip');
        if (visible(hint)&&hint.innerText.trim()) result.hints++;
        if (i<3&&visible($('walk'))) result.steps++;
        if (i===0) result.priorLesson=visible(document.querySelector('#school-links .help-skill'));
        result.links+=buttons('a[href*="/likbez/"]').length;
        const triggers = buttons('button[data-book-drill]');
        if (!baseline) {
          check(triggers.length===1&&triggers[0].dataset.bookDrill===key+':'+i, 'trigger '+i);
          const trap = modules.bookSkills[key][i], drill = drills[trap];
          result.skills.push(drill.title);
          const url = location.href;
          const dialog = $('book-drill');
          await new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>{observer.disconnect();reject(Error('Opening '+trap+' timed out'));},10000);
            const observer=new MutationObserver(()=>{
              if(!dialog.open)return;
              observer.disconnect();
              clearTimeout(timer);
              resolve();
            });
            observer.observe(dialog,{attributes:true,attributeFilter:['open']});
            triggers[0].click();
          });
          check(dialog?.open&&dialog.dataset.trap===trap, 'dialog '+i+' '+trap);
          const inside = selector => dialog.querySelector(selector);
          const fits = () => dialog.scrollWidth<=dialog.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1;
          for (let j=0;j<4;j++) {
            const exercise=drill.make(modules.bookVariant(key,i,j));
            check(inside('#drill-question')?.textContent===exercise.prompt,'unexpected example '+trap+' '+j);
            check(visible(inside('input')||inside('[data-choice]'))&&fits(), 'exercise '+trap+' '+j);
            if(exercise.choices) inside('[data-choice="'+exercise.answer+'"]').click();
            else {
              const field=inside('input');
              field.value=exercise.answer;
              field.dispatchEvent(new Event('input',{bubbles:true}));
              field.form.requestSubmit();
            }
            const next = inside(j<3?'[data-next]':'[data-return]');
            check(visible(next)&&fits(), 'result '+trap+' '+j+' '+dialog.innerText);
            next.click();
          }
          result.series++;
          const profile = JSON.parse(localStorage.getItem('mathexam_likbez_v1'));
          const entry=profile?.traps?.[trap];
          check(entry?.status==='repaired'&&entry.cleanStreak===4&&
            entry.bookTopics?.[key]===modules.bookSkills[key].slice(0,i+1).filter(t=>t===trap).length,'series credit '+i);
          check(JSON.stringify(JSON.parse(localStorage.getItem('mathexam_oge_course_v1')).activePitstopReturn)===
            JSON.stringify(parallel),'overwrote exam draft');
          check(!dialog.open&&location.href===url&&visible(input)&&input.value===wrong&&!grade(), 'return '+i);
          result.returns++;
        }
        if (i===0&&result.priorLesson) {
          document.querySelector('#school-links .help-skill').click();
          const back=document.querySelector('#school-links .return');
          check(visible(back)&&active!==key,'previous lesson');
          back.click();
          check(active===key&&record.i===0&&!grade(),'previous lesson return');
          result.priorReturn++;
          if (input.value===wrong) result.priorInput++;
        }
        if (i===3&&result.priorLesson) {
          const previous=buttons('#school button.minor').find(b=>b.textContent.startsWith('Повторить ·'));
          check(previous,'missing prior skill in checkpoint');
          previous.click();
          const back=document.querySelector('#school-links .return');
          check(visible(back)&&active!==key,'checkpoint previous lesson');
          back.click();
          input=$('check-input');
          check(visible(input)&&input.dataset.question.startsWith(key+':0:')&&!grade(),'checkpoint return');
          result.checkReturn++;
          if (input.value===wrong) result.checkInput++;
        }
        submit(answer);
        check(grade()&&(i<3||i>=5?grade()==='guided':['fixed','help'].includes(grade())), 'credit '+i+' '+grade());
        if (i<2) $('next').click();
      }
      rows.push(result);
    }
    return rows;
  },before);
  if(!before){
    await page.evaluate(()=>school.open('record'));
    const report=page.locator('#school textarea');
    await report.waitFor();
    const summary=(await report.inputValue()).split('Техника счёта ·').at(1);
    assert(summary && rows.every(row=>summary.includes(row.title)), 'missing topics in teacher report');
  }
  assert.deepEqual(errors, []);
  assert.equal(rows.length,76);
  assert.equal(new Set(rows.map(row=>row.key)).size,76);
  const total = key => rows.reduce((sum,row)=>sum+Number(row[key]),0);
  const summary = Object.fromEntries(['hints','priorLesson','priorReturn','priorInput','checkReturn','checkInput','steps','links','series','returns'].map(k=>[k,total(k)]));
  assert.equal(summary.hints,532);
  assert.equal(summary.priorReturn,75);
  assert.equal(summary.checkReturn,75);
  if (!before) {
    assert.equal(summary.returns,532);
    assert.equal(summary.priorInput,75);
    assert.equal(summary.checkInput,75);
  }
  console.log('OGE_BOOK_LIKBEZ', before?'before':'after', width, summary);
  return {width,summary,rows};
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  try {
    const reports = [];
    for (const width of [320,1280]) {
      const page=await browser.newPage({viewport:{width,height:780},serviceWorkers:'block'});
      reports.push(await audit(page,width));
      await page.close();
    }
    if(process.env.BOOK_AUDIT) writeFileSync(process.env.BOOK_AUDIT,JSON.stringify(reports,null,2)+'\n');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
