'use strict';
// A separate, dependency-free regression gate. Run with node test-equivalence.cjs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const C=require('./check.js');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const ctx={window:{}};
vm.runInNewContext(read('data.js'),ctx);
const lessons=ctx.window.NikolskyCourse.lessons;
const tasks=lessons.flatMap(l=>l.tasks),byId=new Map(tasks.map(t=>[t.id,t]));
const targets=tasks.flatMap(t=>[t,...t.steps]);
let aliases=0,accepted=0,rejected=0;
function verify(target,value,expected){
 const task=typeof target==='string'?byId.get('n10-'+target):target;
 assert(task,'Missing task '+target);
 assert.equal(C.check(value,task),expected,(task.id||task.answer)+' ← '+value);
 if(expected)accepted++;else rejected++;
}
function examples(id,good,bad){
 for(const value of good)verify(id,value,true);
 for(const value of bad)verify(id,value,false);
}
for(const t of targets){
 verify(t,t.answer,true);
 for(const a of t.accepts||[]){verify(t,a,true);aliases++;}
 for(const s of ['',' ','1/0','π/0','__wrong__','2'.repeat(1001)])verify(t,s,false);
 if(t.kind==='set'&&t.answer.includes(';')){
  const parts=t.answer.split(';');
  verify(t,'{ '+parts.slice().reverse().join(' ; ')+' }',true);
  for(const s of [parts.slice(1).join(';'),t.answer+';'+parts[0],parts.fill(parts[0]).join(';'),
   t.answer+';',t.answer.replace(';',';;'),'{'+t.answer,t.answer+'}',t.answer.replace(';',';{}')])verify(t,s,false);
 }
}
assert.equal(lessons.length,90);
assert.equal(tasks.length,270);
assert.equal(targets.length,1085);

// Distinguish an individual angle, all roots in a given interval and a
// complete family. Only the family may shift by one whole period.
examples('7.2-1',['π/2','2*pi/4','π / 2','0,5π','(1/2)π','1/2*π','π*1/2','-π/-2'],
 ['5π/2','-3π/2','π/2+2πn','π/2*π','1/2π','*π/2','π//2','π/2/1','π/0','π/2+','0.5','π/2;','π/2;π','π^0.5']);
examples('11.1-2',['{3π/2 ; 2π/4}','0,5π;1,5π'],['π/2;π/2','-π/2;π/2','π/2;3π/2;5π/2']);
examples('11.2-3',['2π;0;π'],['0;π','0;π;0','0;π;-2π']);
examples('11.2-1',['2pi*n+pi/2','π/2+2πk','−3π/2+2πn','π/2−2nπ','5π/2−2*k*pi'],
 ['π/2','π/2+πn','π/2+4πn','π/2-π/2n','π/2+2πnn','π/2+2πnk','π/2+2π/n',
  'π/2+2πx','π/2+2πn+πk','π/2+0πn','3π/2+2πn','π/2+2πn/0','π/2+2πn=0']);
examples('11.4-1',['π/4+πk','nπ-3π/4','π/4-πn'],['π/4+2πk','3π/4+πn']);
examples('11.5-1',['(2πk;π+2πk)','(2π+2πn;3π+2πn)','(-2πn;π-2πn)'],
 ['(2πk;π+2πn)','(2πk;π-2πk)','(2πn;3π+2πn)','(2πn;-π+2πn)','[2πn;π+2πn)',
  '(2πn;π+4πn)','(πn;π+πn)','(0;π)','(2πn;π+2πn]']);
examples('11.7-2',['(-2π/12;π/6)','(-π/6;3π/18)'],['(-π/6;π/3)','(-π/6;π/6]','(-π/6;;π/6)']);
examples('2.8-1',['(5;+∞)∪(1;3)','(1;3)U(5;+∞)','( 1 ; 3 ) ∪ ( 5 ; inf )','(5;∞) u (2/2;9/3)'],
 ['(5;+∞)∪[1;3)','(5;+∞)','(1;3)∪(1;3)','(1;3)∪(5;+∞]','(1;3)∪(5;+∞)∪(5;+∞)','(1;3)∪(5;-∞)']);
examples('2.8-2',['(−∞;– 1)','(-inf;—1)'],['(−∞;1)','(∞;-1)']);
examples('2.9-3',['(2;inf)∪(-1;2)'],['(-1;+∞)','(-1;2]∪(2;+∞)','(-1;2)∪[2;+∞)']);
examples('6.5-3',['[13;+∞)','[13;∞)','[26/2;inf)'],['[1 3;+∞)','[1 3/1;∞)','[13;-∞)','(13;+∞)','[13;+∞]']);
examples('2.7-1',['(6;3)','6;3','(12/2;3,0)'],['(3;6)','(6;3]','(6;3);','(6;3;0)']);
examples('2.6-3',['∅','{}','нет корней'],['{;}','{{}}','{0}','0',';']);
examples('1.1-2',['3/11'],['27/99','0,27','0,272727']);

// sin(x)=1 iff x/π = 1/2 mod 2. Compare the period AND phase.
// For positive sine the two moving endpoints must keep their distance.
for(let shift=-6;shift<=6;shift++)for(const sign of ['+','-']){
 const p=sign+'2πk',r=(1+4*shift)+'π/2',lo=(2*shift)+'π',hi=(2*shift+1)+'π';
 verify('11.1-1',r+p,true);
 verify('11.1-1',r+sign+'4πk',false);
 verify('11.1-1',(3+4*shift)+'π/2'+p,false);
 verify('11.5-1','('+lo+p+';'+hi+p+')',true);
 verify('11.5-1','('+lo+p+';'+(2*shift+3)+'π'+p+')',false);
}
console.log(JSON.stringify({gate:'NIKOLSKY10_EQUIVALENCE_OK',tasks:tasks.length,steps:targets.length-tasks.length,aliases,accepted,rejected}));
