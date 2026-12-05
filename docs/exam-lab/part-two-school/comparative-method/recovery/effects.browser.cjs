'use strict';
// Compare four real first-move examples before and after the review intervention.
const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const [repo,before,after]=process.argv.slice(2);
const domainPath='/ege-profil/part-two/';
const cases=[
 {number:13,id:'chatcmpl-d403abb78914de3f6cdca8de',anchor:'p14-circle-selection-4',rightChoice:1,right:'-sqrt(3)/2',wrong:'-1/2',math:'cos(5π/6) = −√3/2; cos(2π/3) = cos(4π/3) = −1/2.'},
 {number:15,id:'chatcmpl-89c1252555fa709ab0ac0d0a',anchor:'p16-exponential-interval-6',rightChoice:1,right:'-4/3',wrong:'0',math:'At x=0, t=1, and 1−10/3+1=−4/3, which is strictly negative.'},
 {number:18,id:'chatcmpl-213fc4db8262473c4cb9785f',anchor:'param-positive-roots-5',rightChoice:0,right:'-11',wrong:'0',math:'At a=7, 6²−14·6+37=−11. The roots are 7±2√3.'},
 {number:19,id:'chatcmpl-3b361a4c1a5aaa6db533cad7',anchor:'numbers-counterexample-5',rightChoice:1,right:'195',wrong:'196',math:'13²+13+13 = 195 = 13·15.'}
];
function git(...args){return execFileSync('git',['-C',repo,...args],{maxBuffer:8*1024*1024,stdio:['ignore','pipe','ignore']});}
function checkMath(){
 assert.ok(Math.abs(Math.cos(5*Math.PI/6)+Math.sqrt(3)/2)<1e-12);
 assert.ok([2,4].every(n=>Math.abs(Math.cos(n*Math.PI/3)+.5)<1e-12));
 assert.equal(3*(1+1)-10,-4);
 assert.equal(6*6-14*6+37,-11);
 assert.ok([-1,1].every(s=>Math.abs((7+s*2*Math.sqrt(3))**2-14*(7+s*2*Math.sqrt(3))+37)<1e-10));
 assert.equal(13**2+13+13,13*15);
}
function openServer(commit){
 assert.match(commit,/^[a-f0-9]{40}$/);assert.equal(git('rev-parse',commit+'^{commit}').toString().trim(),commit);
 const cache=new Map();
 const server=http.createServer((req,res)=>{
  let file=decodeURIComponent(new URL(req.url,'http://local').pathname).slice(1);
  if(!file||file.endsWith('/'))file+='index.html';
  if(!/^[\w./%-]+$/.test(file)||file.includes('..'))return res.writeHead(400).end();
  try{
   if(!cache.has(file))cache.set(file,git('show',commit+':'+file));
   res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html;charset=utf-8','.json':'application/json','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(cache.get(file));
  }catch{res.writeHead(404).end();}
 });
 return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server)));
}
async function select(page,number){
 await page.locator('#start-number').selectOption(String(number));
 await page.locator('[data-start="guided"]').click();
 await page.locator('#method-comparison-title').waitFor();
}
async function series(browser,commit,baseline){
 const server=await openServer(commit), origin='http://127.0.0.1:'+server.address().port;
 const ctx=await browser.newContext({viewport:{width:390,height:844}});
 const rows=[];
 try{
  await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await ctx.newPage();
  for(const c of cases){
   await page.goto(origin+domainPath);
   await select(page,c.number);
   const entry=page.locator('[data-argument-open]');
   if(baseline){assert.equal(await entry.count(),0);rows.push({number:c.number,argumentCheckAvailable:false});continue;}
   await entry.click();
   const host=page.locator('#method-argument'), explained=host.locator('[data-argument-explanation]');
   const binding=await page.evaluate(n=>window.ProfilePartTwoLabs.methodComparisons[n].argumentCheck,c.number);
   assert.equal(binding.providerId,c.id);assert.equal(binding.anchor,c.anchor);assert.equal(binding.correct,c.rightChoice);
   assert.ok(!await explained.isVisible());const history=host.locator('[data-argument-history]');
   async function submit(choice,answer){
    await host.locator('input[name="argument-record"][value="'+choice+'"]').check();
    await host.locator('[data-argument-value]').fill(answer);
    await host.locator('button[type="submit"]').click();
   }
   await submit(1-c.rightChoice,c.right);await history.getByText(/Ответ требует исправления/).first().waitFor();
   assert.ok(!await explained.isVisible());
   await submit(c.rightChoice,c.wrong);await history.getByText('Исправление без подсказки.').waitFor();
   assert.ok(!await explained.isVisible());
   await submit(c.rightChoice,c.right);await explained.waitFor();
   assert.ok((await history.textContent()).includes('Обе части верны'));
   await page.reload();await select(page,c.number);await page.locator('[data-argument-open]').click();
   const saved=await page.locator('[data-argument-history]').innerText();
   assert.ok(saved.includes('Первая попытка'));assert.ok(saved.includes('Ответ требует исправления'));assert.ok(saved.includes('Обе части верны'));
   rows.push({number:c.number,anchor:c.anchor,provider_id:c.id,accepted:binding.records[c.rightChoice],rejected:binding.records[1-c.rightChoice],independent_math:c.math,one_correct_component_rejected:true,both_components_accepted:true,first_error_and_correction_survive_reload:true});
  }
  return rows;
 }finally{await ctx.close();await new Promise(resolve=>server.close(resolve));}
}
(async()=>{
 checkMath();
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
 try{
  const start=await series(browser,before,true);const end=await series(browser,after,false);
  console.log(JSON.stringify({before,after,baseline:start,observed:end,accepted_records:end.length,rejected_records:end.length,scope:'Four browser comparisons and independently calculated keys; no learner outcome measurement.'},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
