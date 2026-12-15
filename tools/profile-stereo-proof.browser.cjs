'use strict';
// Exercise the rendered models and error messages separately from the bank's
// numerical and progress tests. Use an isolated origin with no network access.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='http://profile.test';
const base=origin+'/ege-profil/part-two/index.html';
require('../ege-profil/part-two/content-geometry.js');
const tasks=global.ProfilePartTwoLessons.filter(l=>l.exam===15).flatMap(l=>l.tasks);
function misconception({kind,u,v,h,a,m,n}){
 switch(kind){
  case 'line-plane':return [h/Math.hypot(u,v),'тангенс'];
  case 'projection':return [u*v/Math.hypot(u,v),'длина AK'];
  case 'dihedral':return [h/a,'отрезок OM'];
  case 'distance':return [Math.min(u,v,h),'короче'];
  case 'section':return [u*v*m/(2*n),'изменение одной длины'];
  case 'coordinate-angle':return [h*h,'скалярное произведение'];
  default:throw Error(kind);
 }
}
(async()=>{
 assert.equal(tasks.length,36);
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||process.env.LOCAL_CHROMIUM});
 try{
  for(const width of [320,1280]){
   const page=await browser.newPage({viewport:{width,height:900}});
   page.setDefaultTimeout(10000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return r.fulfill({path:file});
   });
   await page.goto(base+'#fipi/2027/14');
   const quiz=page.locator('.cube-proof'),btn=name=>quiz.getByRole('button',{name,exact:true});
   await quiz.waitFor();
   for(const [wrong,first,second] of [['AC','AD','AA₁'],['BD','BB₁','AB']]){
    const more=quiz.locator('.cube-next');
    assert(!await more.isVisible());
    await btn(wrong).click();
    assert.match(await quiz.locator('.cube-note').innerText(),/гран/);
    await btn(first).press('Enter');
    assert(!await more.isVisible());
    await btn(second).press('Space');
    assert.equal(await quiz.locator('[data-marks] path').count(),2);
    await more.click();
   }
   for(const task of tasks){
    const [bad,phrase]=misconception(task.meta);
    await page.goto(base+'#task/'+task.id+'/independent');
    await page.locator('.stereo-work .condition').filter({hasText:task.prompt}).waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),task.id);
    for(const mode of ['guided','plan','independent']){
     const link=page.locator('.modes a[href$="/'+mode+'"]');
     assert(await link.isVisible(),task.id+' '+mode);
     assert.equal(await link.evaluate(a=>a.scrollWidth<=a.clientWidth+1),true,task.id+' '+mode);
    }
    assert(await page.locator('[data-profile-skill-trigger]').isVisible());
    const drawing=page.locator('.condition svg');
    assert(!/NaN|undefined|Infinity/.test(await drawing.innerHTML()),task.id);
    if(task.meta.kind!=='dihedral')assert(await drawing.locator('[data-right-angle]').count()>=2);
    if(task.meta.kind==='projection')assert.equal(await drawing.locator('[data-right-angle=SKC]').count(),0);
    const field=page.locator('#final-0'),submit=page.locator('#final-form button[type=submit]');
    await field.fill(String(bad));
    if(task.final.length>1)await page.locator('#final-1').fill(task.final[1].answers[0]);
    await submit.click();
    await page.locator('#feedback').filter({hasText:phrase}).waitFor();
    await page.locator('#request-help').click();
    await page.locator('#field-help-0').waitFor();
    assert.equal(await field.inputValue(),String(bad));
    if(task.id.endsWith('-4')){
     await page.reload();
     assert.equal(await field.inputValue(),String(bad));
    }
    await field.fill('('+task.final[0].answers[0]+')*2/2');
    await submit.click();
    await page.locator('#completion').waitFor();
    assert.doesNotMatch(await page.locator('#completion').innerText(),/доказательство проверено|обоснование зачтено/i);
    if(task.meta.kind==='projection'){
     await page.locator('#show-solution').click();
     await page.locator('.solution-list [data-right-angle=SKC]').waitFor();
     await page.locator('.solution-list [data-right-angle=SAK]').waitFor();
    }
   }
   assert.deepEqual(errors,[]);
   console.log('OK',width,'px, two cube proofs, 36 drawings, mistakes, hints, drafts, corrections');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
