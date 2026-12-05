'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');

const root = process.env.MATHEXAM_TEST_ROOT || path.resolve(__dirname, '..');
const school = require(path.join(root, 'ege-profil/part-two/optimal-choice'));
const recordKey = 'mathexam:profile-optimal-choice:v1';
const stampPrefix = 'mathexam:profile-optimal-choice:review:v1:';
const firstDay = Date.UTC(2026, 10, 20, 13);
const day = 86400000;
const boardHashes = ['#task/oc-integer-2', '#task/oc-mixed-5'];

async function clock(page, time) {
  await page.evaluate(value => { window.reviewTestTime = value; }, time);
}

async function map(page, base) {
  await page.goto(base + school.route);
  await page.evaluate(() => ProfilePartTwoApp.render());
  await page.getByRole('heading', {name:'Школа оптимального выбора'}).waitFor();
}

async function condition(page, base, station, number) {
  await page.goto(base + school.href(station, number-1));
  await page.locator('main > a.back[href="' + school.href(station) + '"]').waitFor();
  await page.locator('main > .eyebrow').filter({hasText:number + ' из '}).waitFor();
  await page.locator('#oc-form').waitFor();
}

async function submit(page, stationId, number, mode = 'correct') {
  const target = school.stations.find(s => s.id === stationId).tasks[number-1];
  for (const [i, field] of target.fields.entries()) {
    const value = mode === 'correct' ? String(field.answer) : mode === 'wrong' ? '987654321' : '';
    await page.locator('#oc-' + i).fill(value);
  }
  await page.locator('#oc-form [type=submit]').press('Enter');
  const feedback = page.locator('#oc-feedback');
  if (mode === 'correct') await feedback.locator('.complete').waitFor();
  else if (mode === 'wrong') await feedback.getByText(/Проверьте поля/).waitFor();
  else await feedback.getByText(/Заполните все поля/).waitFor();
}

const review = page => page.locator('[aria-labelledby=oc-review-title]');
const stamps = page => page.evaluate(prefix => Object.fromEntries(Object.keys(localStorage)
  .filter(key => key.startsWith(prefix)).map(key => [key.slice(prefix.length), Number(localStorage.getItem(key))])), stampPrefix);
const records = page => page.evaluate(key => JSON.parse(localStorage.getItem(key) || '{}'), recordKey);

async function firstRepeatAndReset(page, base) {
  await map(page, base);
  const legacy = {first:true, correct:true, attempts:1, help:false, proof:'Мой старый текст', inputs:['2','3']};
  const familiar = {first:false, correct:false, attempts:0, help:true, proof:'Ранее разобрали с учителем', inputs:[]};
  await page.evaluate(({key,legacy,familiar}) => localStorage.setItem(key, JSON.stringify({'fixed-2':legacy,'integer-3':familiar})),
    {key:recordKey,legacy,familiar});
  await clock(page, firstDay + 12*day);
  await map(page, base);
  assert.equal(await review(page).count(), 0, 'older stored success has no invented date');
  assert.deepEqual((await records(page))['fixed-2'], legacy);
  assert.deepEqual(await stamps(page), {});

  await clock(page, firstDay);
  await condition(page, base, 'integer', 2);
  await page.locator('#oc-proof').fill('Минимум среди допустимых целых проверю отдельно.');
  await page.locator('#oc-hint').press('Enter');
  await submit(page, 'integer', 2, 'blank');
  await submit(page, 'integer', 2, 'wrong');
  assert.deepEqual(await stamps(page), {}, 'only accepted submissions date a task');
  await submit(page, 'integer', 2);
  assert.deepEqual(await stamps(page), {'integer-2':firstDay});
  assert.equal((await records(page))['integer-2'].first, false);

  await clock(page, firstDay + 3*day-1);
  await submit(page, 'integer', 2, 'wrong');
  await map(page, base);
  assert.deepEqual(await stamps(page), {'integer-2':firstDay});
  assert.equal(await review(page).count(), 0, 'one millisecond before three days');
  await clock(page, firstDay + 3*day);
  await map(page, base);
  const link = page.locator('[data-oc-review=integer]');
  assert.equal(await link.getAttribute('href'), school.href('integer',3), 'exclude the guided example, source and previously helped condition');
  assert.match(await link.innerText(), /без сохранённой работы/);
  await link.press('Enter');
  await page.locator('main > .eyebrow').filter({hasText:'4 из '}).waitFor();
  await page.locator('#oc-hint').press('Enter');
  await map(page, base);
  assert.match(await link.innerText(), /Повтор знакомого условия/);
  assert.equal(await link.getAttribute('href'), school.href('integer',2));
  await link.press('Enter');
  await page.locator('main > .eyebrow').filter({hasText:'3 из '}).waitFor();
  assert.equal(await page.locator('#oc-proof').inputValue(), familiar.proof);
  await clock(page, firstDay + 3*day + 1000);
  await submit(page, 'integer', 3);
  assert.equal((await records(page))['integer-3'].first, false, 'a previously opened hint stays attached to a repeated task');
  await map(page, base);
  assert.equal(await review(page).count(), 0, 'correct repetition restarts only this skill');
  await page.reload();
  await clock(page, firstDay + 6*day + 999);
  await map(page, base);
  assert.equal(await review(page).count(), 0);
  await clock(page, firstDay + 6*day + 1000);
  await map(page, base);
  assert.match(await link.innerText(), /Повтор знакомого условия/);
  assert.deepEqual((await records(page))['fixed-2'], legacy);
  assert.equal((await records(page))['integer-2'].proof, 'Минимум среди допустимых целых проверю отдельно.');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
}

async function twoTabs(page, base) {
  await condition(page,base,'integer',2);
  const second=await page.context().newPage();
  try {
    await condition(second,base,'integer',2);
    await second.locator('#oc-hint').press('Enter');
    await second.locator('#oc-proof').fill('Во второй вкладке записал проверку целых кандидатов.');
    await second.locator('#oc-0').fill('999');
    await page.locator('#oc-1').fill('111');
    let personal=await records(page);
    assert.equal(personal['integer-2'].inputs[0],'999');
    assert.equal(personal['integer-2'].inputs[1],'111');
    await submit(second,'integer',2,'wrong');
    await condition(second,base,'payoff',4);
    await second.locator('#oc-proof').fill('Черновик по другой задаче.');
    await submit(page,'integer',2);
    personal=await records(page);
    assert.equal(personal['integer-2'].correct,true);
    assert.equal(personal['integer-2'].help,true);
    assert.equal(personal['integer-2'].first,false);
    assert.equal(personal['integer-2'].attempts,2);
    assert.equal(personal['integer-2'].proof,'Во второй вкладке записал проверку целых кандидатов.');
    assert.equal(personal['payoff-4'].proof,'Черновик по другой задаче.');
  } finally { await second.close(); }
}

async function all48(page, base) {
  await map(page, base);
  await clock(page, firstDay);
  await condition(page, base, 'mixed', 5);
  await submit(page, 'mixed', 5);
  await clock(page, firstDay+2*day);
  await condition(page, base, 'mixed', 3);
  await submit(page, 'mixed', 3);
  await clock(page, firstDay+3*day);
  await map(page, base);
  const links = page.locator('[data-oc-review]');
  assert.equal(await links.count(),1, 'recent timing practice does not postpone integer-budget practice in the mixed station');
  assert.equal(await links.getAttribute('data-oc-review'),'integerBudget');
  assert.equal(await links.getAttribute('href'),school.href('integer',4));

  await condition(page, base, 'boundary', 1);
  await submit(page, 'boundary', 1);
  await clock(page, firstDay+6*day);
  await map(page, base);
  assert.equal(await page.locator('[data-oc-review="fixed-with-capacity"]').getAttribute('href'), school.href('boundary',1),
    'a fixed order with a capacity ceiling retains the ceiling in its follow-up');
  assert.equal(await page.locator('[data-oc-review=fixed]').count(),0);

  await clock(page, firstDay+7*day);
  for (const station of school.stations) for (let i=0;i<station.tasks.length;i++) {
    await condition(page,base,station.id,i+1);
    const earlierSuccess=station.id==='mixed' && i===4;
    if(earlierSuccess)await page.locator('#oc-hint').press('Enter');
    await submit(page,station.id,i+1);
    if(earlierSuccess){
      assert.match(await page.locator('#oc-feedback').innerText(),/Это повтор/);
      assert.equal((await records(page))['mixed-5'].first,true,'the earlier genuine first success stays credited');
    }
  }
  const dated = await stamps(page);
  assert.equal(Object.keys(dated).length,48);
  for (const station of school.stations) for (let i=0;i<station.tasks.length;i++) {
    assert.equal(dated[station.id+'-'+(i+1)],firstDay+7*day);
  }
  await clock(page, firstDay+10*day);
  await map(page,base);
  assert.equal(await links.count(),10, 'nine model kinds with the limited fixed-order case tracked separately');
  assert((await links.allTextContents()).every(title=>title.includes('Повтор знакомого условия')));
  for(const hash of await links.evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href')))) {
    assert(!boardHashes.includes(hash));
    assert(hash.startsWith(school.route+'/'));
  }
}

test('personal optimal-choice review ages from a real success, preserves older work and links to the same skill', {
  skip: !(process.env.CI || process.env.SCHOOL_ROUTE_BROWSER==='1') && 'set SCHOOL_ROUTE_BROWSER=1 for Chromium',
  timeout:220000
}, async t => {
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  t.after(()=>browser.close());
  const slug='ege-profil-part-two', folder=path.join(root,'downloads/trainers',slug);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'optimal-choice-delay-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  execFileSync('python3',['-m','zipfile','-e',path.join(folder,slug+'-package.zip'),temp]);
  const formats={web:'http://localhost/ege-profil/part-two/',html:pathToFileURL(path.join(folder,slug+'.html')).href,
    zip:pathToFileURL(path.join(temp,slug+'.html')).href};
  for(const [format,base] of Object.entries(formats)) await t.test(format,async()=>{
    for(const exercise of [firstRepeatAndReset,twoTabs,all48]){
      const context=await browser.newContext({offline:format!=='web',viewport:{width:320,height:840}});
      try{
        await context.addInitScript(value=>{window.reviewTestTime=value;Date.now=()=>window.reviewTestTime;},firstDay);
        if(format==='web')await context.route('http://localhost/**',async route=>{
          const name=new URL(route.request().url()).pathname;
          const file=path.resolve(root,'.'+name,name.endsWith('/')?'index.html':'');
          if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:'missing'});
          return route.fulfill({path:file});
        });
        const page=await context.newPage(),errors=[];
        page.setDefaultTimeout(5000);page.on('pageerror',error=>errors.push(error.message));
        await exercise(page,base);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  });
});
