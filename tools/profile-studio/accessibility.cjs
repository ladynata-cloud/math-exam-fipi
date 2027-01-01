'use strict';
// Automated, sampled WCAG checks only. Manual review and real pupils are separate.
const {chromium}=require('playwright');
const axe=require('axe-core').source;
const http=require('node:http'),assert=require('node:assert/strict');
const {handler}=require('./preview.cjs');
const {transfer}=require('../../ege-profil/masterskaya/transfer.js');
const nums=[14,17,18,19];
const pages=[...[13,15,16].map(n=>'lab/'+n),
 ...Object.keys(require('../../ege-profil/masterskaya/variations.js').variations).map(key=>'beyond/'+key),'home','lab','review','repeat',
 ...nums.flatMap(n=>['try','steps','solve','quick','pair-a','pair-b',...n>=18?['bridge']:[],'again'].map(s=>'lesson/'+n+'/'+s)),
 ...nums.flatMap(n=>[1,2,3].map(i=>'review/'+n+'/'+i)),
 ...Object.values(transfer).flat().map(c=>'repeat/'+c.code.slice(2)),
 ...nums.map(n=>'lab/'+n),...nums.map(n=>'beyond/'+n),'book'];
const server=http.createServer(handler);
async function audit(browser,base,width){
 const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
 p.setDefaultTimeout(8000);
 const problems=[];
 try{
   await p.goto(base);
   await p.evaluate(axe);
   for(const route of pages){
     await p.goto(base+'#'+route);
     await p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res))));
     if(route==='home')await p.locator('#wonder').click();
     if(route.startsWith('beyond/')||route.startsWith('repeat/')||route.startsWith('review/'))await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true));
     if(route==='repeat')await p.locator('details.grouping summary').click();
     if(route.startsWith('lab/')&&await p.locator('.compare-lab').count()){
       await p.locator('.compare-lab summary').click();
       if(await p.locator('.gx-show').count())await p.locator('.gx-show').click();
       if(route==='lab/18')await p.locator('[data-nx=solve]').click();
       await p.locator('.compare-lab textarea').first().fill('Сначала проверю пример.');
       await p.locator('.capture').click();
       if(route==='lab/14')await p.locator('[data-gx-mode="2"]').click();
       if(route==='lab/17')await p.locator('[data-gx-slider=shift]').press('End');
       if(route==='lab/18')await p.locator('[data-mode="1"]').click();
       if(route==='lab/19')await p.locator('[data-card="1"]').click();
       await p.locator('.save-panel button').click();
       await p.locator('.save-panel [role=status] a').waitFor();
     }
     if(route==='book')await p.locator('.entry').first().waitFor();
     await p.evaluate(()=>document.fonts.ready);
     const failures=await p.evaluate(async()=>{
       const {violations}=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
       return violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>[n.target.join(','),n.failureSummary])]);
     });
     if(failures.length){problems.push(route);console.error(width,route,JSON.stringify(failures));}
   }
   console.log('axe-core',require('axe-core').version,width,pages.length,'routes,',problems.length,'with violations');
   return problems.length;
 }finally{await p.close();}
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try{
    let total=0;
    for(const width of [390,1280])total+=await audit(browser,'http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/',width);
    assert.equal(total,0);
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
