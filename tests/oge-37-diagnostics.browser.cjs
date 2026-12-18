'use strict';
// node tests/oge-37-diagnostics.browser.cjs
// Optional CHROMIUM_PATH points to an installed Chromium executable.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const route = '/oge/novye-zadaniya/';
const allowed = new Set([
  route, route+'index.html', '/assets/assistant/navigator-data.js',
  '/assets/assistant/navigator-widget.js','/assets/assistant/widget.css'
]);
const server = http.createServer((req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(!allowed.has(pathname)){res.writeHead(404);res.end();return;}
  const file = path.join(root,pathname===route?route+'index.html':pathname);
  const ext=path.extname(file);
  res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8'})[ext]);
  fs.createReadStream(file).on('error',()=>{res.statusCode=404;res.end();}).pipe(res);
});

// Start each type from its own map row, make a mistake, then solve a different
// example. Follow both pieces of evidence back to the exact saved attempts.
async function walkTypes(){
  const el=id=>document.getElementById(id);
  const check=(value,why)=>{if(!value)throw Error(current.key+' '+why);};
  const click=id=>el(id).click();
  const rows=()=>[...el('mapRows').querySelectorAll('section')];
  const select=index=>{
    el('filterMap').selectedIndex=index;
    el('filterMap').dispatchEvent(new Event('change'));
  };
  const row=g=>{
    const section=rows().find(s=>s.querySelector('h3').textContent.startsWith(g.id+' · '));
    check(section,'missing type '+g.id);
    return section;
  };
  const navigate=async button=>{
    check(button,'missing button');
    button.click();
    if(location.hash.slice(1)!==current.key){
      await new Promise(resolve=>window.addEventListener('hashchange',resolve,{once:true}));
    }
    check(!el('studyMap').open&&document.activeElement===el('source'),'incorrect focus');
  };
  const pick=bad=>{
    el('answer').querySelector('[data-v="'+(bad?(step.a+1)%3:step.a)+'"]').click();
    click('check');
  };
  const solve=()=>{
    if(step.line){
      step.a.forEach((v,i)=>{if(v)el('answer').querySelector('[data-v="'+i+'"]').click();});
    }else{
      const values=[].concat(step.a);
      el('answer').querySelectorAll('input').forEach((input,i)=>{
        input.value=String(values[i]);input.dispatchEvent(new Event('input',{bubbles:true}));
      });
    }
    click('check');
  };
  for(const g of groups){
    click('openMap');
    check(rows().length===37,'missing rows');
    await navigate(row(g).querySelector('button'));
    check(current.g===g&&state.phase===0,'wrong initial step');
    const first=current.key;
    pick(true);
    check(state.diagnosis==='cue'&&!state.ok,'cue error');
    click('reviewMap');
    select(1);
    check(row(g).querySelector('.miss').textContent.includes('условие'),'missing cue');
    await navigate(row(g).querySelector('.main'));
    check(current.g===g&&current.key!==first&&state.trial&&!state.repeat,'wrong new problem');
    pick(true);pick(false);solve();
    const wrong=current.key;
    check(state.diagnosis==='plan'&&!progress.has(wrong),'right number hid bad plan');
    click('openMap');
    check(row(g).querySelectorAll('.miss').length===2,'lost one error');
    await navigate(row(g).querySelector('.main'));
    check(current.g===g&&state.trial&&!state.repeat,'missing second trial');
    const clean=current.key;
    pick(false);pick(false);solve();
    check(state.diagnosis==='passed'&&progress.get(clean)===2,'valid trial missing');
    click('openMap');
    select(1);
    const miss=[...row(g).querySelectorAll('.miss')].find(b=>b.textContent.includes('выбор способа'));
    await navigate(miss);
    check(current.key===wrong&&state.phase===1&&el('result').textContent.includes('Твой выбор'),'lost explanation');
    click('openMap');
    select(2);
    await navigate(row(g).querySelector('.pass'));
    check(current.key===clean&&state.ok,'lost clean trial');
    check(!el('methodStatus').textContent.includes('Повторить'),'permanent failure label');
  }
  click('openMap');
  select(1);check(rows().length===37,'gap count');
  select(2);check(rows().length===37,'pass count');
  return progress.size;
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    for(const width of [320,390,1280]){
      const ctx=await browser.newContext({viewport:{width,height:810},isMobile:width<500,hasTouch:width<500});
      try{
        const page=await ctx.newPage(),errors=[];
        page.setDefaultTimeout(6000);
        page.on('pageerror',error=>errors.push(error.message));
        await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
        const open=()=>width<500?page.locator('#openMap').tap():page.locator('#openMap').press('Enter');
        const store=()=>page.evaluate(()=>Object.entries(localStorage).sort());
        const count=()=>page.locator('#mapRows section').count();
        const filter=i=>page.locator('#filterMap').selectOption(String(i));
        const fits=async()=>assert(await page.evaluate(()=>['studyMap','mapRows'].every(id=>{
          const e=document.getElementById(id);
          return e.clientWidth>=250&&e.scrollWidth<=e.clientWidth+1&&e.clientHeight>100;
        })&&[...document.querySelectorAll('#studyMap button')].every(b=>b.offsetHeight>=44)));
        await page.goto(origin+route+'#6/1');
        const original=await store();
        await open();
        assert.equal(await count(),37);
        await fits();
        await filter(1);assert.equal(await count(),0);
        await filter(2);assert.equal(await count(),0);
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'openMap');
        assert.deepEqual(await store(),original);
        await page.locator('#alone').click();
        await page.locator('#answer input').fill('17,5');
        await page.locator('#check').click();
        assert.equal(await page.evaluate(()=>progress.get('6/1')),2);
        await open();
        await filter(2);assert.equal(await count(),0);
        await filter(0);
        await page.locator('#mapRows section').first().locator('.main').click();
        await page.waitForFunction(()=>state.trial);
        const trial=await page.evaluate(()=>current.key);
        await page.locator('#answer button').first().click();
        await page.locator('#check').click();
        await page.goto(origin+route+'#8/1');
        await page.waitForFunction(()=>current.key==='8/1');
        await open();
        await page.locator('#mapRows section').first().getByText('Продолжить проверку').click();
        await page.waitForFunction(key=>current.key===key&&state.phase===0,trial);
        await page.reload();
        assert.equal(await page.evaluate(()=>state.phase),0);
        await page.evaluate(()=>localStorage.clear());
        await page.goto(origin+route+'?new=1#6/1');
        assert.equal(await page.evaluate(walkTypes),37);
        await fits();
        await page.reload();
        const final=await store();
        await open();await filter(2);
        assert.equal(await count(),37);
        assert.equal(await page.locator('#mapRows .pass').count(),37);
        assert.equal(await page.locator('#mapRows .miss').count(),74);
        await page.locator('#closeMap').click();
        assert.deepEqual(await store(),final);
        assert.deepEqual(errors,[]);
        console.log('OGE_37_DIAGNOSTICS_OK',width,'37 types, 74 errors, 37 clean transfers');
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
