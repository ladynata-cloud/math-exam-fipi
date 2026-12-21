'use strict';
// Run from the project root. Test the generated material against the authored
// answers, not against values extracted from the correction code.
const fs = require('node:fs');
const path = require('node:path');
const {createServer} = require('node:http');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.gif':'image/gif'};
const server = createServer((req,res) => {
  const name = new URL(req.url,'http://localhost').pathname;
  const file = path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
async function verify(browser, origin, book, width) {
  const mer = book === 'merzlyak';
  const base = '/geometry-'+book+'/';
  const url = origin+base+'study/';
  const expected = Object.assign({},...[7,8,9].map(g=>require('./'+book+g+'.json')));
  const sources = require('../../geometry-'+book+'/data/course.json').sources;
  const total = mer ? 84 : 88;
  const context = await browser.newContext({viewport:{width,height:860}});
  const p = await context.newPage();
  p.setDefaultTimeout(16000);
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  const fits = async () => assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
  await p.goto(origin+'/courses/');
  await p.locator('a[href="'+base+'study/"]').press('Enter');
  await p.waitForURL(url);
  await fits();
  assert.equal(await p.locator('.term').count(),6);
  assert.equal(await p.locator('.topic').count(),total);
  const home = await p.locator('[data-mathexam-home-link]').boundingBox();
  assert(home && home.x>=0 && home.height>=44 && home.x+home.width<=width+1);
  await p.locator('figcaption a').press('Enter');
  await p.locator('.topic[open] .cover-task summary').press('Enter');
  assert.match(await p.innerText('.cover-task details'),mer?/DE = 18 \/ 2 = 9/:/PD = 4/);
  const id = mer ? 'merzlyak-base-8-7' : 'pogorelov-base-9-108';
  await p.locator('.topic[open] .open-lesson').click();
  await p.waitForURL(origin+base+'atlas/'+id+'.html?study=1');
  await p.waitForSelector('.stage-nav button');
  await p.getByText('К проверке по теме',{exact:true}).click();
  await p.locator('#'+id+'[open] .open-lesson').waitFor();
  await fits();
  await p.locator('.topic[open] .move a').last().click();
  await p.waitForFunction(k=>location.hash!=='#'+k && document.querySelector(location.hash)?.open,id);
  await p.goto(url);
  await p.locator('.tabs button[value="9"]').click();
  await p.selectOption('#term','2');
  assert.equal(await p.locator('.term:not([hidden])').count(),1);
  assert.equal(await p.locator('.term:not([hidden])').getAttribute('data-grade'),'9');
  await p.fill('#lookup','п. 999');
  assert.equal(await p.locator('.topic:not([hidden])').count(),0);
  await p.locator('#reset').click();
  assert.equal(await p.locator('.topic:not([hidden])').count(),total);
  if (mer) {
    await p.locator('.tabs button[value="8"]').click();
    await p.selectOption('#line','advanced');
    await p.fill('#lookup','п. 15');
    await p.press('#lookup','Enter');
    await p.locator('#merzlyak-base-8-13[open]').waitFor();
    await p.fill('#lookup','с. 82');
    assert.equal(await p.locator('.topic:not([hidden])').getAttribute('id'),'merzlyak-advanced-8-11');
    await p.fill('#lookup','№ 18');
    assert.match(await p.innerText('#matches'),/вместо номера/);
  } else {
    assert.equal(await p.locator('.numbers a').count(),134);
    await p.fill('#lookup','§ 1 № 7 (2)');
    const match = p.locator('.numbers a:not([hidden])');
    assert.equal(await match.count(),1);
    await match.click();
    await p.waitForURL(origin+base+'textbook/index.html#task/p1-n7-2');
    await p.waitForSelector('.task-heading');
  }
  await p.goto(url+'?grade=7');
  assert.equal(await p.locator('.term:not([hidden])').count(),2);
  await p.goto(url);
  // Exercise all print references, including merged topics and both source lines.
  const missing = await p.evaluate(sources=>{
    const query = document.getElementById('lookup');
    const bad = [];
    for (const ref of sources) {
      query.value = 'п. '+(ref.paragraph || ref.point);
      query.dispatchEvent(new Event('input'));
      if (document.getElementById(ref.unit).hidden) bad.push(ref.unit);
    }
    query.value='';query.dispatchEvent(new Event('input'));
    return bad;
  }, sources);
  assert.deepEqual(missing,[]);
  const tally = await p.evaluate(expected=>{
    const tally = {answered:0,failed:[]};
    for (const node of document.querySelectorAll('.topic')) {
      node.open = true;
      const data = expected[node.id];
      const fail = text=>tally.failed.push(node.id+' '+text);
      if (node.querySelector('.example p').textContent!==data[0]) fail('example');
      for(const problem of node.querySelectorAll('.problem')) {
        const n = Number(problem.dataset.check);
        const [question,answer,hint,reason] = data[n];
        const form=problem.querySelector('form');
        const feedback=form.querySelector('.feedback');
        const panel=problem.querySelector('.hint');
        function submit(text) {
          if (Array.isArray(answer)) {
            const r = Array.from(form.querySelectorAll('.option')).find(el=>el.textContent.trim()===text);
            r.querySelector('input').click();
          } else {
            const input=form.querySelector('input');
            input.value=text;
            input.dispatchEvent(new Event('input',{bubbles:true}));
          }
          form.requestSubmit();
        }
        if (!problem.querySelector('h4').textContent.endsWith(question)) fail('question');
        submit(Array.isArray(answer)?answer[1]:'987654321');
        if (!feedback.textContent.startsWith('Пока')) fail('accepted wrong answer');
        if (Array.isArray(answer)) {
          submit(answer[2]);
          if (!feedback.textContent.startsWith('Пока')) fail('accepted distractor');
        } else {
          submit('1/0');
          if (!feedback.textContent.includes('ненулевым')) fail('zero denominator');
        }
        panel.querySelector('summary').click();
        if (!panel.open || panel.querySelector('p').textContent!==hint) fail('hint');
        submit(Array.isArray(answer)?answer[0]:answer.replace(',','.').replace('-','−'));
        if (!feedback.classList.contains('right')) fail('answer '+n);
        problem.querySelector('.reason summary').click();
        if (problem.querySelector('.reason p').textContent!==reason) fail('reason');
        tally.answered++;
      }
    }
    if(document.documentElement.scrollWidth>innerWidth+1)tally.failed.push('layout');
    return tally;
  },expected);
  assert.deepEqual(tally,{answered:2*total,failed:[]});
  await p.waitForFunction(()=>document.querySelectorAll('.hint[open]').length>0);
  await p.reload();
  assert.equal(await p.locator('progress').evaluate(el=>el.value),2*total);
  assert.equal(await p.locator('.reason[open]').count(),2*total);
  assert.equal(await p.locator('.feedback.right').count(),2*total);
  await p.goto(url);
  await p.locator('#continue').click();
  await p.locator('.topic[open] .score.done').first().waitFor();
  await fits();
  assert.deepEqual(errors,[]);
  await context.close();

  const noJS = await browser.newPage({javaScriptEnabled:false,viewport:{width,height:840}});
  await noJS.goto(url);
  await noJS.locator('.topic > summary').first().press('Enter');
  await noJS.locator('.topic[open] .reason summary').first().press('Enter');
  await noJS.locator('.topic[open] .reason p').first().waitFor();
  assert.equal(await noJS.locator('.open-lesson').count(),total);
  await noJS.close();
  console.log(book,width,'OK',total,'topics,',tally.answered,'answers, source search, saved work and no JS');
}
async function storage(browser,origin){
  const ctx = await browser.newContext();
  const url = origin+'/geometry-merzlyak/study/#merzlyak-base-7-1';
  const a = await ctx.newPage(), b = await ctx.newPage();
  const field = '.topic[open] input[type="text"]';
  await a.goto(url);
  await b.goto(url);
  await a.locator(field).first().fill('2/7');
  await b.locator(field).first().fill('1/3');
  assert.match(await b.innerText('#warning'),/другой вкладке/);
  await a.reload();
  assert.equal(await a.locator(field).first().inputValue(),'2/7');
  await ctx.close();
  const blocked=await browser.newPage();
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable');}}));
  await blocked.goto(url);
  await blocked.locator(field).first().fill('1/0');
  await blocked.locator(field).first().press('Enter');
  assert.match(await blocked.innerText('#warning'),/продолжать/);
  assert.match(await blocked.locator('.topic[open] .feedback:not(:empty)').first().innerText(),/ненулевым/);
  await blocked.close();
  console.log('Two tabs, unsent draft, blocked storage OK');
}
(async()=>{
  let browser;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({executablePath:process.env.GEOMETRY_CHROMIUM});
    for(const width of [320,1280])for(const book of ['merzlyak','pogorelov'])await verify(browser,origin,book,width);
    await storage(browser,origin);
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
