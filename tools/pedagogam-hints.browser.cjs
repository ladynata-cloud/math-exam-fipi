'use strict';
// Serve the repository at 127.0.0.1:8765, then run this test with Node and Playwright.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const base='http://127.0.0.1:8765', route='/pedagogam/podskazki/';
const out=process.env.ARTIFACT_DIR||fs.mkdtempSync(path.join(require('node:os').tmpdir(),'teacher-hints-'));
const values=[
 [5,[47,3],[50,3],['2,705'],'47 см'],
 [6,[80,100],[80,96],[30,24],'80 ₽'],
 [7,[5,5],[9,5],[-20,37,-13],'одинаковыми'],
 [8,[-6],[6],[0,1,2,3],'отрицательный'],
 [9,[10,42],[9,39],[-4,43],'прибавлений'],
 [10,[4,10],[4,16],[1,3],'десяти'],
 [11,['7'],['7; 0'],[0,2,5,8,10],'делении']
];
const retries={
 5:[[2.71],'тысячных'],6:[[30,25.2],'20 %'],7:[[5,12,12],'скобки'],
 8:[[0,1,2],'ноль'],9:[[4,43],'знак'],10:[[2,3],'положительны'],11:[[0,2,5,8],'правый']
};
const checkWidth=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
async function checkRoots(area,selectors){
 for(const id of selectors){
  const root=area.locator('#'+id+' .me-root');
  assert.equal(await root.count(),1,id);
  const fits=await root.evaluate(el=>{
   const bar=getComputedStyle(el,'::before');
   const box=el.getBoundingClientRect();
   const sign=el.querySelector('.me-sign').getBoundingClientRect();
   const arg=el.querySelector('.me-arg').getBoundingClientRect();
   const power=el.querySelector('sup');
   return box.width>0 && sign.width>0 && parseFloat(bar.borderTopWidth)>0 &&
    sign.right>=box.left+parseFloat(bar.left)-1 && arg.left>=sign.right-1 &&
    box.right-parseFloat(bar.right)>=arg.right-1 &&
    (!power||power.getBoundingClientRect().right<=box.right+1) &&
    parseFloat(getComputedStyle(el).fontSize)>=parseFloat(getComputedStyle(el.parentElement).fontSize);
  });
  assert.ok(fits,'radical bar over the whole expression in '+id);
 }
}
async function enter(area,answers){
 const inputs=area.locator('#answer input,#answer textarea');
 if(await inputs.first().getAttribute('type')==='checkbox'){
  for(const i of answers)await inputs.nth(i).check();
 } else {
  assert.equal(await inputs.count(),answers.length);
  for(const [i,v] of answers.entries())await inputs.nth(i).fill(String(v));
 }
 await area.locator('button[type=submit]').click();
}
async function download(page,selector){
 const [file]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
 const dest=path.join(out,path.basename(file.suggestedFilename()));
 await file.saveAs(dest);
 return dest;
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce'});
  const errors=[];
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const p=await context.newPage();
  p.on('pageerror',e=>errors.push(e.message)); p.setDefaultTimeout(5000);
  await p.goto(base+'/pedagogam/');
  await p.waitForSelector('.md-feature');
  assert.equal(await p.locator('a[href="/partners/"]:visible').count(),0);
  for(const section of ['#materialy','.mx-start']) {
   const trigger = p.locator('details.hub-shelf').filter({has:p.locator(section)}).locator(':scope > summary');
   await trigger.click();
   await p.locator(section).waitFor({state:'visible'});
  }
  for(const width of [320,390,768,1024,1280]){
   await p.setViewportSize({width,height:900}); await checkWidth(p);
   for(const sel of ['#materialy .entry-grid','.mx-start .entry-grid']){
    const grid=p.locator(sel+' > article');
    assert.equal(await grid.count(),5);
    const rows=await grid.evaluateAll(els=>els.map(e=>Math.round(e.getBoundingClientRect().top)));
    assert.equal(new Set(rows).size,width>660?2:5);
   }
   if(width>900){
    const heights=await p.locator('.md-work > div').evaluateAll(els=>els.map(el=>el.offsetHeight));
    assert.equal(new Set(heights).size,1);
   }
   if(width===1280||width===390)await p.screenshot({path:path.join(out,'uchitelyam-'+width+'.png')});
  }
  await p.locator('.work-map a[href="'+route+'"]').click();
  await p.waitForURL(base+route);
  await p.waitForLoadState('load');
  assert.equal(await p.locator('#grades button').count(),7);
  const launcher=p.locator('#hint-nav .launcher');
  await launcher.waitFor({state:'visible'});
  assert.equal(await launcher.evaluate(e=>getComputedStyle(e).position),'static');
  await launcher.click();
  await p.locator('#maxexam-public-assistant .panel').waitFor({state:'visible'});
  await p.keyboard.press('Escape');
  assert.equal(await launcher.getAttribute('aria-expanded'),'false');
  for(const sel of ['#allpdf','a[href$=".zip"]']){
   const file=await download(p,sel);
   assert.deepEqual(fs.readFileSync(file),fs.readFileSync(path.join(__dirname,'../pedagogam/podskazki',path.basename(file))));
  }
  const offline=await browser.newContext({offline:true,viewport:{width:320,height:780}});
  const pupil=await offline.newPage(); pupil.setDefaultTimeout(4000);
  pupil.on('pageerror',e=>errors.push(e.message));pupil.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  for(const [grade,bad,first,second,feedback] of values){
   await p.locator('#grades button').nth(grade-5).click();
   assert.ok(p.url().endsWith('#klass-'+grade));
   for(const width of [320,390,768,1280]){
    await p.setViewportSize({width,height:890});await checkWidth(p);
    if(grade===8)await checkRoots(p,['claim','intro','newTask','hint-typeset']);
    if(grade===6&&[390,1280].includes(width))await p.screenshot({path:path.join(out,'podskazki-'+width+'.png'),fullPage:true});
   }
   if(grade===8){
    await p.click('#pro > summary');
    await checkRoots(p,['solution','again']);
    await p.click('#pro > summary');
   }
   assert.equal(await p.locator('#percentLesson').isVisible(),grade===6);
   if(grade===6)assert.equal(await p.locator('#percentLesson a').last().getAttribute('href'),'/school-discovery/percent-check.html#week');
   await p.locator('#exchange summary').click(); await p.fill('#comment','PRIVATE_TEST');
   await p.click('#try');
   const frame=p.frameLocator('#tester');
   await enter(frame,bad);
   assert.ok((await frame.locator('#reply').innerText()).includes(feedback),'feedback '+grade);
   await frame.locator('#ask').click();
   assert.equal(await frame.locator('#tip').textContent(),await p.inputValue('#question'));
   if(grade===8){
    await checkRoots(frame,['quote','prompt','tip']);
    assert.equal(await frame.locator('#tip').innerText(),await p.inputValue('#question'));
   }
   await enter(frame,first); await frame.locator('#next').click();
   assert.equal(await frame.locator('#ask').isVisible(),false);
   await enter(frame,second); await frame.locator('#next').click();
   assert.match(await frame.locator('#status').innerText(),/верно после исправления/);
   await p.click('#shut');
   const filename=await download(p,'#take');
   assert.ok(!fs.readFileSync(filename,'utf8').includes('PRIVATE_TEST'));
   await pupil.goto(pathToFileURL(filename).href);await checkWidth(pupil);
   if(grade===8)await checkRoots(pupil,['quote','prompt']);
   await enter(pupil,first);await pupil.click('#next');
   if(grade===8)await checkRoots(pupil,['prompt']);
   await enter(pupil,second);await pupil.click('#next');
   assert.equal((await pupil.innerText('#status')).match(/с первой попытки/g).length,2);
   if(grade===6)assert.match(await pupil.innerText('#talk'),/24 или 30/);
   // A missing or malformed input is not a mathematical attempt.
   await pupil.click('#restart');
   await pupil.click('button[type=submit]');
   assert.equal(await pupil.locator('#reply').getAttribute('data-state'),'format');
   assert.ok(await pupil.locator('#sketch').isHidden());
   await enter(pupil,bad);
   const message=await pupil.innerText('#reply');
   assert.ok(message.includes(feedback));
   assert.ok(await pupil.locator('#sketch').isHidden());
   await enter(pupil,bad);
   assert.notEqual(await pupil.innerText('#reply'),message);
   await pupil.click('#sketch summary');
   assert.ok((await pupil.innerText('#picture')).length>24);
   await checkWidth(pupil);
   await pupil.locator('#answer input,#answer textarea').first().fill('');
   assert.ok(await pupil.locator('#sketch').isHidden());
   assert.equal(await pupil.locator('#picture').textContent(),'');
   await enter(pupil,first);await pupil.click('#next');
   assert.ok(await pupil.locator('#checkHelp').isHidden());
   const [attempt,clue]=retries[grade];
   await enter(pupil,attempt);
   assert.ok(await pupil.locator('#correction').isHidden());
   assert.ok(!(await pupil.innerText('#reply')).includes(clue));
   await pupil.click('#checkHelp');
   assert.ok((await pupil.innerText('#correction')).includes(clue));
   await checkWidth(pupil);
   await enter(pupil,second);await pupil.click('#next');
   const report=await pupil.innerText('#status');
   assert.ok(report.includes('открыта схема')&&report.includes('открыт вопрос после ошибки'));
   assert.ok(!report.includes('без подсказки на экране'));
   await pupil.click('#explain summary');
   assert.ok((await pupil.innerText('#bridge')).endsWith('?'));
   await pupil.click('#restart');
   await pupil.click('#leave summary');await pupil.click('#confirm');
   await pupil.click('#leave summary');await pupil.click('#confirm');
   assert.equal((await pupil.innerText('#status')).match(/нет проверенного ответа/g).length,2);
   assert.ok(await pupil.locator('#explain').isHidden());
   assert.ok(await pupil.locator('#explainNote').isHidden());
   assert.ok((await pupil.innerText('#talk')).includes('проще начать'));
   assert.equal(await pupil.locator('#history').innerText().then(t=>t.includes('Первый проверенный')),false);
   await p.click('#observe');
   const sheet=p.frameLocator('#sheet-'+grade);
   assert.equal(await sheet.locator('#chosen').innerText(),grade+' КЛАСС');
   await sheet.locator('#steps input').first().check();
   await p.click('#closeSheet');
   await p.locator('#offer').uncheck();
   await p.click('#try');
   await enter(frame,first);await frame.locator('#next').click();
   await enter(frame,attempt);
   assert.ok(await frame.locator('#checkHelp').isHidden());
   await enter(frame,second);await frame.locator('#next').click();
   assert.ok((await frame.locator('#status').innerText()).includes('после исправления, без подсказки на экране'));
   await p.click('#shut');
   await p.locator('#offer').check();
   await p.click('#observe');
   assert.ok(await sheet.locator('#steps input').first().isChecked());
   await p.click('#closeSheet');
   console.log('HINTS_OK',grade);
  }
  require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'pedagogam-hints-math.cjs'),out],{stdio:'inherit'});
  await p.goto(base+route+'#klass-7');
  assert.equal(await p.locator('#grades [aria-pressed=true]').innerText(),'7 класс');
  await p.fill('#question','<b>Проверка</b> & 1 < 4');
  await p.locator('#grades button').first().click();await p.locator('#grades button').nth(2).click();
  await p.click('#try');const probe=p.frameLocator('#tester');await probe.locator('#ask').click();
  assert.equal(await probe.locator('#tip').textContent(),'<b>Проверка</b> & 1 < 4');
  assert.equal(await probe.locator('#tip b').count(),0);
  await p.click('#shut');
  const back=p.locator('#matLink:visible, #mx-school-return a[href="/pedagogam/"]:visible');
  assert.equal(await back.count(),1);
  await back.click();await p.waitForURL(base+'/pedagogam/');
  for(const width of [320,1280]){
   await p.setViewportSize({width,height:900});
   await p.goto(base+route+'index.html');
   const home=p.locator('[data-mathexam-home-link]');
   await home.scrollIntoViewIfNeeded();
   const box=await home.boundingBox();
   assert.ok(box && box.x>=0 && box.y>=0 && box.x+box.width<=width+1 && box.height>=44);
   assert.equal(await home.getAttribute('target'),'_self');
   await home.click();await p.waitForURL(base+'/');
  }
  const staticPage=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
  await staticPage.goto(base+route);
  assert.equal(await staticPage.locator('main li:visible').count(),7);
  assert.ok(await staticPage.locator('#allpdf').isVisible());
  await checkWidth(staticPage);assert.deepEqual(errors,[]);
  console.log('HINTS_PASS');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
