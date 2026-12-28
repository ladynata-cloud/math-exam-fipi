// No account, data service or network needed. Use the same documents with and without scripts.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..'), origin = 'https://mathexam.space';
const graph = require('../learning/school-journey.js');
const registry = require('../learning/preparation-map.js');
const plan = '/#learning-journey';

async function check(browser, width, scripts){
  const context = await browser.newContext({viewport:{width,height:800},javaScriptEnabled:scripts,
    serviceWorkers:'block',reducedMotion:'reduce'});
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
  });
  const p=await context.newPage(),errors=[];
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  const one=selector=>p.locator(selector);
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url()+' '+width);
  try {
    for(const url of ['/courses/','/trainers/']){
      await p.goto(origin+url);
      const quick=one('nav[aria-label="Как найти занятие"]');
      const paths=await quick.locator('a[href^="/"]').evaluateAll(links=>links.map(a=>[a.textContent.trim(),a.getAttribute('href')]));
      for(const [title,target] of [['По учебнику','/courses/'],['По теме','/topics/'],['Повторить основы','/foundations/'],['ОГЭ и ЕГЭ','/#ekzameny'],['Учителю','/pedagogam/']]){
        assert.deepEqual(paths.filter(it=>it[0]===title),[[title,target]]);
      }
      if(url==='/courses/')assert.equal(await one('.book-tools a[href$="#books"]').count(),1);
      if(scripts){
        const active=one('.mx-hub-nav > a[aria-current=page]');
        await active.waitFor({state:'attached'});
        assert.equal(await active.getAttribute('href'),url);
      }
      await fits();
    }
    await p.goto(origin+plan);
    if(!scripts){
      for(const url of ['/courses/','/foundations/','/oge/','/ege-baza/','/ege-profil/'])
        assert(await one('#sj-fallback a[href="'+url+'"]').isVisible(),url);
      return;
    }
    const goal=one('#sj-goal'),topic=one('#sj-topic');
    const primary=one('#sj-resources > li:first-child > a');
    await topic.waitFor();
    for(const g of graph.goals){
      await goal.selectOption(g.id);
      for(const id of new Set([g.start,...g.path])){
        await topic.selectOption(id);
        const expected=graph.lessonRoute(g.id,id,registry);
        assert.equal(await primary.getAttribute('href'),expected.href);
        assert.equal(await primary.innerText(),expected.action);
        assert.equal(await one('#sj-map [aria-current="step"]').count(),1);
        await fits();
      }
    }
    await goal.selectOption('geometry');
    await topic.selectOption('proof');
    await topic.selectOption('fractions');
    assert.match(await one('#sj-target').innerText(),/вне плана/);
    await one('#sj-target button').press('Enter');
    assert.equal(await topic.inputValue(),'proof');
    await goal.selectOption('algebra');
    await topic.selectOption('fractions');
    await one('[name="sj-q0"][value="1"]').check();
    await one('[name="sj-q1"][value="1"]').check();
    await one('#sj-probe button[type=submit]').click();
    const practice=one('#sj-result a');
    assert.match(await practice.getAttribute('href'),/fraction-product-cancel/);
    assert.equal(await one('#sj-result a[href="/route/fractions/"]').count(),0);
    await fits();
    await topic.selectOption('decimals');
    await one('[name="sj-q0"][value="?"]').check();
    await one('[name="sj-q1"][value="2"]').check();
    await one('#sj-probe button[type=submit]').click();
    assert.match(await practice.getAttribute('href'),/decimal-divisor-scale/);
    await topic.selectOption('fractions');
    await goal.selectOption('oge');
    await primary.click();
    await p.waitForURL(origin+'/oge/skills/?topic=n6*');
    assert.deepEqual(errors,[]);
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [320,1280])for(const scripts of [false,true]){
      await check(browser,width,scripts);
      console.log('PASS school entry, shared routes and goal return',width,{scripts});
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
