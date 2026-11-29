'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

const root=path.resolve(process.argv[2] || path.join(__dirname,'../..'));
const flags=new Set(process.argv.slice(3));const before=flags.has('--before');
const file=fs.statSync(root).isFile();
const route='/equations/linear-pilot/', article='/oge/algebra/task-09-linear-equations.html';
function host(){
  const server=http.createServer((req,res)=>{
    const name=decodeURIComponent(new URL(req.url,'http://local').pathname);
    const target=path.join(root,name+(name.endsWith('/')?'index.html':''));
    if(!target.startsWith(root+path.sep)||!fs.existsSync(target)){res.writeHead(404);res.end();return;}
    const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}[path.extname(target)];
    res.writeHead(200,{'Content-Type':(type||'application/octet-stream')+'; charset=utf-8'});
    fs.createReadStream(target).pipe(res);
  });
  return new Promise(done=>server.listen(0,'127.0.0.1',()=>done({server,url:'http://127.0.0.1:'+server.address().port})));
}
async function enter(locator,touch=false){if(touch){await locator.tap();}else{await locator.focus();await locator.press('Enter');}}
async function oldExperience(page,origin){
  await page.goto(origin+route);
  await enter(page.locator('[data-basics=begin]'));
  for(const choice of [1,2]){
    await enter(page.locator('[data-basics=experiment]'));
    await enter(page.locator('[data-basics=choose][data-option="'+choice+'"]'));
    await enter(page.locator('[data-basics=next]'));
  }
  assert.equal(await page.locator('[data-basics=experiment]').innerText(),'Снять 2 только слева');
  await enter(page.locator('[data-basics=experiment]'));
  assert.equal(await page.locator('[data-basics-balance]').getAttribute('data-tilt'),'1');
  assert.equal(await page.locator('#balance-left,#balance-right').count(),0);
  await enter(page.locator('[data-basics=experiment]'));
  assert.equal(await page.locator('[data-basics-balance]').getAttribute('data-tilt'),'0');
  console.log('BASELINE: existing scale animated a predetermined removal and rewind; no independent pair of pan controls.');
}
async function scenario(browser,width,origin){
  const touch=width===390;
  const ctx=await browser.newContext({viewport:{width,height:800},hasTouch:touch,reducedMotion:'reduce',offline:file});
  const p=await ctx.newPage(),issues=[],external=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',error=>issues.push(error.message));
  await ctx.route('**/*',r=>{
    const u=r.request().url();
    if(/^https?:/.test(u)&&(!origin||!u.startsWith(origin+'/'))){external.push(u);r.abort();}else r.continue();
  });
  const L=id=>p.locator('#'+id);
  const target=file?pathToFileURL(root).href:origin+route;
  try {
    if(before){await oldExperience(p,origin);return;}
    if(!file&&touch){
      await p.goto(origin+article);
      await enter(p.getByRole('link',{name:'Попробуй снять груз с обеих чаш весов'}),true);
    } else{
      await p.goto(target);await enter(p.getByRole('link',{name:'Попробовать весы'}));
    }
    const dialog=L('balance-lab');await dialog.waitFor();
    assert.equal(await dialog.evaluate(d=>d.open),true);
    assert.equal(await L('balance-equation').innerText(),'3x + 2 = 11');
    assert(!await L('balance-groups').isVisible());assert(!await L('balance-independent').isVisible());
    const left=L('balance-left'),right=L('balance-right');
    const swap=async element=>enter(element,touch);
    async function tilt(expected){
      assert.equal(await L('balance-pans').getAttribute('data-tilt'),String(expected));
      const offsets=await L('balance-pans').locator('.basics-tray').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().bottom));
      assert.equal(Math.sign(offsets[1]-offsets[0]),expected);
    }
    await swap(right);await tilt(-1);assert.match(await L('balance-observation').innerText(),/Левая чаша ниже/);
    await swap(right);await tilt(0);
    await swap(left);await tilt(1);assert.equal(await L('balance-equation').innerText(),'3x < 11');
    await p.reload();await dialog.waitFor();await tilt(1);
    await swap(right);await tilt(0);assert.equal(await L('balance-equation').innerText(),'3x = 9');
    const group=L('balance-groups-answer');await group.fill('2');await group.press('Enter');
    assert.match(await L('balance-group-feedback').innerText(),/одна коробка/);assert(!await L('balance-transfer').isVisible());
    assert.match(await L('balance-observation').innerText(),/3x \+ 2 − 2 = 11 − 2/);
    await group.fill('3');await group.press('Enter');
    assert.equal(await L('balance-matches').locator('span').count(),3);
    await swap(L('balance-transfer'));
    assert.equal(await L('balance-task').innerText(),'2x + 5 = 19');
    const rhs=L('balance-rhs'),x=L('balance-x');assert.equal(await rhs.inputValue(),'');
    await rhs.fill('19+5');await x.fill('12');await x.press('Enter');
    assert.match(await L('balance-feedback').innerText(),/прибавил гирю справа/);
    await p.reload();await rhs.waitFor();assert.equal(await rhs.inputValue(),'19+5');
    assert.match(await L('balance-feedback').innerText(),/прибавил гирю справа/);
    await rhs.fill('14');await x.fill('14');await x.press('Enter');
    assert.match(await L('balance-feedback').innerText(),/вес всех коробок/);
    await rhs.fill('19−5');await x.fill('14/2');await x.press('Enter');assert.match(await L('balance-outcome').innerText(),/после помощи или исправления/);
    await swap(L('balance-retry'));assert.equal(await L('balance-task').innerText(),'4x + 3 = 23');
    assert.equal(await rhs.inputValue(),'');assert.equal(await x.inputValue(),'');assert.equal(await L('balance-feedback').innerText(),'');
    if(touch){
      await swap(L('balance-hint'));assert.match(await L('balance-feedback').innerText(),/одинаковое действие/);
      assert(!/\b20\b|\b5\b/.test(await L('balance-feedback').innerText()));
    }
    await rhs.fill('20');await x.fill('5,0');await x.press('Enter');
    assert.match(await L('balance-outcome').innerText(),touch?/после помощи или исправления/:/самостоятельно/);
    await p.reload();await L('balance-outcome').waitFor();
    assert.match(await L('balance-outcome').innerText(),touch?/после помощи или исправления/:/самостоятельно/);
    assert(!await L('balance-retry').isVisible());
    assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1));
    await swap(L('balance-close'));assert(!await dialog.isVisible());
    await enter(p.locator('[data-basics=begin]'));
    assert.match(await p.locator('#basics-screen h2').innerText(),/Что говорит знак/);
    console.log(width+'px '+(touch?'touch':'keyboard')+': left/right/undo/reload, tilt and grouped units, targeted sign/division feedback, correct recovery, new equation, earned status, return to existing course.');
  }finally{assert.deepEqual(issues,[]);assert.deepEqual(external,[]);await ctx.close();}
}
(async()=>{
  const service=file?{}:await host(),b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{for(const width of before?[320]:[320,390,1280])await scenario(b,width,service.url);}
  finally{await b.close();if(service.server)await new Promise(done=>service.server.close(done));}
})().catch(e=>{console.error(e);process.exitCode=1;});
