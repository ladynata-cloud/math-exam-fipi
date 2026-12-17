'use strict';
// Real public map and skill lesson, synthetic answers in a fresh browser only.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const {topics,solutionsFor}=require('../oge/skills/validate-method-transfer.cjs');
const origin='https://mathexam.test', root=path.resolve(__dirname,'..');
const prefix='mathexam.skillLab.transfer.v1.', map=origin+'/trainers/oge-course/';
function saved(topic,seed=0) {
  const answers=solutionsFor(topic,seed).slice(0,-1).map(row=>row.map(String));
  return {owner:'test',seed,answers,draft:[],passed:false,checked:false,tip:false,
    corrected:false,due:Date.now()-10000,began:0};
}
async function main(){
 const browser=await chromium.launch(), errors=[];
 let cases=0;
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:800}});
   page.setDefaultTimeout(6500);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
     const u=new URL(r.request().url());
     if(u.origin!==origin)return r.abort();
     const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
     if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
     return r.fulfill({path:file});
   });
   await page.goto(map);
   const button=page.locator('#course-continue');
   const old=await button.getAttribute('href');
   const set=async data=>page.evaluate(d=>{
     localStorage.clear();
     for(const [k,v] of Object.entries(d))localStorage.setItem(k,JSON.stringify(v));
     window.dispatchEvent(new Event('pageshow'));
   },data);
   for(const [i,t] of topics.entries()){
     const rec=saved(t,i%6);
     const nav='mathexam.oge.course-navigation.v1';
     await set({[prefix+t]:rec});
     assert.equal(await button.getAttribute('href'),'/oge/skills/?topic='+t+'&repeat=1');
     assert.match(await page.locator('#course-next-title').innerText(),new RegExp('№'+t.slice(1)+'$'));
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
     assert.equal(await page.evaluate(k=>localStorage.getItem(k),prefix+t),JSON.stringify(rec));
     await button.click();
     await page.locator('.transfer-title').waitFor({state:'visible'});
     assert.match(await page.locator('.transfer-title').innerText(),/После перерыва.*без подсказок/);
     assert.equal(await page.locator('[data-transfer="tip"]').count(),0);
     assert.equal(await page.evaluate(k=>localStorage.getItem(k),nav),null);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
     const started=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+t);
     assert(started.began>=rec.due);
     assert.deepEqual({...started,began:0},rec);
     await page.goto(map);
     assert.equal(await button.getAttribute('href'),old);
     cases++;
   }
   const later=saved('n7'), earlier=saved('n9');earlier.due-=2000;
   await set({[prefix+'n7']:later,[prefix+'n9']:earlier});
   assert.match(await button.getAttribute('href'),/n9&repeat=1/);
   for(const args of ['?exam=1','?mode=exam','?room=x','?board','?teacher=1','?learning','?embed=1','?groupLesson','?embedded']){
      await page.goto(map+args);assert.equal(await button.getAttribute('href'),old);
   }
   await page.goto(map);
   for(const data of [{due:Date.now()+86400000},{answers:[]},{passed:true},{seed:20},{began:1000},{tip:true}]){
     await set({[prefix+'n7']:{...later,...data}});
     assert.equal(await button.getAttribute('href'),old);
   }
   await set({[prefix+'n7']:{...later,answers:[['999'],['999'],['999']]}});
   await page.goto(origin+'/oge/skills/?topic=n7&repeat=1');
   assert.equal(await page.locator('.transfer-title').count(),0);
   await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('OGE_TRANSFER_RETURN_OK',cases);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
