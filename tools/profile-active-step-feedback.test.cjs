'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {feedback} = require('../ege-profil/rehearsal/practice.js');
const dir = __dirname + '/../ege-profil/rehearsal/';
const files = fs.readdirSync(dir).filter(name=>name.endsWith('.js') && !['practice.js','entry.js'].includes(name));
const bank = Object.assign({},...files.map(name=>require(dir+name)));

function exact(value) {
  for (let d=1;d<=10000;d++) {
    const n = Math.round(d*value);
    if (n/d === value) return n+'/'+d;
  }
  throw Error('Missing rational input '+value);
}

test('Образцы записи не подсказывают ни ответ, ни следующий шаг',()=>{
  const examples = ['', '  ', '−2/', '−2 / −00', '2.', '3:4', 'x=2'];
  let count=0, parts=0;
  for (const make of Object.values(bank)) for (let i=0;i<3;i++) {
    const q=make(i);
    for (let step=-1;step<q.steps.length;step++) {
      for (const raw of examples) {
        const advice=feedback(q,raw,step);
        assert(advice.format && !advice.help && !advice.first);
        assert.doesNotMatch(advice.message,/\d/);
      }
      const expected=step<0 ? q.answer : q.steps[step][2];
      assert.equal(feedback(q,exact(expected),step),null,q.prompt);
    }
    assert.equal(feedback(q,exact(q.mistake[0])).message,q.mistake[1]);
    for (const [j,part] of q.steps.slice(0,-1).entries()) {
      assert.notEqual(part[2],q.answer,q.prompt);
      const advice=feedback(q,exact(part[2]));
      assert(advice.help && advice.message);
      if (q.choiceCount && part[2] >= 1 && part[2] <= q.choiceCount) {
        assert(!advice.first && !advice.part);
        parts++;
        continue;
      }
      assert.equal(advice.first,part[2]===q.steps[0][2],q.prompt);
      if (part[2]!==q.mistake[0]) {
        assert.equal(advice.part,part[0]);
        const next=q.steps[j+1];
        assert.equal(advice.message,next[j+2===q.steps.length ? 1 : 0]);
      }
      parts++;
    }
    count++;
  }
  assert.equal(count,708);
  console.log(count+' exercises, '+parts+' intermediate values');
});

test('№2 · неверный номер варианта не подтверждает найденный сдвиг',()=>{
  for (const [id,choice] of [['arCompare',4],['arStretch',2],['arReverse',2]]) {
    const q=bank[id](0);
    assert.equal(q.steps[0][2],choice);
    assert(q.choiceCount>=choice);
    const response=feedback(q,String(choice));
    assert(response.help && !response.first && !response.part);
    assert.equal(feedback(q,String(choice),0),null);
  }
});

const prefix='mathexam.profile.rehearsal.v1.';
async function simulate(browser,width) {
  const page=await browser.newPage({viewport:{width,height:width===320 ? 568 : 720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const base='http://localhost/ege-profil/start/';
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    const file='.'+url.pathname+(url.pathname.endsWith('/')?'index.html':'');
    if(url.origin!=='http://localhost' || file.includes('..') || !fs.existsSync(file)) return route.abort();
    return route.fulfill({path:file});
  });
  const d=page.locator('[data-profile-practice] dialog[open]');
  const input=d.locator('#value');
  const next=d.getByRole('button',{name:'Продолжить со второго шага'});
  const send=async raw=>{await input.fill(raw);await input.press('Enter');};
  const read=id=>page.evaluate(k=>JSON.parse(localStorage[k]),prefix+id);
  const open=async(n,id)=>{
    await page.goto(base+'#fipi/2027/'+n,{waitUntil:'domcontentloaded'});
    await page.locator('[data-rehearse="'+n+'"]').first().press('Enter');
    await d.locator('select').selectOption(id);
    await d.locator('#title').filter({hasText:bank[id](0).title}).waitFor();
  };
  const close=async()=>{await page.keyboard.press('Escape');await d.waitFor({state:'detached'});};
  await open(7,'trSinTable');
  for(const [text,pattern] of [['',/Сначала/],['3/',/знаменатель/],['3\/−00',/нулю/],['3,',/разделитель/]]) {
    await send(text);
    assert.match(await d.locator('#message').textContent(),pattern);
    const state=await read('trSinTable');
    assert(!state.help && !state.mistake && !state.result);
  }
  await send('−2');
  assert.equal((await read('trSinTable')).result,'alone');
  await close();
  await open(3,'sHeight');
  await send('80/2');
  assert.match(await d.locator('#message').textContent(),/280/);
  assert.match(await d.locator('.eyebrow').textContent(),/с помощью/);
  assert(await next.isVisible());
  assert(await next.evaluate(button=>{
    const panel=button.closest('dialog'),rect=button.getBoundingClientRect();
    return rect.bottom <= panel.getBoundingClientRect().bottom+1 &&
      panel.querySelector('#message').getBoundingClientRect().top >= panel.querySelector('header').getBoundingClientRect().bottom-1 &&
      panel.scrollWidth<=panel.clientWidth+1;
  }));
  await input.fill('80');
  assert(!await next.isVisible());
  await send('40');
  await page.reload();
  await open(3,'sHeight');
  assert.equal(await input.inputValue(),'40');
  assert.equal(await input.getAttribute('aria-invalid'),'true');
  assert(await next.evaluate(button=>button.getBoundingClientRect().bottom<=button.closest('dialog').getBoundingClientRect().bottom+1));
  await next.press('Enter');
  assert.equal((await read('sHeight')).step,1);
  assert.equal(await input.inputValue(),'');
  assert.match(await d.locator('#step').textContent(),/высота/);
  await send('40');
  assert.match(await d.locator('#message').textContent(),/предыдущий шаг/);
  await send('7');
  assert.equal((await read('sHeight')).result,'help');
  await d.getByText('Решить другую задачу',{exact:true}).press('Enter');
  await send('3');
  assert.equal((await read('sHeight')).result,'alone');
  await close();

  // Existing sessions keep their own condition and drawing, the new ones
  // have four different quantities. No grade or history is copied over.
  await open(11,'anLine');
  assert.match(await d.locator('.prompt').textContent(),/B\(2; 2\)/);
  await send('2');
  assert.match(await d.locator('#message').textContent(),/наклоном.*координатами B/);
  await send('6');
  assert(!await next.isVisible());
  assert.match(await d.locator('#message').textContent(),/коэффициент k/);
  await close();
  await page.evaluate(k=>{
    const s=JSON.parse(localStorage[k]);
    delete s.distinctSteps;
    s.draft='2';
    localStorage[k]=JSON.stringify(s);
  },prefix+'anLine');
  await page.reload();
  await open(11,'anLine');
  assert.match(await d.locator('.prompt').textContent(),/B\(1; 0\)/);
  assert.equal(await input.inputValue(),'2');
  await send('4');
  assert.equal((await read('anLine')).result,'help');
  await close();
  // Distinguish height and direction in the dialog itself. A fresh drawing
  // must survive a reload, while an older saved one must never be replaced.
  const sides=()=>d.locator('figure svg circle').evaluateAll(nodes=>{
    const yy=nodes.map(n=>Number(n.getAttribute('cy')));
    return [yy.filter(y=>y>130).length,yy.filter(y=>y<130).length];
  });
  const again=()=>d.getByText('Решить другую задачу',{exact:true}).press('Enter');
  await open(8,'dSlope');
  assert.deepEqual(await sides(),[4,3]);
  await send('1');
  await again();
  assert.deepEqual(await sides(),[2,5]);
  await send('5');
  assert.match(await d.locator('#message').textContent(),/Высота точки/);
  await send('2');
  await next.press('Enter');
  await d.getByText('Подсказка',{exact:true}).press('Enter');
  await input.fill('1');
  await page.reload();
  await open(8,'dSlope');
  assert.deepEqual(await sides(),[2,5]);
  assert.equal(await input.inputValue(),'1');
  assert.equal((await read('dSlope')).step,1);
  assert(await d.locator('.hint').isVisible());
  assert(await d.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  await input.press('Enter');
  await send('4');
  assert.equal((await read('dSlope')).result,'help');
  await again();
  assert.deepEqual(await sides(),[4,4]);
  await send('5');
  assert.equal((await read('dSlope')).result,'alone');
  await close();

  await open(11,'anBaseLog');
  const logPrompt=async (i,original)=>{
    assert.equal(await d.locator('.prompt').textContent(),bank.anBaseLog(i,original).prompt);
    assert.equal(await d.locator('figure svg circle').getAttribute('cx'),i===1?'212.25':original?'256':'68.5');
  };
  await logPrompt(0,false);
  await send('2');
  await next.press('Enter');
  await input.fill('3');
  await page.reload();
  await open(11,'anBaseLog');
  await logPrompt(0,false);
  assert.equal((await read('anBaseLog')).step,1);
  assert.equal(await input.inputValue(),'3');
  await input.press('Enter');
  assert.match(await d.locator('#message').textContent(),/сам логарифм/);
  await send('4');
  assert.equal((await read('anBaseLog')).result,'help');
  await again();
  await logPrompt(1,false);
  await input.fill('−0,75');
  await page.reload();
  await open(11,'anBaseLog');
  await logPrompt(1,false);
  assert.equal(await input.inputValue(),'−0,75');
  await send('0');
  assert.equal((await read('anBaseLog')).result,'alone');
  await close();
  for (const round of [0,1]) for (const draft of ['','3']) {
    const saved={round,draft,work:'',step:0,stage:'try',mistake:false,
      wrong:false,hint:false,picked:[],help:false,result:'',attempt:''};
    await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[prefix+'anBaseLog',saved]);
    await page.reload();
    await open(11,'anBaseLog');
    await logPrompt(round,true);
    assert.equal(await input.inputValue(),draft);
    await send(round?'0':'4');
    assert.equal((await read('anBaseLog')).result,'alone');
    await close();
  }
  for (const [round,oldSides] of [[1,[4,3]],[2,[3,5]]]) {
    const saved={round, draft:'7',work:'',step:0, stage:'try', mistake:false,
      wrong:false,hint:false,picked:[],help:false,result:'',attempt:''};
    await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[prefix+'dSlope',saved]);
    await page.reload();
    await open(8,'dSlope');
    assert.deepEqual(await sides(),oldSides);
    assert.equal(await input.inputValue(),'7');
    await send(round===1?'4':'5');
    assert.equal((await read('dSlope')).result,'alone');
    if(round===1){
      await again();
      assert.deepEqual(await sides(),[4,4]);
      await send('4');
      assert.match(await d.locator('#message').textContent(),/каждую сторону оси/);
      assert.equal((await read('dSlope')).result,'');
    }
    await close();
  }
  for (const round of [0,1,2]) {
    const saved={round,draft:round?'13':'',work:'',step:0,stage:'try',mistake:false,
      wrong:false,hint:false,picked:[],help:false,result:'',attempt:''};
    await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[prefix+'anParabola',saved]);
    await page.reload();
    await open(11,'anParabola');
    const old=bank.anParabola(round,true), next=bank.anParabola((round+1)%3);
    assert.equal(await d.locator('.prompt').textContent(),old.prompt);
    assert.equal(await input.inputValue(),saved.draft);
    await send(String(old.answer));
    if(round===2) await d.getByText('Повторить знакомый пример',{exact:true}).press('Enter');
    else await again();
    assert.equal(await d.locator('.prompt').textContent(),next.prompt);
    const wrong=String(next.unsquared[0]);
    await send(wrong);
    assert.match(await d.locator('#message').textContent(),/разность абсцисс/);
    await page.reload();
    await open(11,'anParabola');
    assert.equal(await d.locator('.prompt').textContent(),next.prompt);
    assert.equal(await input.inputValue(),wrong);
    await send(String(next.answer));
    assert.equal((await read('anParabola')).result,'help');
    await close();
  }
  // fShift was stored without separateHeights even after dSlope adopted it.
  // The pending answer belongs to the old graph until the next round starts.
  const oldHyperbola={round:1,draft:'',work:'-6',step:1,stage:'steps',mistake:false,
    wrong:false,hint:true,picked:[],help:true,result:'',attempt:''};
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[prefix+'fShift',oldHyperbola]);
  await page.reload();
  await open(11,'fShift');
  assert.equal(await d.locator('.prompt').textContent(),bank.fShift(1,true).prompt);
  assert.equal(await input.inputValue(),'-6');
  await input.press('Enter');
  await send('8');
  assert.equal((await read('fShift')).result,'help');
  await again();
  assert.equal(await d.locator('.prompt').textContent(),bank.fShift(2).prompt);
  await send('39'); // k multiplied by the new denominator, then shifted.
  assert.equal((await read('fShift')).result,'');
  await page.reload();
  await open(11,'fShift');
  assert.equal(await d.locator('.prompt').textContent(),bank.fShift(2).prompt);
  assert.equal(await input.inputValue(),'39');
  await send('7');
  assert.equal((await read('fShift')).result,'help');
  await close();
  assert.deepEqual(errors,[]);
  await page.close();
}
test('Пустой ввод, продолжение с найденной площади и прежний черновик на двух экранах',async()=>{
  const browser=await chromium.launch();
  try {for(const width of [320,1280])await simulate(browser,width);}
  finally {await browser.close();}
});
