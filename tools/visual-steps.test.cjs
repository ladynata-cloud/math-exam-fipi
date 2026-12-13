'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.join(__dirname,'..','ege-profil','visual-steps');
global.lessons={};
global.frac=(a,b)=>a+'/'+b;
global.matchMedia=()=>({matches:false});
const keys={
 13:['1;5;13','-8;-4;4','-5;-1;7','-7;1;5','-10;-2','11;19;23'],
 14:['7/4','7/6','41/28','12/5','120/17','420/29'],
 15:['[-2;1) U [3;+∞)','(-∞;-3) U (-1;4)','(-∞;-3] U [2;4)','[1/4;2) U [4;inf)','(0;1/9) U [1;27]','(0;1/8] U (1/4;2]'],
 16:['750','378','15','363','272','1296'],
 18:['{4}','(1;10)','{2} U (6;+∞)','{4} U (0;3]','(6;10)','(2;10] U {11}'],
 19:['5','7','7','16;3','21;4','17;2']
};
let count=0,states=0;
for(const [number,answers] of Object.entries(keys)){
 require(path.join(root,number+'.js'));
 const tasks=new Set();
 for(const [v,key] of answers.entries()){
  const t=lessons[number](v);
  tasks.add(t.task);
  assert.ok(t.steps.length>=4 && t.title && t.answer);
  const final=t.final;
  assert.ok(!final.choices);
  if(final.check)assert.ok(final.check(key),key);
  else assert.equal(final.a,key);
  for(const step of [...t.steps,final]){
   assert.ok(step.hint&&step.q&&step.why);
   if(step.check){
    assert.ok(step.check([step.a].flat()[0]),step.q);
    for(const bad of ['','?','NaN','123456789'])assert.ok(!step.check(bad),step.q);
   }
   if(step.choices){
    assert.ok(step.choices.includes(step.a));
    assert.equal(new Set(step.choices).size,step.choices.length);
   }
  }
  const c=t.control;
  for(let k=0;k<=t.steps.length;k++){
   const start=typeof c.start==='function'?c.start(k):c.start;
   assert.ok(start>=c.min&&start<=c.max);
   for(let x=c.min;x<=c.max;x+=c.step){
    const fig=t.draw(k,x);
    assert.match(fig,/<svg/);
    assert.doesNotMatch(fig,/NaN|Infinity|undefined|<script/i);
    states++;
   }
  }
  count+=t.steps.length;
 }
 assert.equal(tasks.size,6);
}
for(const [,file] of fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g)){
 assert.ok(fs.existsSync(path.join(root,file)));
}
console.log('PROFILE_VISUAL_STEPS_OK',count,'steps,',states,'model states');
