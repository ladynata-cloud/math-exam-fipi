'use strict';
// Local copies of the public routes. No network, account or real pupil data.
// Set ARITHMETIC_SCREENSHOTS to keep viewport-size evidence from each step.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const origin = 'http://127.0.0.1:3112';
const trainer = '/trainers/arifmetika.html';
const route = '/trainers/oge-basics/arithmetic-route.html?skill=count';
const shots = process.env.ARITHMETIC_SCREENSHOTS;
const errors = [];
async function open(browser,width,height,rolls=[.6,.6,.2,.2]) {
  const context = await browser.newContext({
    viewport:{width,height}, hasTouch:width<768, isMobile:width<768,
    reducedMotion:'reduce', serviceWorkers:'block'
  });
  await context.route('**/*', r => {
    const u = new URL(r.request().url());
    const file = path.resolve(root,'.'+decodeURIComponent(u.pathname));
    if (u.origin !== origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) ||
        !fs.statSync(file).isFile()) return r.abort();
    return r.fulfill({path:file});
  });
  await context.addInitScript(dice => {
    // Deterministic examples on each screen, using the actual task generator.
    const rng = Math.random;
    Math.random = () => dice.length ? dice.shift() : rng();
  }, rolls);
  const page = await context.newPage();
  page.on('pageerror', err => errors.push(String(err)));
  return page;
}
async function frame(page, name) {
  const width = page.viewportSize().width;
  assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1), name+' overflow at '+width);
  if (shots) {
    fs.mkdirSync(shots,{recursive:true});
    await page.screenshot({path:path.join(shots,'counting-'+width+'-'+name+'.png')});
  }
}
async function inView(page, id) {
  const box = await page.locator('#'+id).boundingBox();
  const {height,width} = page.viewportSize();
  assert(box && box.x>=-1 && box.y>=-1 && box.x+box.width<=width+1 && box.y+box.height<=height+1,
    id+' outside '+width+'x'+height+' at '+JSON.stringify(box));
  if (id!=='fb') assert(box.height>=44 && box.width>=44, id+' touch area');
}
const state = page => page.evaluate(()=>({
  question:task.label, identity:attemptFingerprint, phase, errors, hints, finished, revealed,
  value:document.getElementById('ans').value,
  reason:document.getElementById('fb').dataset.reason,
  open:!document.getElementById('chip-guide').hidden,
  layout:[...document.querySelectorAll('#chip-board i')].map(i=>i.className),
  results:PreOgeArithmetic.summaryForLevel(levelId)
}));
async function exercise(browser,width,height) {
  const page = await open(browser,width,height);
  const el = id=>page.locator('#'+id);
  const tap = id=>width<768 ? el(id).tap() : el(id).press('Enter');
  try {
    await page.goto(origin+trainer);
    assert.equal((await state(page)).question,'6 + 3');
    for (const id of ['ans','check','hint']) await inView(page,id);
    assert((await el('arithmetic-choices').boundingBox()).y > (await el('check').boundingBox()).y);
    await frame(page,'first');
    await tap('check');
    assert.equal((await state(page)).reason,'blank');
    assert.equal((await state(page)).errors,0);
    await el('ans').fill('8');
    if (width===360) {
      await el('mx-atlas-keys-trigger').tap();
      await frame(page,'keys');
      await el('mx-atlas-keys-check').tap();
    } else await tap('check');
    await inView(page,'fb');
    assert.equal((await state(page)).reason,'missedAdd');
    assert.match(await el('fb').innerText(),/2 шага.*3 шага/);
    await frame(page,'wrong');
    await tap('hint');
    await inView(page,'move');
    assert.doesNotMatch(await el('fb').innerText(),/десятк|\b9\b/);
    await frame(page,'hint');
    await tap('move');
    await frame(page,'one');
    await tap('undo-chip');
    assert.equal(await page.locator('#chip-frame .change').count(),0);
    await tap('move');
    await el('ans').fill('7');
    await tap('check');
    const before = await state(page);
    assert.equal(before.reason,'incomplete');
    assert.equal(before.errors,2);
    assert(before.open && before.hints>0 && !before.finished && before.results.solved===0);
    // Change the word order and button lengths during this same assisted attempt.
    await page.evaluate(()=>counting.setMessages({
      incomplete:({b,moved})=>'Из '+b+' фишек уже переложили '+moved+'. Проверь, сколько ещё нужно переложить.',
      place:'Переложить одну фишку справа налево',
      now:'Фишки в левой рамке',
      check:'Проверить мой ответ',
      movingAdd:({moved,b})=>'Из '+b+' фишек переложили '+moved+'.'
    }));
    assert.deepEqual(await state(page),before);
    assert.match(await el('fb').textContent(),/^Из 3 .* 1\./);
    for (const id of ['fb','move','undo-chip']) await inView(page,id);
    assert(await el('undo-chip').evaluate(button=>{
      const rect=button.getBoundingClientRect();
      return document.elementFromPoint(rect.right-16,rect.bottom-16)===button;
    }),'the floating launcher must not overlap a wrapped label');
    await frame(page,'translation');
    await tap('check');
    assert.equal((await state(page)).reason,'incomplete');
    assert.equal((await state(page)).errors,3);
    await inView(page,'fb');
    const altered = await state(page);
    await page.evaluate(()=>counting.setMessages());
    assert.deepEqual(await state(page),altered);
    await tap('move'); await tap('move');
    assert(await el('move').isDisabled());
    assert.equal((await state(page)).value,'7');
    assert.equal((await state(page)).results.solved,0);
    assert.equal(await page.locator('#chip-frame .change').count(),3);
    await frame(page,'all');
    await el('ans').fill('9');
    await el('ans').press('Enter');
    const solved = await state(page);
    assert(solved.finished && solved.results.solved===1 && solved.results.independent===0);
    await inView(page,'next');
    await frame(page,'assisted');
    await tap('next');
    const fresh = await state(page);
    assert(fresh.identity!==solved.identity && !fresh.open && !fresh.hints && !fresh.errors && !fresh.value);
    await el('ans').fill(await page.evaluate(()=>String(task.a+task.b)));
    await tap('check');
    assert.equal((await state(page)).results.independent,1);
    await frame(page,'independent');
    await page.goto(origin+route);
    assert.match(await page.locator('[data-progress=n1a]').innerText(),/самостоятельно 1.*исправлениями: 1/);
    await page.locator('a[data-level=n1b]').click();
    await page.waitForURL(origin+trainer+'?course=preoge&level=n1b');
    await inView(page,'ans');
    await tap('hint'); await tap('move');
    await frame(page,'subtraction');
    await el('ans').fill(await page.evaluate(()=>String(task.a-task.b)));
    await tap('check');
    assert.equal((await state(page)).results.independent,0);
    await tap('course-next');
    await page.waitForURL(origin+route);
    await page.reload();
    assert.match(await page.locator('[data-progress=n1b]').innerText(),/самостоятельно 0.*исправлениями: 1/);
    console.log('PASS '+width+'x'+height+' input, retry, chip transfer, translation, independent practice and course return');
  } finally { await page.context().close(); }
}

async function tens(browser) {
  const page = await open(browser,320,568,[(29-20.5)/59,(13-1.5)/18,.1]);
  const el = id=>page.locator('#'+id);
  const tap = id=>el(id).tap();
  try {
    await page.goto(origin+trainer+'?course=preoge&level=n2a');
    assert.equal((await state(page)).question,'29 + 13');
    await inView(page,'ans');
    await frame(page,'tens');
    await el('ans').fill('39');
    await tap('check');
    await inView(page,'fb');
    assert.equal((await state(page)).reason,'decadeOnlyAdd');
    await frame(page,'tens-wrong');
    await tap('hint');
    await inView(page,'move');
    assert.equal(await el('move').textContent(),'Добавить 10');
    await frame(page,'tens-hint');
    await tap('move');
    assert.equal(await el('move').textContent(),'Добавить 1');
    await tap('move');
    await inView(page,'ans');
    assert.match(await el('chip-step').innerText(),/заменили одной полоской/);
    assert.equal(await page.locator('#chip-frame .chip-tens .change').count(),2);
    await frame(page,'tens-exchange');
    await tap('move'); await tap('move');
    assert.equal(await page.locator('#chip-frame .ten-frame .change').count(),2);
    assert.equal((await state(page)).value,'39');
    await frame(page,'tens-all');
    await el('ans').fill('42'); await tap('check');
    const solved = await state(page);
    assert(solved.finished && solved.results.solved===1 && solved.results.independent===0);
    await page.evaluate(()=>{
      const rng = Math.random, dice = [(30-20.5)/59,(3-1.5)/18,.9];
      Math.random = () => dice.length ? dice.shift() : rng();
    });
    await tap('next');
    assert.equal((await state(page)).question,'30 − 3');
    await tap('hint'); await tap('move');
    assert.match(await el('chip-step').innerText(),/разменяли на десять фишек/);
    assert.equal(await page.locator('#chip-frame .ten-frame .removed').count(),1);
    await frame(page,'tens-borrow');
    await page.locator('details:has(#solution) > summary').tap();
    await tap('solution');
    const revealed = await state(page);
    assert(revealed.revealed && revealed.finished && revealed.results.solved===1 && revealed.results.independent===0);
    assert.match(await el('fb').innerText(),/30 → 29 → 28 → 27/);
    await inView(page,'fb');
    await frame(page,'tens-reveal');
    console.log('PASS 320x568 regrouping in both directions, ten-only mistake, full solution excluded from score');
  } finally { await page.context().close(); }
}

async function arithmetic(browser) {
  const page = await open(browser,320,568);
  try {
    await page.goto(origin+trainer);
    const counts = await page.evaluate(()=>{
      const get=id=>document.getElementById(id);
      const press=id=>get(id).click();
      const assert=(ok,msg)=>{ if(!ok) throw Error(task.label+': '+msg); };
      const count = id => get(id).querySelectorAll('.ten-frame .start,.ten-frame .change').length+
        10*get(id).querySelectorAll('.chip-tens .start,.chip-tens .change').length;
      let examples = 0, moves = 0;
      const run = (level,random,a,b,sign) => {
        const source = Math.random;
        Math.random=()=>random.length ? random.shift() : source();
        get('level').value=level;
        get('level').dispatchEvent(new Event('change',{bubbles:true}));
        Math.random=source;
        assert(task.a===a && task.b===b && task.op===(sign===1?'+':'−'),'generator');
        assert(task.ansv===a+sign*b,'answer');
        const startingTotal=stats.total;
        if(a===3 && b===4){
          get('ans').value='12';
          press('check');
          assert(get('fb').dataset.reason==='product','diagnose multiplication');
        }
        press('hint');
        assert(get('fb').textContent && !get('fb').textContent.includes(' = '+task.ansv),'no early result');
        const initialValue=get('ans').value;
        let moved=0;
        while (true) {
          assert(count('chip-frame')===a+sign*moved,'left frame');
          assert(count('chip-tray')===(sign===1 ? b-moved : moved),'right frame');
          assert(!finished && stats.total===startingTotal && get('ans').value===initialValue,'no automatic credit or draft change');
          if (moved===b) break;
          moved+=!moved && b>=10 ? 10 : 1;
          press('move');moves++;
        }
        assert(get('move').disabled,'movement limit');
        while (moved>0) {
          moved-=b>=10 && moved===10 ? 10 : 1;
          press('undo-chip');
          assert(count('chip-frame')===a+sign*moved,'inverse move');
        }
        assert(get('undo-chip').disabled,'undo limit');
        get('ans').value=String(a+sign*b); press('check');
        assert(finished && stats.total===startingTotal+1 && get('fb').dataset.reason==='assisted','assisted');
        examples++;
      };
      run('n1a',[.25,.5],3,4,1);
      run('n1a',[.99,.01],9,1,1);
      run('n1b',[.99,.99],10,9,-1);
      run('n1c',[.1,.65,.35],8,5,1);
      run('n1c',[.9,.26,.3],13,5,-1);
      for(const [a,b,sign] of [[29,13,1],[30,3,-1],[67,10,1],[40,10,-1],[71,2,1],[21,19,-1],[79,19,1]])
        run('n2a',[(a-20.5)/59,(b-1.5)/18,sign===1?.1:.9],a,b,sign);
      return {examples,moves};
    });
    assert.equal(counts.examples,12);
    console.log('PASS '+counts.examples+' generated examples, '+counts.moves+' forward and reverse operations including carrying and borrowing');
  } finally { await page.context().close(); }
}
(async()=>{
  const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
  const browser=await chromium.launch({headless:true,executablePath});
  try {
    await tens(browser);
    await arithmetic(browser);
    for (const [w,h] of [[320,568],[360,800],[390,844],[768,1024],[1280,800]]) await exercise(browser,w,h);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
