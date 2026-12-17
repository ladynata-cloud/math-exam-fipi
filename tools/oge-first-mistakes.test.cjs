'use strict';
// DOM checks of authored error prompts and their selection, not visual layout.
const assert=require('node:assert/strict');
const {createHarness}=require('../oge/skills/dom-harness');
const {topics}=require('../oge/skills/course-data.json');
const check='button[data-action="check"]';
let count=0,questions=0;
for(const top of topics){
 const h=createHarness({url:'https://mathexam.space/oge/skills/?topic='+top.id});
 try{
  for(const id of top.overviewTaskIds){
   const t=h.api.task();
   assert.equal(t.id,id);
   const button=i=>'button[data-action="option"][data-index="'+i+'"]';
   const verify=message=>{
     h.click(check);
     assert.equal(h.api.state.feedback.kind,'bad',id);
     assert.equal(h.query('.task .feedback.bad').textContent,message,id);
     assert.equal(h.api.taskState(t).helpUsed,true,id);
     assert.equal(h.api.progress[id].independent,0,id);
     assert.equal(h.document.querySelector('.task .after'),null,id);
   };
   const rows=h.window.OGE_MISTAKES[id];
   if(id==='n11-q1'){
     // Existing two line comparisons remain visual and depend on the selected formula.
     for(const [i,opt] of t.options.entries())if(!opt.correct){
       h.click(button(i));h.click(check);assert(h.api.state.feedback.comparison,id);
       assert.equal(h.api.state.feedback.kind,'bad');questions++;
     }
   }else{
     assert(rows&&rows.length>=1,id);
     if(['number','numberline'].includes(t.type)){
       assert(rows.length>=2,id);
       assert.equal(new Set(rows.map(d=>d.value)).size,rows.length,id);
       h.input('#skill-answer','');h.click(check);
       assert.equal(h.api.state.feedback.kind,'invalid',id);
       assert.equal(h.api.taskState(t).helpUsed,false,id);
       h.input('#skill-answer','987654321');verify(t.hint);
     }else if(['choice','multi'].includes(t.type)){
       const wanted=t.options.flatMap((opt,i)=>opt.correct&&t.type==='choice'?[]:[i]);
       assert.deepEqual(Array.from(rows,r=>r.option).sort((a,b)=>a-b),Array.from(wanted),id);
     }else if(t.type==='match')assert.equal(rows.length,t.pairs.length,id);
     else if(t.type==='order')assert.equal(rows.length,t.items.length-1,id);
     for(const d of rows){
       assert(d.message.length>8&&d.message!==t.explanation,id);
       if(['number','numberline'].includes(t.type)){
         assert(Number.isFinite(d.value)&&!h.api.close(d.value,t.answer),id);
         h.input('#skill-answer',String(d.value).replace('.',','));
       }else{
         h.fillCorrect();
         if(['choice','multi'].includes(t.type))h.click(button(d.option));
         if(t.type==='match')h.select('#match-'+d.pair,t.pairs[(d.pair+1)%t.pairs.length].right);
         if(t.type==='order')h.click('button[data-action="down"][data-index="'+d.before+'"]');
       }
       verify(d.message);questions++;
     }
     if(t.type==='multi'){
       h.fillCorrect();
       const wrong=t.options.findIndex(x=>!x.correct),right=t.options.findIndex(x=>x.correct);
       h.click(button(right));h.click(button(wrong));verify(rows.find(r=>r.option===wrong).message);
     }
   }
   h.solve();assert.equal(h.api.progress[id].helped,1,id);assert.equal(h.api.progress[id].independent,0,id);
   h.click('button[data-action="next"]');count++;
  }
  assert(h.query('.study-next [data-follow-up]'));
  assert.equal(h.runtimeErrors.length,0);
 }finally{h.close();}
}
assert.equal(count,104);
console.log({count,questions});
