// Serve the repository on localhost:8765 first, or specify AUTHOR_ORIGIN.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const JSZip = require('../pedagogam/raboty/vendor/jszip-3.10.1.min.js');
const origin = process.env.AUTHOR_ORIGIN || 'http://127.0.0.1:8765';
const base = origin + '/pedagogam/konstruktor/';
const out = process.env.ARTIFACT_DIR;
const nav = require('../assets/assistant/navigator-data.js');

(async () => {
  for (const [query,hash] of [['конструктор тренажёров',''],['создать сайт класса','#site'],['как опубликовать тренажёр','#site']]) {
    assert.equal(nav.respond({text:query,pathname:'/'}).links[0].url, '/pedagogam/konstruktor/'+hash);
  }
  const executablePath = process.env.CHROMIUM_PATH ||
    (fs.existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium');
  const browser = await chromium.launch({executablePath});
  try {
    const context = await browser.newContext({acceptDownloads:true});
    const errors = [];
    context.on('weberror', e => errors.push(e.error().message));
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(8500);
    const download = async selector => {
      const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
      return fs.readFileSync(await file.path());
    };
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const capture = async name => {
      if (!out) return;
      fs.mkdirSync(out,{recursive:true});
      await page.screenshot({path:path.join(out,name+'.png')});
    };
    await page.goto(origin+'/pedagogam/');
    await page.locator('details:not([open]):has(.make-main) > summary').click();
    await page.click('.make-main');
    await page.waitForURL(base);
    const frame = page.frameLocator('#preview');
    await frame.locator('#answer').waitFor();
    for (const width of [320,390,768,1024,1280]) {
      await page.setViewportSize({width,height:900});
      await fits();
      await capture('editor-'+width);
    }
    await frame.locator('#answer').fill('2');
    await frame.locator('#answer').press('Enter');
    assert.match(await frame.locator('#message').innerText(),/знаменателе/);
    await frame.locator('#answer').fill('0,5');
    await frame.locator('#answer').press('Enter');
    await frame.locator('#model div').first().waitFor();
    await capture('fraction');
    const html = await download('#download');
    await page.click('#addToSite');
    await page.selectOption('#template','sale');
    await page.click('#load');
    await page.click('#addToSite');
    const archive = await download('#class-save');
    const zip = await JSZip.loadAsync(archive);
    assert.deepEqual(Object.keys(zip.files),['index.html','trenazher.html','trenazher-2.html']);
    assert.deepEqual(await zip.file('trenazher.html').async('nodebuffer'),html);
    const offline = await browser.newPage({offline:true});
    await offline.setContent(await zip.file('trenazher-2.html').async('string'));
    assert.match(await offline.title(),/Цена/);
    if (out) {
      fs.writeFileSync(path.join(out,'uroki.zip'),archive);
      fs.writeFileSync(path.join(out,'trenazher.html'),html);
    }
    await page.setInputFiles('#file',{name:'primer.html',mimeType:'text/html',buffer:html});
    await page.waitForFunction(()=>document.querySelector('#answer').value==='1/2');
    await page.fill('#question','2 + 2 = ?');
    let blockedDownloads = 0;
    page.on('download',()=>blockedDownloads++);
    await page.click('#download');
    await page.locator('#notice').waitFor();
    assert.equal(await page.textContent('#reviewAnswer'),'1/2');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'verified');
    await page.reload();
    await page.click('#download');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'verified');
    assert.equal(blockedDownloads,0);
    await page.fill('#question','В полоске из 8 клеток закрасили 6. Какая часть закрашена?');
    await page.fill('#answer','3/4');
    await page.locator('#notice').waitFor();
    await page.click('#clear');
    assert.equal(await page.inputValue('#explanation'),'');
    await page.reload();
    assert.equal(await page.inputValue('#answer'),'3/4');
    await page.fill('#hint','Как сократить дробь 6/8?');
    await page.click('#verified');
    await page.reload();
    assert.ok(await page.locator('#notice').isHidden());
    const reviewed = await download('#download');
    assert.ok(reviewed.toString().includes('3/4'));
    await page.click('#remove');
    await page.fill('#title','После правки');
    await page.click('#undo');
    assert.equal(await page.inputValue('#title'),'После правки');
    await page.selectOption('#template','blank');
    await page.click('#load');
    await page.fill('#title','Мои задания');
    await page.click('#ai summary');
    const example = {question:'Верно ли? </script><img src=x> Сколько будет 4 : 8?',answer:'1/2',hint:'Сократите дробь.'};
    await page.fill('#data',JSON.stringify([{...example,wrong:'0.5',feedback:'Ошибка'}]));
    await page.click('#import');
    assert.match(await page.innerText('#dataError'),/тоже верный/);
    await page.fill('#data','```json\n'+JSON.stringify([example])+'\n```');
    await page.click('#import');
    assert.equal(await page.locator('#numbers button').count(),1);
    assert.equal(await page.inputValue('#question'),example.question);
    await page.click('#mode');
    await frame.getByText(example.question,{exact:true}).waitFor();
    assert.equal(await frame.locator('img').count(),0);
    await frame.locator('#answer').fill('3/0');
    await frame.locator('#answer').press('Enter');
    await frame.locator('#answer').fill('0.5');
    await frame.locator('#answer').press('Enter');
    await frame.locator('#next').click();
    assert.match(await frame.locator('#explanation').innerText(),/С первой попытки без подсказки: 0/);
    await page.goto(origin+'/pedagogam/#materialy-webcoding');
    const transfer = page.getByRole('button',{name:'Изменить обе задачи в конструкторе'});
    await transfer.waitFor();
    await page.selectOption('[data-md=choose]','treugolniki');
    assert.ok(await transfer.isHidden());
    await page.selectOption('[data-md=choose]','procenty');
    await page.fill('#md-hint','Сколько процентов осталось?');
    await transfer.click();
    await page.click('#acceptTransfer');
    assert.equal(await page.inputValue('#hint'),'Сколько процентов осталось?');
    assert.equal(await page.locator('#numbers button').count(),2);
    await page.click('#undo');
    assert.equal(await page.inputValue('#title'),'Мои задания');
    assert.deepEqual(errors,[]);
    console.log('TEACHER_HTML_WORKSHOP_OK',origin);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
