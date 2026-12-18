'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base=path.join(__dirname,'../ege-profil/visual-steps');
const code=name=>fs.readFileSync(path.join(base,name),'utf8');
const {topics,equal,model}=vm.runInNewContext(['common.js','first-data.js','first-models.js'].map(code).join('\n')+
 '\n;({...firstPractice,model:firstModels})');
const key={
 13:['-3;1;3;5;9;13','-4;-2;0;2;4;6;8'],
 14:['25','3/4'],
 15:['(-∞;-3)U{-3;1}U(4;∞)','x∈(2;+∞)∪(-∞;-2)∪[-1;2)'],
 16:['1440','1331'],
 17:['96','5'],
 18:['(2;+∞)','a∈(4;7]∪(7;8]'],
 19:['14;12;11;10;13;9;8;5','2;9;4;7;6;5;8;3;10;1;11']
};
let routes=0,steps=0,proofs=0,states=0;
for(let n=13;n<=19;n++){
 const pair=topics[n];
 assert.equal(pair.length,2);
 assert.notEqual(pair[0].task,pair[1].task);
 for(const [v,t] of pair.entries()){
   assert.ok(t.last.check(key[n][v]),'Итог №'+n+'/'+v);
   assert.equal(t.paths.length,n>=18?2:1);
   for(const p of t.paths){
     routes++;
     assert.ok(p.steps.length>=4&&t.review.length===2);
     assert.equal(p.steps.at(-1),t.last);
     if([14,17,18,19].includes(n))assert.ok(p.steps.slice(0,-1).some(r=>r.written));
     for(const r of p.steps){
       steps++;
       assert.ok(r.q&&r.hint&&r.why&&!r.choices);
       if(r.written){proofs++;assert.ok(!r.check);continue}
       assert.ok(r.check(r.key),r.q+' → '+r.key);
       for(const x of ['','  ','?','<svg>','NaN','0/0','1e8','1 0','1/0','1..0','∞','-','9007199254740993'])assert.ok(!r.check(x),x+' → '+r.q);
     }
     for(let d=0;d<=p.steps.length;d++){
       const c=model.settings(n,v,d);
       assert.ok(c.min<=c.start&&c.start<=c.max&&c.step>0);
       for(let x=c.min;x<=c.max;x+=c.step){
         const [svg,desc]=model.draw(n,v,d,x);
         assert.match(svg,/^<svg role="img"/);
         assert.doesNotMatch(svg+desc,/NaN|undefined|Infinity|<script/);
         const right=angle=>svg.includes('data-right-angle="'+angle+'"');
         if(n===14&&!v){
           assert.ok(right('SAB')&&right('ABC'));assert.equal(right('SBC'),d>=3);
         }
         if(n===14&&v){
           assert.equal(right('SMB'),d>=2);assert.equal(right('SAM'),d>=3);assert.equal(right('AMC'),d>=4);
           if(d>=3)assert.match(model.draw(n,v,d,x,'',true)[0],/data-right-angle="SAM"/);
         }
         if(n===17&&!v)assert.ok(right('BAC')&&right('AHC'));
         if(n===17&&v){assert.equal(right('AHB'),d>=1);assert.equal(right('BKC'),d>=3)}
         states++;
       }
     }
   }
 }
}
assert.ok(equal('−6/8','-0,75')&&!equal('0,7500000001','3/4'));
assert.ok(topics[13][0].last.check('−π/2;π/6;π/2;5π/6;3π/2;13π/6'));
assert.ok(!topics[13][0].last.check('-3;1;3;5;9;9'));
for(let v=0;v<2;v++){
 const found=[];
 for(let k=v?-4:-3;k<=(v?8:13);k++){
   const x=Math.PI*k/(v?3:6);
   if(Math.abs(v?2*Math.sin(x)**2+Math.cos(x)-1:Math.sin(2*x)-Math.cos(x))<1e-9)found.push(k);
 }
 assert.equal(key[13][v],found.join(';'));
}
assert.ok(!topics[15][1].last.check('(-∞;-2)∪[-1;∞)'));
assert.ok(!topics[15][0].last.check('(-∞;-3]∪(4;∞)'));
assert.ok(!topics[18][1].last.check('[4;8]'));
assert.ok(!topics[18][0].last.check('[2;+∞)'));
assert.ok(!topics[19][0].last.check('5;8;9;10;11;12;12;15'));
assert.ok(!topics[19][1].last.check('11;1;10;2;9;3;8;4;7;5;6')); // Последняя пара.
assert.equal([1200,800,400].reduce((a,b)=>a+b/10,1200),1440);
assert.equal([1,2,3].reduce(a=>Math.round(a*1.1-1331),3310),0);
assert.equal((20**2-12**2)**0.5*12/2,96);
for(const [,file] of code('first.html').matchAll(/(?:href|src)="([a-z.-]+\.(?:js|css))"/g))assert.ok(fs.existsSync(path.join(base,file)));
assert.match(code('../part-two/app.js'),/visual-steps\/first\.html/);
console.log('PROFILE_FIRST_STEPS_OK',routes,'routes,',steps,'steps including',proofs,'written checks,',states,'model states');
