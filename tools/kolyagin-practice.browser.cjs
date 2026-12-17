'use strict';
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {createServer} = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

async function run() {
  const root = path.resolve(__dirname,'..');
  const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
  const server = createServer(async (req,res) => {
    const url = new URL(req.url,'http://localhost');
    const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep)) return res.writeHead(403).end();
    try {const body=await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(body);}
    catch {res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox']});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/school/index.html');
    await page.locator('a[href="#books"]').first().click();
    await page.locator('#book-search').fill('Колягин 2011');
    const card=page.locator('a[href="#book/source-35"]');
    await card.click();
    await page.locator('a[href="kolyagin-practice/index.html#lesson/35-2"]').click();
    assert.match(await page.locator('#edition').textContent(),/2011.*Глава III, § 2 · с. 97/);
    await page.getByRole('button',{name:'Попробовать на новых данных'}).click();
    await page.locator('#answer').fill('99999');
    await page.locator('#answer').press('Enter');
    await page.getByText('Проверь ещё раз.',{exact:false}).waitFor();
    await page.getByRole('button',{name:'Подсказка к этой задаче'}).click();
    await page.reload();
    assert.equal(await page.locator('#answer').inputValue(),'99999');
    for(let step=0;step<4;step++){
      const data=await page.locator('#work tbody tr td').allTextContents();
      const [,a,b]=/x³ − (\d+)x² \+ (\d+)/.exec(data[0]).map(Number), r=Number(data[1]);
      const B=r-a, C=r*B, remainder=r**3-a*r*r+b;
      const prompt=await page.locator('.prompt').innerText();
      const answer=prompt.includes('коэффициент B')?B:prompt.includes('член C')?C:remainder;
      await page.locator('#answer').fill(String(answer));
      await page.locator('#answer').press('Enter');
      await page.locator('[data-action="next"]').click();
    }
    assert.match(await page.locator('#work').innerText(),/с первой попытки: 3 из 3/);
    await page.locator('#back').click();
    assert.match(page.url(),/#book\/source-35$/);
    await page.locator('#main .skill-row').first().waitFor();
    assert.equal(await page.locator('#main .skill-row').count(),20);
    assert.deepEqual(errors,[]);
    console.log('Chromium: mobile catalogue, year filter, Horner, incorrect answer, hint, reload, 3 independent checks and return.');
  } finally {
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
