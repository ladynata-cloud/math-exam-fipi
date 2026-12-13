'use strict';
// Run with node tools/profile19-discovery.browser.cjs and Playwright's Chromium
// or set CHROMIUM_PATH to an installed Chromium executable.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const pages = [
  'ege-profil/part-two/index.html',
  'downloads/trainers/ege-profil-part-two/ege-profil-part-two.html'
];

async function submit(form, ...values) {
  const inputs = form.locator('input');
  assert.equal(await inputs.count(), values.length);
  for (const [i,value] of values.entries()) await inputs.nth(i).fill(String(value));
  await form.locator('button').click();
}

const exercises = {
  async invariant(lab) {
    await lab.locator('[data-predict] button').first().click();
    const boards = lab.locator('.n19c-board');
    assert.equal(await boards.count(),2);
    for (let b=0;b<2;b++) {
      const tiles = boards.nth(b).locator('.n19c-chips button');
      for (let i=4; i>0; i--) {
        assert.equal(await tiles.count(),i+1);
        await tiles.first().click();
        await tiles.nth(b===0 ? 1 : i).click();
      }
    }
    assert.deepEqual(await lab.locator('.n19c-final').allTextContents(),['7','7']);
    const reasons = lab.locator('[data-reason] button');
    await reasons.first().click();
    assert(await lab.locator('[data-reason] .n19-err').isVisible());
    await reasons.nth(1).click();
    const input = lab.locator('[data-transfer] input');
    await input.fill('11');
    await input.press('Enter');
    assert(await lab.locator('[data-transfer] .n19-err').isVisible());
    await input.fill('6'); // 21 − 5 · 3
    await input.press('Enter');
  },
  async remainders(lab) {
    await lab.locator('.n19a-start button').first().click();
    const ray = lab.locator('.n19a-ray');
    for (const n of [3,7,27]) await ray.getByText(String(n),{exact:true}).click();
    assert.equal(await ray.locator('.n19a-hit').count(),2);
    const form = lab.locator('.n19a-test');
    await submit(form,9,33);
    assert.match(await form.locator('.n19-err').innerText(),/НОК/);
    await submit(form,9,21);
  },
  async digits(lab) {
    await lab.locator('.n19a-start button').first().click();
    await lab.locator('.n19a-pick').getByText('7',{exact:true}).click();
    await lab.getByRole('button',{name:'Поменять местами'}).click();
    assert.deepEqual(await lab.locator('.n19a-tiles strong').allTextContents(),['2','7']);
    const form = lab.locator('.n19a-test');
    await submit(form,42,5);
    assert.match(await form.locator('.n19-err').innerText(),/60/);
    await submit(form,42,6);
  },
  async extremum(lab) {
    await lab.locator('[data-predict] button').first().click();
    await lab.locator('[data-claim]').click();
    assert(await lab.locator('[data-check].n19-err').isVisible());
    await lab.locator('[data-more]').click();
    assert.match(await lab.locator('[data-area]').innerText(),/56/);
    await lab.locator('[data-claim]').click();
    await submit(lab.locator('[data-new]'),8,64);
    assert(await lab.locator('[data-result].n19-err').isVisible());
    await submit(lab.locator('[data-new]'),7,63);
  },
  async counterexample(lab) {
    await lab.locator('[data-predict] button').first().click();
    for (const i of [0,5]) await lab.locator('[data-cards] button').nth(i).click();
    assert.match(await lab.locator('[data-info]').innerText(),/49/);
    await submit(lab.locator('form[data-check]'),1,6);
    await submit(lab.locator('[data-new]'),19);
    assert(await lab.locator('[data-result].n19-err').isVisible());
    await submit(lab.locator('[data-new]'),18);
    await lab.locator('[data-wrong]').click();
    assert(await lab.locator('[data-feedback].n19-err').isVisible());
    await lab.locator('[data-right]').click();
  },
  async diophantine(lab) {
    await lab.locator('[data-predict] button').nth(2).click();
    const pairs = lab.locator('[data-pair]');
    assert.equal(await pairs.count(),8);
    for (let i=0;i<8;i++) {
      await pairs.nth(i).click();
      assert(await lab.locator('.n19c-draw svg').isVisible());
    }
    assert.equal(await pairs.filter({hasText:'✓'}).count(),3);
    await lab.locator('[data-error] button').nth(1).click(); // 20 = 6² − 4²
    const reasons = lab.locator('[data-proof] button');
    await reasons.first().click();
    assert(await lab.locator('[data-proof] .n19-err').isVisible());
    await reasons.nth(1).click(); // 2026 = 4 · 506 + 2
  }
};

async function run(browser, file, width) {
  const context = await browser.newContext({
    viewport:{width,height:820},offline:true,serviceWorkers:'block',reducedMotion:'reduce'
  });
  const errors = [];
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  const url = pathToFileURL(path.resolve(__dirname,'..',file)).href;
  const fits = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),'horizontal overflow');
  // Opening a guided task after the lab may create a record with help.
  // Until that point the current topic must have no records at all.
  const untouched = async topic => assert.deepEqual(await page.evaluate(name=>
    Object.keys(localStorage).filter(key=>key.startsWith('mathExam.profile.partTwo.v1.'+name+'-'))
  , topic),[], 'experiments must not create exam attempts');
  try {
    for (const [name,experiment] of Object.entries(exercises)) {
      const topic = 'numbers-'+name;
      console.log(file, width, topic);
      await page.goto(url+'#lesson/'+topic+'/model');
      const lab = page.locator('.n19-experiment'), tail = page.locator('.n19-after');
      await lab.waitFor();
      if(name==='extremum')assert.equal(await page.locator('main h1').innerText(),'Оценка и достигающий её пример');
      assert(await tail.isHidden());
      await fits();
      await experiment(lab);
      await fits();
      await tail.locator('button.n19-primary').click();
      const lines = tail.locator('.n19-lines button');
      assert.equal(await lines.count(),3);
      await lines.first().click();
      assert(await tail.locator('.n19-err').isVisible());
      assert.equal(await tail.locator('a').count(),0);
      await lines.nth(['invariant','remainders'].includes(name)?2:1).click();
      assert(await tail.locator('.n19-ok').isVisible());
      await fits();
      await untouched(topic);
      const guided = '#task/'+topic+'-1/guided';
      assert.equal(await tail.locator('a').last().getAttribute('href'),'#task/'+topic+'-4/independent');
      await tail.locator('a[href="'+guided+'"]').click();
      await page.locator('#step-answer').waitFor();
      assert.equal(new URL(page.url()).hash,guided);
      await fits();
    }
    await page.goto(url+'#fipi/2027/19');
    await page.locator('.n19-start').waitFor();
    assert.deepEqual(await page.locator('main .stats .tag').allTextContents(),
      ['36 условий','Самостоятельные ответы: 0','С опорой: 0']);
    // An update in another tab must not discard the current board.
    await page.goto(url+'#lesson/numbers-invariant/model');
    await page.locator('[data-predict] button').first().click();
    const cell = page.locator('.n19c-chips button').first();
    await cell.click();
    const html = await page.locator('.n19-experiment').innerHTML();
    await page.evaluate(()=>{
      const key = window.ProfilePartTwoApp.store.key('numbers-invariant-1');
      window.dispatchEvent(new StorageEvent('storage',{key}));
    });
    assert.equal(await page.locator('.n19-experiment').innerHTML(),html);
    // The shared hint renderer must still accept tasks that have no numbers metadata.
    await page.goto(url+'#task/h12-monthly-balance-1/guided');
    await page.locator('#step-hint').click();
    await page.locator('main .hint [data-method-question]').waitFor();
    assert.equal(await page.locator('#number-step-error').count(),0);
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const file of pages) for (const width of [360,1100]) await run(browser,file,width);
    console.log('№19: 24 journeys passed in offline browser contexts.');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
