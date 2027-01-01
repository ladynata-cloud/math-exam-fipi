'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {units}=require('../../geometry-course/data/course.json');
const base=path.resolve(__dirname,'../../geometry-course/atlas');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.GEOMETRY_CHROMIUM});
 try{
 const p=await browser.newPage({viewport:{width:390,height:700}});
 const failures=[],checks=[];
 p.on('pageerror',e=>failures.push(e.message));
 for(const {id} of units){
  await p.goto(process.env.GEOMETRY_BASE ? process.env.GEOMETRY_BASE+id+'.html' : pathToFileURL(path.join(base,id+'.html')).href);
  for(const stage of [3,4]){
   await p.locator('[data-stage="'+stage+'"]').click({timeout:4000});
   const metrics=await p.evaluate(()=>{
    const rect=sel=>document.querySelector(sel)?.getBoundingClientRect();
    const figure=rect('#lesson figure svg'), q=rect('#lesson .task-question');
    const button=rect('#answer-form button'), form=rect('#answer-form');
    return {top:Math.min(q?.top,figure?.top),bottom:Math.ceil(Math.max(button?.bottom,form?.bottom,figure?.bottom,q?.bottom)),h:figure?.height,
       width:document.documentElement.scrollWidth, scrollY};
   });
   const row={id,stage,...metrics};checks.push(row);
   if(!(metrics.bottom<=690&&metrics.h>0&&metrics.top>=0&&metrics.width<=390&&metrics.scrollY===0))failures.push(row);
   if(process.env.GEOMETRY_SHOTS && ['cosine-rule','similarity-signs','area-triangle','angles','heron'].includes(id))
     await p.screenshot({path:path.join(process.env.GEOMETRY_SHOTS,id+'-'+stage+'.png')});
  }
 }
 console.log('Measured',checks.length,'practice screens. Lowest control',Math.max(...checks.map(x=>x.bottom)),'px');
 if(failures.length)console.log(JSON.stringify(failures));
 assert.equal(failures.length,0);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
