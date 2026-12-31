'use strict';
// Run after rebuilding the two downloads. The random fixture selects published
// questions. Answers and assistance are submitted only through visible controls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const cases = [
  // 30° + 80° in the trapezoid, then 196/4 in the parallelogram.
  {slug:'oge-task17-quadrilaterals', seed:462838726, key:'oge17-chetyrehugolniki',
    input:'#ans', check:'#chk', next:'#nxt', prompt:'.qtext',
    first:/трапеции.*30°.*80°/, second:/параллелограмма.*196/, answers:['110','49']},
  // Bases 4 and 2 give a midline of 3. The next parallel segment is 4(8−5)/8.
  {slug:'oge-task18-grid', seed:1374393701, key:'oge18-kletki',
    input:'#ansIn', check:'#chkBtn', next:'#nextBtn', prompt:'#main .task',
    first:/трапеция.*средней линии/, second:/треугольник.*отрезком AB/, answers:['3','1,5']}
];

async function run(browser, url, item, width) {
  const context = await browser.newContext({offline:true, viewport:{width,height:900}, reducedMotion:'reduce'});
  try {
    await context.addInitScript(seed => {
      let v=seed;
      Math.random=()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296;};
    }, item.seed);
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
    await page.goto(url);
    const $ = sel => page.locator(sel);
    const solved = () => page.evaluate(key => {
      const progress = JSON.parse(localStorage.getItem('mathExamCourseProgress.v1') || '{}');
      return Object.values(progress[key]?.solvedByType || {}).reduce((a,b) => a+b, 0);
    }, item.key);
    assert.match(await $(item.prompt).innerText(), item.first);
    assert.equal(await solved(), 0);
    await $(item.input).fill('-999');
    await $(item.check).click();
    assert.match(await $('#fb').innerText(), /неверно/i);
    await $(item.input).fill(item.answers[0]);
    await $('#courseHintToggle').click();
    assert(await $('#courseHintPanel').isVisible());
    await $('#courseHintToggle').click();
    assert(await $('#courseHintPanel').isHidden());
    assert.equal(await $(item.input).inputValue(), item.answers[0]);
    await $(item.check).click();
    assert.match(await $('#fb').innerText(), /^Верно!.*Решено с подсказкой\./);
    assert.equal(await solved(), 0, 'closing the explanation does not restore independent credit');
    await $(item.next).click();
    assert.match(await $(item.prompt).innerText(), item.second);
    await $(item.input).fill(item.answers[1]);
    await $(item.input).press('Enter');
    assert.match(await $('#fb').innerText(), /^Верно!/);
    assert.doesNotMatch(await $('#fb').innerText(), /с подсказкой/);
    assert.equal(await solved(), 1, 'help belongs to the preceding question only');
    await page.reload();
    assert.equal(await solved(), 1);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

(async () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(),'oge-geometry-offline-'));
  let browser;
  try {
    browser = await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.CHROMIUM_EXECUTABLE_PATH} : {})});
    for (const item of cases) {
      const dir = path.resolve(__dirname, '../downloads/trainers', item.slug);
      const filename = item.slug + '.html';
      const html = fs.readFileSync(path.join(dir, filename));
      const packed = execFileSync('python3', ['-c',
        'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.namelist().count(sys.argv[2])==1 and not z.testzip(); sys.stdout.buffer.write(z.read(sys.argv[2]))',
        path.join(dir, item.slug+'-package.zip'),filename],{maxBuffer:8*1024*1024});
      assert(html.equals(packed), 'separate and ZIP HTML must be identical');
      const file = path.join(scratch,filename);
      fs.writeFileSync(file,packed);
      for (const width of [360,1366]) {
        await run(browser,pathToFileURL(file).href,item,width);
        console.log('PASS', item.slug, width, 'assisted, fresh independent, reload');
      }
    }
  } finally {
    if (browser) await browser.close();
    fs.rmSync(scratch,{recursive:true,force:true});
  }
})().catch(error => {console.error(error);process.exitCode=1;});
