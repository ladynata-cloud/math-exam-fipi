'use strict';
// Run with Playwright and, optionally, BROWSER_EXECUTABLE_PATH.
// Only local files are served; no room or registration service is contacted.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const http = require('node:http');
let origin,board;
const lesson = '/trainers/lesson-practice/fractions-orchard.html';
const link = key => board + '?trainer=' + encodeURIComponent(lesson + '?set=' + key);
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.woff':'font/woff', '.svg':'image/svg+xml', '.pdf':'application/pdf'
};
// Answers computed independently of the lesson generator, in displayed field order.
const answers = {
  a:[4,[6,18],[140],[1,10,1,2,90],25,[36,540,4140],0,[810,7010],[8,1,2],[8,4,7],[21,6,5,8],['',1,2]],
  b:[2,[1,4],[80],[1,10,1,2,120],14,[32,480,3680],3,[1040,9040],[12,1,3],[7,2,9],[23,3,5,9],['',1,3]]
};

async function run(){
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||undefined,headless:true});
 const server=http.createServer((req,res)=>{
   const file=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);
   if(!['GET','HEAD'].includes(req.method)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
     res.writeHead(404);res.end();return;
   }
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
   res.end(req.method==='HEAD'?'':fs.readFileSync(file));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 origin='http://127.0.0.1:'+server.address().port;
 board=origin+'/trainers/trainer-board.html';
 const errors=[];
 try{
  const page=await browser.newPage({acceptDownloads:true,viewport:{width:1366,height:900}});
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const panel=page.frameLocator('#trainerFrame');
  const action=name=>panel.locator('[data-do="'+name+'"]').first().click();
  const fill=async values=>{
    const fields=panel.locator('input[data-field]');
    assert.equal(await fields.count(),values.length);
    for(const [j,value] of values.entries())await fields.nth(j).fill(String(value));
  };
  for(const key of ['a','b']){
    const label='Вариант '+(key==='a'?'А':'Б');
    await page.goto(link(key));
    await panel.locator('.person.selected').waitFor();
    assert.equal(await panel.locator('.person.selected').innerText(),label);
    assert.equal(await panel.locator('[data-mathexam-home-link]').isVisible(),false);
    assert.equal(await page.locator('#trainerFrame').getAttribute('src'),lesson+'?set='+key);
    const [download]=await Promise.all([page.waitForEvent('download'),action('sheet')]);
    assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(path.join(root,'trainers/lesson-practice/orchard/practice-'+key+'.pdf')));
    await action('start');
    for(const [i,response] of answers[key].entries()){
      if(i===0){
        await action('more');await action('check');
        assert.match(await panel.locator('#response').innerText(),/больше места/);
        await action('erase');
      }
      if(i===1){
        await fill([1,0]);await action('check');
        assert.match(await panel.locator('#response').innerText(),/нулём/);
      }
      if(i===7&&key==='a'){
        await fill([630,7010]);await action('check');
        assert.match(await panel.locator('#response').innerText(),/один стул/);
      }
      if(i===5||i===8||i===10){
        await fill(response.map(()=>1));await action('check');
        assert.ok(await panel.locator('.warn').isVisible());
      }
      await action('hint');
      const first=await panel.locator('.hintbox').innerText();
      assert.match(first,/Шаг 1/);
      await action('hint');
      const hints=await panel.locator('.hintbox').innerText();
      assert.match(hints,/Шаг 2/);
      assert.doesNotMatch(hints,/undefined|NaN/);
      if(i===7)assert.match(first, /цену стула/);
      if(i===0||i===4){
        for(let k=0;k<response;k++)await panel.locator('.tile').nth(k).click();
      }else if(i===6){
        await panel.locator('.choice').nth(response).click();
      }else await fill(response);
      await action('check');
      assert.ok(await panel.locator('.feedback.correct').count(),'incorrect check '+key+' '+i);
      assert.ok(await panel.locator('body').evaluate(el=>el.scrollWidth<=el.ownerDocument.documentElement.clientWidth+1),'width '+key+' '+i);
      await action('next');
    }
    assert.match(await panel.locator('.summary').innerText(),/12 из 12/);
    await action('review');
    assert.match(await panel.locator('.problem').innerText(),key==='a'?/10 равных/:/12 равных/);
    await page.setViewportSize({width:390,height:844});
  }
  await page.setViewportSize({width:1366,height:900});
  await page.locator('#chooseTrainer').click();
  await page.locator('#pickerSearch').fill('Фруктовый сад');
  const matches=page.locator('.picker-item').filter({hasText:'Дроби и проценты · Фруктовый сад'});
  assert.equal(await matches.count(),2);
  await matches.first().click();
  await panel.getByRole('button',{name:'Вариант А',pressed:true}).waitFor();
  await page.goto(origin+lesson+'?set=b');
  assert.ok(await page.locator('[data-mathexam-home-link]').isVisible());
  assert.equal(await page.locator('#openBoard').evaluate(a=>a.href),link('b'));
  assert.deepEqual(errors,[]);
  console.log('ORCHARD_BOARD_OK: picker, both deep links, 24 exercises, both hints, PDFs, retry, desktop and mobile.');
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
