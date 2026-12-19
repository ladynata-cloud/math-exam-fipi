'use strict';
// Run with CHROMIUM_EXECUTABLE_PATH if Chromium is installed system-wide.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const url='https://mathexam.space/stereo-course/pogorelov-10-11/#pog-ex-6-29';
const key='mathexam.reader.v1.2022.pog-ex-6-29';

async function run(browser,width) {
  const page=await browser.newPage({viewport:{width,height:800},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    const f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    return u.origin===new URL(url).origin && f.startsWith(root+path.sep) && fs.existsSync(f)
      ?route.fulfill({path:f}):route.abort();
  });
  const field=page.locator('#br-answer'), reply=page.locator('.br-own .br-feedback');
  const mark=page.locator('.br-path .br-mark'),button=reply.locator('button');
  async function enter(value){
    await field.fill(value);
    await field.press('Enter');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    return reply.innerText();
  }
  async function restart(stored){
    await page.evaluate(([key,record])=>{
      if(record)localStorage.setItem(key,JSON.stringify(record));
      else localStorage.removeItem(key);
    },[key,stored]);
    await page.reload();
    await field.waitFor();
  }
  await page.goto(url);
  await field.waitFor();
  assert.match(await page.locator('.br-own label').innerText(),/м²/);
  const old={draft:'1600*pi',wrong:true,revealed:0};
  await restart(old);
  assert.equal(await field.inputValue(),old.draft);
  assert.match(await enter(old.draft),/дм².*м²/);
  assert.match(await enter('4*pi'),/радиусом.*квадрат/);
  assert.match(await enter('16*pi'),/После исправления/);
  assert.equal(await mark.innerText(),'После исправления');

  await restart();
  assert.match(await enter('1600π дм²'),/дм².*м²/);
  assert.match(await enter('π*(41^2-9^2)'),/поместится в ряду/);
  assert.equal(await page.locator('.br-first').getAttribute('open'),null);
  await button.click();
  assert.match(await reply.innerText(),/10 · 10 = 100/);
  await page.reload();
  await field.waitFor();
  assert.match(await reply.innerText(),/10 · 10 = 100/);
  assert.match(await enter('4π'),/радиусом.*квадрат/);
  await button.click();
  assert.match(await reply.innerText(),/измеряется в метрах/);
  await button.click();
  assert.match(await reply.innerText(),/π · r²/);
  assert.doesNotMatch(await reply.innerText(),/16π/);
  assert.match(await enter('16 м²'),/площади круга/);
  assert.match(await enter('40 дм'),/длина радиуса/);
  assert.match(await enter('π · 4² м²'),/С помощью/);
  assert.equal(await mark.innerText(),'С помощью');

  await restart();
  assert.match(await enter('1600π дм²'),/дм².*м²/);
  assert.match(await enter('16π м²'),/Самостоятельно/);
  for(const wrong of ['16π дм²','16π м','1600π м²']){
    await restart();
    assert.match(await enter(wrong),/единицу измерения|дм².*м²/);
    await page.reload();
    await field.waitFor();
    assert.match(await enter('16π'),/После исправления/);
  }
  for(const raw of ['16π','16pi м^2','1600*pi/100','(41² − 9²)π/100','pi*sqrt(16)^2 m2']){
    await restart();
    assert.match(await enter('1/0'),/ноль/);
    assert.match(await enter(raw),/Самостоятельно/,raw);
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS Pogorelov §6 №29',width);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {for(const width of [320,1280])await run(browser,width);}
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
