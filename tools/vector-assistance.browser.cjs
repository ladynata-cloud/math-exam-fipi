'use strict';
// Fictional learner journeys. Answers come from visible conditions, never the
// application answer key. Reading stored results checks persistence only.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.BONUS_ARTIFACTS||'artifacts/vector-assistance');
fs.mkdirSync(out,{recursive:true});
const errors=[],results=[];
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://fixture').pathname);
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 try{const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}
 catch(_){res.writeHead(404);res.end();}
});
const count=async(page,id)=>Number(await page.locator('#'+id).textContent());
async function shot(page,name){await page.screenshot({path:path.join(out,name+'.png'),fullPage:true});}
async function vectors(page,origin,width,entry,kind){
 const response=await page.goto(origin+entry);assert.equal(response.status(),200,entry);
 async function choose(){
  for(let i=0;i<80;i++){
   if((await page.locator('#subLabel').textContent()).trim()==='длина · по координатам')break;
   await page.locator('.tab[data-mode="coords"]').click();
  }
  assert.equal((await page.locator('#subLabel').textContent()).trim(),'длина · по координатам');
  const prompt=await page.locator('#prompt').innerText(),m=prompt.match(/\{\s*(-?\d+)\s*;\s*(-?\d+)\s*\}/);
  assert(m,'Readable coordinates in condition: '+prompt);
  const squared=Number(m[1])**2+Number(m[2])**2;
  return [squared,Math.sqrt(squared)];
 }
 const answers=await choose();
 for(const value of ['',answers[0]+'tail','Infinity']){
  await page.locator('#stepIn').fill(value);await page.locator('#stepCheck').click();
  assert.match(await page.locator('#stepInputFeedback').innerText(),/Введите ответ|Введите число целиком/);
  assert.equal(await page.locator('.stepDone').count(),0);assert.equal(await count(page,'stSolved'),0);
  assert.equal(await page.locator('#hintBox').isVisible(),false,'Format feedback does not reveal the mathematical hint');
 }
 await page.locator('#stepInputFeedback').scrollIntoViewIfNeeded();await shot(page,'vectors-format-'+width+'-'+kind);
 await page.locator('#stepHint').click();
 for(const answer of answers){await page.locator('#stepIn').fill(String(answer));await page.locator('#stepCheck').click();}
 assert.equal(await count(page,'stSolved'),1);assert.equal(await count(page,'stRight'),0);assert.equal(await count(page,'stStreak'),0);
 assert.match(await page.locator('#feedback').innerText(),/подсказкой/);
 assert.equal(await page.locator('.stepDone.helped').count(),1);
 await page.locator('#feedback').scrollIntoViewIfNeeded();await shot(page,'vectors-assisted-'+width+'-'+kind);
 await page.reload();assert.equal(await count(page,'stSolved'),1);assert.equal(await count(page,'stRight'),0);
 const next=await choose();
 for(const answer of next){await page.locator('#stepIn').fill(String(answer));await page.locator('#stepCheck').click();}
 assert.equal(await count(page,'stSolved'),2);assert.equal(await count(page,'stRight'),1);assert.equal(await count(page,'stStreak'),1);
 results.push({width,trainer:'vectors',kind,solved:2,independent:1,formatFeedback:true,reload:true});
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
 try{
  for(const [width,entry,kind] of [[320,'/trainers/ege-profile-vectors-trainer.html','live'],[390,'/trainers/ege-profile-vectors-trainer.html','live'],[1280,'/trainers/ege-profile-vectors-trainer.html','live'],[390,'/downloads/trainers/ege-profile-vectors-trainer/ege-profile-vectors-trainer.html','offline']]){
   const context=await browser.newContext({viewport:{width,height:900}});
   // Fonts and remote services are irrelevant to these offline learner checks.
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   await context.addInitScript(()=>{let seed=731;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};});
   try{const page=await context.newPage();page.on('pageerror',error=>errors.push({width,message:error.message}));await vectors(page,origin,width,entry,kind);}
   finally{await context.close();}
  }
  assert.deepEqual(errors,[],'No uncaught page exceptions');
  console.log('VECTOR_ASSISTANCE_BROWSER_OK '+JSON.stringify(results));
 }finally{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({results,errors},null,2)+'\n');await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
