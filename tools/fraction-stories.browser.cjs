'use strict';
// node tools/fraction-stories.browser.cjs [chromium|webkit|firefox]. Only local files, mock clipboard.
const {chromium,webkit,firefox} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const origin = 'https://mathexam.space';
const lesson = origin + '/route/fractions/change/';
const pairURL = n => lesson + '#pair-' + n;
// Independent solutions. Use a reduced fraction in pair 4.
const pairs = [
  [[0,'17/20'],[1,'3/20']], [[1,'7/12'],[0,'23/30']],
  [[1,'11/20'],[0,'9/14']], [[0,'3/4'],[1,'7/15']],
  [[0,'19/24'],[1,'9/20']], [[1,'4/9'],[0,'11/20']]
];
const solos = [
  ['5/6','2/9',1,'11/18','л'], ['1/3','2/7',0,'13/21','кг'],
  ['7/8','1/6',1,'17/24','м'], ['3/4','2/5',1,'7/20','л'],
  ['3/7','1/4',0,'19/28','кг'], ['2/5','1/6',0,'17/30','км']
];

async function check(browser,width,height) {
  const touch = width === 320;
  const ctx = await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch&&browser.browserType().name()!=='firefox',
    reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [], requests = [];
  await ctx.addInitScript(() => {
    // Do not load the analytics tag on the public home page.
    if (location.pathname === '/') Object.defineProperty(navigator,'doNotTrack',{value:'1'});
    window.copied = [];
    Object.defineProperty(navigator,'clipboard',{value:{async writeText(value) {
      if (window.denyCopy) throw new Error('Clipboard unavailable');
      window.copied.push(value);
    }}});
  });
  await ctx.route('**/*',route => {
    const request = route.request(), url = new URL(request.url());
    const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    requests.push(url.href);
    if (url.origin !== origin || request.method() !== 'GET' || request.postData() !== null ||
        url.href.includes('PRIVATE_MARK') || !file.startsWith(root+path.sep) ||
        !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(request.method()+' '+url.href);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(7000);
  p.on('pageerror',error => errors.push(error.message));
  const el = s => p.locator(s);
  const id = s => el('#'+s);
  const act = item => touch ? item.tap() : item.press('Enter');
  const hit = s => act(id(s));
  const sign = (i,j) => hit('sign-'+i+'-'+j);
  const answer = (i,f) => id('x'+i).fill(f);
  const focused = async s => assert(await id(s).evaluate(e => e === document.activeElement),s+' lost focus');
  const fits = async () => {
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),width+'px '+p.url());
    assert(await el('#lesson .smallfrac:visible').evaluateAll(fractions => fractions.every(f => {
      const a=f.firstElementChild, b=f.lastElementChild;
      return f.getAttribute('role')==='img' && f.getAttribute('aria-label')==='Дробь '+a.textContent+' на '+b.textContent &&
        a.getBoundingClientRect().bottom<=b.getBoundingClientRect().top+1 && parseFloat(getComputedStyle(b).borderTopWidth)>0;
    })),'Fractions need an accessible reading and a bar between the numbers');
    assert.deepEqual(errors,[]);
  };
  const fields = () => el('#lesson input').evaluateAll(inputs => inputs.map(e => e.value));
  // A stacked fraction can span lines in innerText. Its slash remains in the DOM.
  const visibleText = async () => [
    await id('lesson').innerText(),await id('lesson').textContent(),await id('lesson').ariaSnapshot()
  ].join('\n');

  async function ribbon(second) {
    await p.goto(origin+'/#5-6');
    const home = el('#atlas-part-5-6 article');
    const solve = async f => {
      await home.locator('input').fill(f);
      await home.locator('input').press('Enter');
    };
    await solve('7/12');
    if (second) { await act(home.locator('.at-transfer')); await solve('5/12'); }
    await act(home.locator('.at-continue'));
    await p.waitForURL(lesson+(second?'#thirds':''));
    await id('experiment').waitFor();
    await id('atlas-tools').waitFor({state:'attached'});
    await el('header [data-school-navigator] .launcher').waitFor();
    const givens = (await id('question').textContent()).normalize('NFKC').replaceAll('⁄','/').match(/\d+\/\d+/g);
    assert.deepEqual(givens,second?['2/3','1/4']:['3/4','1/6']);
    assert.deepEqual(await el('#question .smallfrac:visible').allTextContents(),givens);
    await fits();
    assert(await id('atlas-tools').evaluate(e =>
      e.getBoundingClientRect().top>=document.querySelector('main').getBoundingClientRect().bottom));
    for (const name of ['question','diagram']) {
      const r = await id(name).boundingBox();
      assert(r && r.y>=0 && r.y+r.height<=height+1,name+' clipped at '+width);
    }
    const opening = el('#experiment [data-op],#grid,#reset');
    assert.equal(await opening.count(),4);
    for (const op of await opening.all()) {
      assert(await op.evaluate(e => {
        const r=e.getBoundingClientRect();
        return r.top>=0 && r.bottom<=innerHeight+1 && r.height>=44 &&
          e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }),'Action is covered at '+width);
    }
    const drawing = el('#diagram > .drawing[role=img]');
    await hit('grid');
    assert.equal(await id('grid').getAttribute('aria-pressed'),'true');
    assert.equal(await drawing.locator('.divisions i').count(),11);
    await hit('reset');
    await focused('sign-0-0');
    assert.equal(await drawing.locator('.divisions i').count(),0);
    assert.equal(await el('#experiment [data-op][aria-pressed=true]').count(),0);
    if (!touch) {
      for (const name of ['sign-0-1','x0','y0','check','hint']) {
        await p.keyboard.press('Tab');
        await focused(name);
      }
    }
    await hit('hint');
    assert.match(await id('note').innerText(),/край/);
    await sign(0,1);
    await answer(0,'11/12');
    await hit('check');
    assert(!await id('next').isVisible());
    assert.match(await id('note').innerText(),/знак|действие/);
    assert.match(await id('meaning').innerText(),/отрезали/);
    await sign(0,0);
    await answer(0,'1/0');
    await hit('check');
    await focused('y0');
    assert.match(await id('note').innerText(),/ноль|нул/);
    await answer(0,second?'5/12':'7/12');
    await hit('check');
    assert.match(await id('note').innerText(),/вычитани/);
    await hit('hint');
    assert.equal(await id('grid').getAttribute('aria-pressed'),'true');
    await hit('hint');
    assert.doesNotMatch(await visibleText(),/11\s*\/\s*12/);
    assert(!await id('next').isVisible());
    await id('x0').fill('');
    await id('y0').fill('');
    // The first slash moves focus. The denominator must not replace both fields.
    await id('x0').pressSequentially('99/11/12');
    assert.deepEqual(await fields(),['99','11/12']);
    await hit('check');
    assert(!await id('next').isVisible());
    assert.match(await id('note').innerText(),/целые числа/);
    await focused('y0');
    assert.equal(await id('y0').getAttribute('aria-invalid'),'true');
    await id('x0').fill('');
    await id('y0').fill('');
    await id('x0').pressSequentially('11/12');
    assert.deepEqual(await fields(),['11','12']);
    await hit('check');
    const stages = [[1,0,'11/12',second?'5/12':'7/12'],[2,1,'7/15','13/15'],[3,0,'5/8','1/8']];
    for (const [stage,j,value,opposite] of stages) {
      if (stage>1) {
        await focused('question');
        assert.deepEqual(await fields(),['','']);
        assert.doesNotMatch(await visibleText(),new RegExp(value));
        await sign(0,j);
        await answer(0,value);
        await hit('check');
      }
      await focused('next');
      assert((await id('solution').textContent()).includes(value));
      const [result,divisions] = value.split('/').map(Number);
      assert.equal(await drawing.locator('.divisions i').count(),divisions-1);
      assert.equal(await drawing.getAttribute('data-sign'),j?'−':'+');
      assert(await drawing.evaluate((e,ratio) => {
        const scale=e.querySelector('.lengths').getBoundingClientRect();
        const edge=e.querySelector('.pin').getBoundingClientRect();
        return scale.width>0 && Math.abs(edge.left-scale.left-scale.width*ratio)<1;
      },result/divisions),'The marker must point to the result on the one-metre scale');
      const summary=el('.contrast summary');
      await act(summary);
      const lines=await el('.contrast > div').allTextContents();
      assert.equal(lines.length,2);
      assert(lines[j].includes('= '+value) && lines[1-j].includes('= '+opposite));
      await fits();
      await act(summary);
      await hit('next');
    }
    await focused('question');
    assert.match(await el('#pair .kicker').innerText(),second?/набор 2/i:/набор 1/i);
  }

  async function solvePair(n) {
    for (const [i,[op,value]] of pairs[n-1].entries()) {
      await sign(i,op);
      await answer(i,value);
    }
    await hit('checkPair');
    await focused('question');
    assert.equal(await el('.finish .status').count(),2);
    assert.deepEqual(await el('.finish .equation').evaluateAll(rows => rows.map(row =>
      [...row.querySelectorAll('.smallfrac')].at(-1)?.textContent)),pairs[n-1].map(([,value])=>value));
    assert.equal(await id('repeat').getAttribute('href'),pairURL(n%6+1));
    await fits();
  }

  async function solo(n,withHelp=false) {
    const [a,b,op,value,unit]=solos[n-1];
    const summary=el('#solo summary'), note=id('soloNote');
    const before=requests.length, verdict=await el('.finish .status').allTextContents();
    assert(!await id('x2').isVisible());
    await act(summary);
    assert.equal(await note.getAttribute('role'),'status');
    assert(!await id('explainSolo').isVisible());
    assert.equal(await el('#solo [data-op][aria-pressed=true]').count(),0);
    assert.deepEqual(await fields(),['','']);
    // Only the two quantities from the story, no pre-filled expression.
    assert.deepEqual((await el('#solo .smallfrac:visible').allTextContents()).sort(),[a,b].sort());
    assert.doesNotMatch(await id('solo').textContent(),/=|\d+\s*[+−]\s*\d+/);
    assert(!(await id('solo').textContent()).includes(value));
    await fits();
    if(withHelp) {
      if(!touch) {
        for(const name of ['sign-2-0','sign-2-1','x2','y2','checkSolo','hintSolo']) {
          await p.keyboard.press('Tab');
          await focused(name);
        }
      }
      await hit('hintSolo');
      assert((await note.textContent()).trim());
      assert(!(await note.textContent()).includes(value));
      assert(!await id('explainSolo').isVisible());
      await sign(2,1-op);
      await answer(2,value);
      await act(summary);
      assert(!await id('x2').isVisible());
      await act(summary);
      assert.equal(await id('sign-2-'+(1-op)).getAttribute('aria-pressed'),'true');
      assert.deepEqual(await fields(),value.split('/'));
      await hit('checkSolo');
      assert(await id('explainSolo').isVisible());
      assert.doesNotMatch(await note.textContent(),/^Верно!/i);
      assert(!(await note.textContent()).includes(value));
      await hit('explainSolo');
    } else {
      // No clue about the operation until both parts of the fraction are valid.
      const format='Заполни оба окошка целыми числами.';
      for (const [x,y,target,message] of [
        ['','','x2',format], ['2x','5','x2',format], ['3','x','y2',format],
        ['3','0','y2','Знаменатель не может быть нулём.']
      ]) {
        for (const choice of [0,1]) {
          await sign(2,choice);
          await id('x2').fill(x);
          await id('y2').fill(y);
          await hit('checkSolo');
          assert.equal(await note.textContent(),message);
          await focused(target);
          assert.deepEqual(await el('#solo [aria-invalid="true"]').evaluateAll(nodes=>nodes.map(e=>e.id)),[target]);
          assert(!await id('explainSolo').isVisible());
        }
      }
      await sign(2,op);
      if(n===1){
        await id('x2').fill('');
        await id('y2').fill('');
        await id('x2').pressSequentially('99/11/18');
        assert.deepEqual(await fields(),['99','11/18']);
        await hit('checkSolo');
        assert.equal(await note.textContent(),format);
        await focused('y2');
        assert.equal(await id('y2').getAttribute('aria-invalid'),'true');
        assert(!await id('explainSolo').isVisible());
      }
      await answer(2,value);
      assert.deepEqual(await fields(),value.split('/'));
      assert.equal(await el('#solo [aria-invalid="true"]').count(),0);
      await hit('checkSolo');
      assert.match(await note.textContent(),/^Верно!/i);
      assert(!await id('explainSolo').isVisible());
    }
    assert(await note.isVisible());
    assert.equal((await note.locator('.smallfrac:visible').allTextContents()).at(-1),value);
    const feedback=(await note.textContent()).replace(/\s+/g,' ');
    assert(feedback.includes(value+' '+unit));
    assert.match(feedback,/[а-яё]+\s+[а-яё]+/i,'Explain the operation as well as the result');
    assert.deepEqual(await el('.finish .status').allTextContents(),verdict);
    assert.equal(await id('repeat').getAttribute('href'),pairURL(n%6+1));
    assert.deepEqual(requests.slice(before),[]);
    await fits();
  }

  async function correction() {
    await p.goto(pairURL(1));
    await id('pair').waitFor();
    await id('atlas-tools').waitFor({state:'attached'});
    const before = requests.length;
    await sign(0,1);
    await answer(0,'17/20');
    await hit('checkPair');
    await focused('sign-1-0');
    assert.equal(await id('notice0').innerText(),'');
    assert(!await id('reveal0').isVisible());
    await sign(1,1);
    await answer(1,'PRIVATE_MARK');
    await hit('checkPair');
    assert(!await id('reveal0').isVisible());
    assert.doesNotMatch(await p.evaluate(() => JSON.stringify([
      location.href,history.state,localStorage,sessionStorage,window.ym?.a
    ])),/PRIVATE_MARK/);
    await answer(1,'1/20');
    await hit('checkPair');
    assert.match(await id('notice0').innerText(),/действие/i);
    assert.match(await id('notice1').innerText(),/знак верен/i);
    await hit('reveal0');
    assert.match(await id('notice0').textContent(),/17\/20/);
    await hit('clue1');
    assert.match(await id('notice1').innerText(),/знаменател/);
    const draft=await fields();
    await hit('goRibbon');
    await hit('skip');
    await id('pair').waitFor();
    assert.deepEqual(await fields(),draft,'A detour through the ribbon lost the draft');
    assert.equal(await id('sign-0-1').getAttribute('aria-pressed'),'true');
    await solvePair(1);
    assert.doesNotMatch(await visibleText(),/с первой попытки/i);
    assert.match(await el('.status').first().innerText(),/разбор/i);
    assert.match(await el('.status').last().innerText(),/подсказк/i);
    await solo(1,true); // Copy and move on without solving the optional problem.
    await hit('copy');
    assert.deepEqual(await p.evaluate(() => window.copied),[pairURL(2)]);
    await p.evaluate(() => { window.denyCopy=true; });
    await hit('copy');
    const fallback=el('#copyStatus input');
    assert.equal(await fallback.inputValue(),pairURL(2));
    assert(await fallback.evaluate(e => e.readOnly && e.selectionStart===0 && e.selectionEnd===e.value.length));
    assert.deepEqual(await p.evaluate(() => window.copied),[pairURL(2)]);
    assert.deepEqual(requests.slice(before),[],'An interaction sent a request');
    await hit('another');
    await p.waitForURL(pairURL(2));
    await id('pair').waitFor();
    assert.deepEqual(await fields(),['','','','']);
  }

  try {
    await ribbon(false);
    await ribbon(true);
    await correction();
    // A full cycle tests deep links, rollover, equivalent answers and repeat credit.
    for (let n=2;n<=6;n++) {
      await p.waitForURL(pairURL(n));
      // Force a real deep link. A partial submission cannot grade the first answer.
      await p.reload();
      await id('pair').waitFor();
      assert.match(await el('#pair .kicker').innerText(),new RegExp('набор '+n,'i'));
      const [op,value]=pairs[n-1][0];
      await sign(0,op);
      await answer(0,value);
      await hit('checkPair');
      await focused('sign-1-0');
      assert.equal(await id('notice0').innerText(),'');
      assert(!await id('reveal0').isVisible());
      assert(!await id('repeat').isVisible());
      await solvePair(n);
      assert.match(await id('question').innerText(),/с первой попытки/i);
      await solo(n);
      await hit(n===2?'repeat':'another');
    }
    await p.waitForURL(pairURL(1));
    await id('pair').waitFor();
    await solvePair(1);
    assert.doesNotMatch(await visibleText(),/с первой попытки/i);
    await solo(1);
    // A different tab has its own attempt history. Merely requesting a hint
    // and reloading must not earn first-attempt credit there either.
    const other = await ctx.newPage();
    try {
      other.on('pageerror',error => errors.push(error.message));
      await other.goto(pairURL(1));
      await act(other.locator('#clue0'));
      await other.reload();
      for (const [i,[op,value]] of pairs[0].entries()) {
        await act(other.locator('#sign-'+i+'-'+op));
        await other.locator('#x'+i).fill(value);
      }
      await act(other.locator('#checkPair'));
      assert.doesNotMatch(await other.locator('.finish').innerText(),/с первой попытки/i);
    } finally { await other.close(); }
    const assign=el('#assign');
    const beforeShare=requests.length;
    await act(assign.locator('summary'));
    await p.evaluate(()=>{window.denyCopy=false;window.copied=[];});
    for(let n=1;n<=6;n++){
      await id('pick').selectOption({index:n-1});
      await hit('sendPair');
      assert.equal(await p.evaluate(()=>window.copied.at(-1)),pairURL(n));
    }
    await hit('openPair');
    await p.waitForURL(pairURL(6));
    await focused('question');
    await fits();
    await answer(0,'PRIVATE_MARK');
    await p.evaluate(()=>{
      window.print=()=>{window.printCalls=(window.printCalls||0)+1;};
    });
    await hit('print');
    assert.equal(await p.evaluate(()=>window.printCalls),1);
    const sheet=id('worksheet');
    assert.equal(await sheet.locator('section').count(),6);
    assert.doesNotMatch(await sheet.textContent(),/PRIVATE_MARK|\/20\s*км|=/);
    assert.match(await sheet.textContent(),/тропы/);
    assert.equal(await id('x0').inputValue(),'PRIVATE_MARK');
    assert.deepEqual(requests.slice(beforeShare),[]);
    assert.deepEqual(errors,[]);
    console.log('PASS fraction stories',browser.browserType().name(),width,touch?'touch':'keyboard');
  } finally { await ctx.close(); }
}

(async()=>{
  const engine=process.argv[2]||'chromium';
  assert(['chromium','webkit','firefox'].includes(engine),'Unknown browser '+engine);
  const executablePath=process.env.BROWSER_EXECUTABLE_PATH || (engine==='chromium'?process.env.CHROMIUM_PATH:undefined);
  const browser=await ({chromium,webkit,firefox})[engine].launch({executablePath});
  try { for (const size of [[320,640],[1280,850]]) await check(browser,...size); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
