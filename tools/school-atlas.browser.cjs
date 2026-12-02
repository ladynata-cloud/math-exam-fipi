'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const site = process.env.ATLAS_BASE_URL;
const standalone = process.argv[2];
if (!site || !standalone) throw Error('Set ATLAS_BASE_URL to the static site root and pass the standalone HTML file path.');
const local = pathToFileURL(standalone).href;
async function scenario(browser,width,offline) {
  const ctx = await browser.newContext({viewport:{width,height:800},offline,reducedMotion:'reduce'});
  const page = await ctx.newPage(), errors=[], external=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if (/^https?:/.test(r.url()) && (!site || !r.url().startsWith(site))) external.push(r.url());});
  if (offline) await page.goto(local);
  else {
    await page.goto(site);
    await page.getByRole('link',{name:'Карта навыков',exact:true}).click();
  }
  const choose = name => page.getByRole('link',{name,exact:true}).click();
  const expectTitle = title => page.getByRole('heading',{level:1,name:title,exact:true}).waitFor();
  assert.equal(await page.locator('.region').count(),7);
  await page.locator('.region').filter({hasText:'Геометрия и сечения'}).focus();
  await page.keyboard.press('Enter');
  await choose('Стереометрия и сечения');
  await choose('Стереометрия');
  await expectTitle('Стереометрия');
  assert.equal(new URL(await page.locator('.launch').getAttribute('href'),'https://mathexam.space').hash,'#starter-01');
  await page.locator('.branch').getByRole('link',{name:'Геометрические доказательства'}).click();
  await expectTitle('Геометрические доказательства');
  assert.ok((await page.locator('.launch').getAttribute('href')).includes('oge-task24-proofs'));
  await page.goBack();
  await expectTitle('Стереометрия');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'atlas-title');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.evaluate(()=>document.querySelector('#scene').getAnimations().length),0);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  await choose('Вся карта');
  await page.locator('.region').filter({hasText:'Школьная алгебра'}).click();
  await choose('Алгебра');
  await choose('Функции и графики');
  await choose('Исследовать разности');
  const lab = offline ? page.frameLocator('iframe') : page;
  await lab.locator('#problem h2').waitFor();
  assert.ok((await lab.locator('#problem h2').innerText()).includes('количество'));
  if (offline) {
    await lab.locator('[data-lab="witness"]').click();
    await lab.locator('input').first().waitFor();
    await lab.locator('[data-atlas-back]').click();
    await page.locator('.region').first().waitFor();
  }
  assert.deepEqual(errors,[]);
  if (offline) assert.deepEqual(external,[]);
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, args:['--no-sandbox']});
  try {
    for (const width of [320,1280]) for (const offline of [false,true]) await scenario(browser,width,offline);
    const ctx=await browser.newContext({javaScriptEnabled:false});
    const page=await ctx.newPage();
    await page.goto(site+'school-discovery/');
    await page.getByRole('link',{name:'Карта навыков'}).click();
    assert.equal(await page.locator('noscript a').count(),7);
    await page.getByRole('link',{name:'Сечения многогранников'}).click();
    assert.ok(page.url().endsWith('/stereo-course/sections/#starter-01'));
    await ctx.close();
    console.log('SCHOOL_ATLAS_BROWSER_OK 320/1280, site/file, keyboard/history, offline labs and JS-free course entry');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
