'use strict';
// Run from repository root with Playwright available on NODE_PATH.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const origin='https://mathexam.space',url=origin+'/trainers/geometry-area-repair.html';
async function route(r){
 const u=new URL(r.request().url());
 if(u.origin!==origin||!/^\/(trainers|assets)\//.test(u.pathname))return r.abort();
 return r.fulfill({path:path.resolve('.'+u.pathname)});
}

// Independent oracle from the visible statement, including Heron's check.
function steps(i,j,condition){
 const [a,b,c,d,e]=condition.match(/\d+/g).map(Number);
 if(i===0){
  const p=d/c,x=2*p-a-b;
  assert.equal(p*(p-a)*(p-b)*(p-x),d*d);
  assert.ok(p>Math.max(a,b,x));
  return ['0',p,p*2,x];
 }
 if(i===1)return ['1','2','0',a*b/2];
 if(i===2)return [a*c/2,b*c/2,b*d/2,a*d/2,(a+b)*(c+d)/2,'1'];
 if(i===3){
  assert.ok(c<a&&d<b&&2*e<=a*b);
  return [String(1-j%2),'1','0',c*d*e/(a*b)];
 }
 const h=d===30?c/2:c;
 return [d===30?'1':'0',h,(a+b)/2,(a+b)*h/2];
}
const last=values=>values.filter(x=>typeof x==='number').at(-1);
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:820}});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',route);
 await page.goto(url);
 const loc=s=>page.locator(s);
 const press=selector=>loc(selector).press('Enter');
 const enter=async(selector,n)=>{await loc(selector).fill(String(n).replace('.',','));await press(selector)};
 const view=async()=>{
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('main svg')].every(svg=>{
   const box=svg.viewBox.baseVal;
   return svg.getAttribute('aria-label')?.length>35&&[...svg.querySelectorAll('text')].every(node=>{
    const rect=node.getBBox();
    return rect.x>=box.x&&rect.y>=box.y&&rect.x+rect.width<=box.x+box.width&&rect.y+rect.height<=box.y+box.height;
   });
  })),true);
 };
 let count=0;
 for(let i=0;i<5;i++){
  await press('[data-nav="'+i+'"]');
  const results=new Set();
  for(let j=0;j<4;j++){
   const keys=steps(i,j,await loc('main > .condition').innerText());
   if(i===3){
    const labels=await loc('.drawings svg').evaluateAll(nodes=>nodes.map(x=>x.getAttribute('aria-label')));
    assert.equal(labels.length,2);
    assert.match(labels[keys[0]],/E на AC/);
    assert.match(labels[1-keys[0]],/E на BC/);
   }
   if(i===1)assert.equal(await loc('main .angle-mark').count(),4);
   for(const [s,key] of keys.entries()){
    count++;
    assert.equal(await loc('#worked').count(),0);
    assert.equal(await loc('#new-data').count(),0);
    if(typeof key==='string'){
     await press('[data-choice="'+((Number(key)+1)%await loc('[data-choice]').count())+'"]');
     await press('#check');
    }else await enter('#entry',999);
    assert.equal(await loc('#feedback.bad').count(),1,[i,j,s].join('-'));
    assert.doesNotMatch(await loc('#feedback').innerText(),/Попробуй ещё раз|Верно!/);
    assert.equal(await page.evaluate(()=>document.activeElement.tagName==='BODY'),false);
    await press('#method');
    await press('#worked');
    assert.equal(await loc('#worked').getAttribute('aria-expanded'),'true');
    await view();
    if(!s){
     await press('#alternate');
     assert.equal(await loc('#try-explain').count(),0);
     const n=last(steps(i,j,await loc('#new-data .condition').innerText()));
     assert.notEqual(n,last(keys));
     assert.ok(!results.has(n));results.add(n);
     await enter('#try-value','1..5');
     assert.match(await loc('#try-status').innerText(),/одно число/);
     await enter('#try-value',999);
     await press('#try-explain');
     assert.equal(await loc('#new-data li').count(),keys.length);
     await view();
     await page.reload();
     assert.equal(await loc('#try-value').inputValue(),'999');
     assert.equal(await loc('#try-explain').getAttribute('aria-expanded'),'true');
     assert.equal(await loc('#worked').getAttribute('aria-expanded'),'true');
     await enter('#try-value',n);
     assert.match(await loc('#try-status').innerText(),/с помощью/);
     await press('#alternate');
     assert.equal(await loc('#progressText').innerText(),'Решено: '+(4*i+j)+' из 20');
    }
    if(typeof key==='string'){await press('[data-choice="'+key+'"]');await press('#check')}
    else await enter('#entry',key);
    assert.match(await loc('#feedback').innerText(),/Верно!/);
    await view();
    await press('#next');
   }
  }
 }
 assert.equal(count,88);
 assert.equal(await loc('#progressText').innerText(),'Решено: 20 из 20');
 assert.equal(await loc('#stats').innerText(),'Самостоятельно: 0');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('AREA_BANK_OK',width,count,'steps + 20 new conditions');
}
async function independent(browser){
 const context=await browser.newContext({viewport:{width:320,height:760}});
 const page=await context.newPage();
 await page.route('**/*',route);
 await page.goto(url);
 const stale=await context.newPage();
 await stale.route('**/*',route);
 await stale.goto(url);
 const press=selector=>page.press(selector,'Enter');
 await press('[data-choice="0"]');await press('#check');await press('#next');
 for(const n of [21,42,15]){
  await page.fill('#entry',String(n));await press('#entry');
  if(n!==15)await press('#next');
 }
 await press('#alternate');await page.fill('#try-value','26');await press('#try-value');
 assert.match(await page.innerText('#try-status'),/без подсказки/);
 await press('#alternate');await press('#alternate');
 assert.match(await page.innerText('#try-status'),/Знакомое/);
 await press('#next');
 await stale.press('#hintBtn','Enter');
 assert.equal(await stale.innerText('#progressText'),'Решено: 1 из 20');
 assert.match(await stale.innerText('#notice'),/другой вкладке/);
 await stale.close();
 await page.reload();
 assert.equal(await page.innerText('#stats'),'Самостоятельно: 1');
 await press('#hintBtn');
 await page.reload();
 assert.equal(await page.locator('main > .hint').count(),1);
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
 await press('#alternate');await page.fill('#try-value','36');await press('#try-value');
 assert.match(await page.innerText('#try-status'),/без подсказки/);
 assert.match(await page.innerText('#notice'),/перезагрузки/);
 await context.close();
}
(async()=>{
 const browser=await chromium.launch();
 try{
  await independent(browser);
  await Promise.all([320,1280].map(w=>run(browser,w)));
  console.log('AREA_METHOD_OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
