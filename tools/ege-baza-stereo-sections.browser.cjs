'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const site=process.env.EGE_STEREO_BASE||pathToFileURL(path.resolve(__dirname,'..')).href;
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} ≠ ${b}`);
async function inspect(browser,width){
 const page=await browser.newPage({viewport:{width,height:900}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  // A device can support canvas without WebGL.
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
   return /webgl/.test(kind)?null:get.call(this,kind,...args);
  };
 });
 const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const move=value=>page.locator('#solidParameter').evaluate((input,n)=>{
  input.value=n;input.dispatchEvent(new Event('input',{bubbles:true}));
 },value);
 const answer=async(n,pattern)=>{
  await page.fill('#solidAnswer',String(n));
  assert.equal(await page.innerText('#solidFeedback'),'');
  await page.press('#solidAnswer','Enter');
  const text=await page.innerText('#solidFeedback');
  assert.match(text,pattern);
  assert.equal(await page.inputValue('#solidAnswer'),String(n));
 };
 await page.goto(site+'/ege-baza/labs/index.html#cone');
 await page.waitForSelector('#solid svg:has([data-section-line])');
 assert.equal(await page.inputValue('#solidMode'),'cone');
 assert.equal(await page.isVisible('#turnLeft'),false);
 assert.doesNotMatch(await page.innerText('#solidFacts'),/0,125/);
 await noOverflow();
 for(const [n,pattern] of [[2,/радиус/i],[4,/площади|Площадь/],['0,125',/доля/],['1\/8',/доля/],[8,/Верно/]])await answer(n,pattern);
 for(const n of [10,40,50,75,100]){
  await move(n);
  const [x,y,right]=await page.locator('#solid [data-section-line]').evaluate(el=>el.getAttribute('d').match(/[\d.]+/g).map(Number));
  near((170-x)/108,n/100);near((y-49)/216,n/100);near(x+right,340);
  near(Number((await page.innerText('#solidFacts b:last-of-type >> nth=1')).replace(',','.')),(n/100)**3);
 }
 await page.goto(site+'/ege-baza/labs/index.html#water');
 await page.waitForSelector('#solid [data-water-level]');
 assert.equal(await page.inputValue('#solidMode'),'water');
 await page.goBack();
 await page.waitForSelector('#solid svg:has([data-section-line])');
 assert.equal(await page.inputValue('#solidMode'),'cone');
 await page.selectOption('#solidMode','water');
 assert.equal(new URL(page.url()).hash,'#water');
 for(const [n,pattern] of [[64,/другая деталь/],[80,/толщиной/],['1,5',/сантиметров/],[150,/100 см²/],[40,/полов|0,5/],[120,/Верно/]])await answer(n,pattern);
 for(const n of [0,43,50,90,100]){
  await move(n);
  const {level,bottom}=await page.evaluate(()=>({
   level:(265-Number(document.querySelector('[data-water-level]').getAttribute('y')))/20,
   bottom:(185-Number(document.querySelector('[data-cube]').getAttribute('y')))/20
  }));
  near(bottom,7*(1-n/100));
  near(100*level-16*Math.max(0,Math.min(4,level-bottom)),400);
 }
 await noOverflow();
 await page.goto(site+'/ege-baza/path/index.html#lesson=pyramid');
 await page.waitForSelector('[data-stereo-task="pyramid"]');
 for(const id of ['pyramid','box','practice-joined-surface','practice-box-diagonal','scale','practice-similar-volume','practice-pyramid-lateral','practice-pour','practice-displacement','roundbody','practice-cone-area','practice-faces']){
  await page.goto(site+'/ege-baza/path/index.html#lesson='+id);
  await page.waitForSelector('[data-stereo-task="'+id+'"]');
  if(['pyramid','box','practice-joined-surface','practice-box-diagonal','scale','practice-similar-volume'].includes(id)){
   const marker=page.locator('[data-stereo-aux="right-angle"] path').first();
   assert.equal(await marker.getAttribute('fill'),'none');
   assert.equal(Boolean(await marker.getAttribute('stroke-dasharray')),['pyramid','scale','practice-similar-volume'].includes(id));
  }
  await noOverflow();
 }
 assert.deepEqual(errors,[]);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true});
 try{for(const width of [320,1280])await inspect(browser,width);}
 finally{await browser.close();}
 console.log('Basic stereometry OK: 12 lesson links, section dimensions and conservation without WebGL, errors and predictions at two widths.');
})().catch(e=>{console.error(e);process.exitCode=1;});
