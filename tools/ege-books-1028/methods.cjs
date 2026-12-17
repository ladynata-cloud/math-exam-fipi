'use strict';
// Run with Node from the project. Test the shipped functions without touching learner storage.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const file=f=>fs.readFileSync(path.join(root,f),'utf8');
const read=f=>JSON.parse(file(f).split('const firstQuestions=Object.freeze(')[1].split(');\n')[0]);
const base='ege-baza/path/task-first.js',support='ege-baza/path/practice-view.js',start='ege-profil/start/app.js',two='ege-profil/part-two/app.js';
for(const [f,n] of [[base,113],[support,168],[start,90],[two,45]]){
 const q=Object.values(read(f));
 assert.equal(q.length,n);
 assert.equal(new Set(q).size,n);
 for(const s of q)assert(s.trim().length>20&&!/[<>]/.test(s));
}
const state=require('../../ege-profil/part-two/state.js'), checker=require('../../ege-profil/start/checks.js');
for(const n of [4,5,6,7,8,10,12,14]){
 const keys=['a>'+n,'('+n+';+∞)'];
 for(const x of ['а > ('+n+')',n+'/1<a','a > '+n*2+' / 2','('+n+',0; +∞)','a ∈ ('+n+'; ∞)']){
  assert(state.recognize({answerFormat:'parameter-set'},x,checker).recognized,x);
  assert(state.matches(keys,x,checker),x);
 }
 for(const x of ['a>='+n,'a<'+n,'['+n+';+∞)','a>'+n+'/0','a>'+n+'.00000000001','x>'+n,'a>'+(n+1)])assert(!state.matches(keys,x,checker),x);
}
for(const x of ['a>1 0','а>1  0','(1 0;+∞)','a>1, 0']){
 assert(!state.recognize({answerFormat:'parameter-set'},x,checker).recognized);
 assert(!state.matches(['a>10','(10;+∞)'],x,checker));
}
const lessonCheck={
 logic:[14,5,18,7,22],probability:[.85,.2,.75,.3,.65],mixtures:[12,16,8,20,14],
 motion:[60,65,70,75,80],'practice-units-match':[260,1250,90,1200,350],
 'equations-linear':[1,3,5,7,9],'equations-signs':[2,3,4,5,6],'equations-fractions':[5,6,7,8,9],'equations-brackets':[6,7,8,9,10],
 'vec-basics-triangle':[8,5,2,-1,-4],'vec-basics-parallelogram':[10,9,8,7,6],
 'vec-basics-scale':[-4,9,-16,25,-36],'vec-basics-length':[10,13,17,25,29]
};
let checked=0;
for(const [f,name,until] of [[base,'practiceRows','function inputMarkup'],[start,'vectorRows','function helpForStep']]){
 const s=file(f);
 const fn=vm.runInNewContext(s.slice(s.indexOf('function '+name),s.indexOf(until))+';'+name);
 for(const [id,answers] of Object.entries(lessonCheck)){
  if(!Object.hasOwn(read(f),id))continue;
  const rows=fn(id);
  assert.equal(new Set(rows.map(r=>r[0])).size,5);
  assert.deepEqual(Array.from(rows,r=>r[1]),answers,id);
  assert(rows.every(r=>r[2].length>15&&r[3].length>15));
  checked+=rows.length;
 }
}
assert.equal(checked,65);
const s=file(support);
const order=vm.runInNewContext(s.slice(s.indexOf('function answerChoices('),s.indexOf('function answerText('))+'\n'+s.slice(s.indexOf('function displayedChoices'),s.indexOf('function stepQuestion'))+';displayedChoices');
const choices=Object.freeze(['a','b','c'].map(value=>Object.freeze({value,label:value})));
const sample={q:'Порядок',choices};
const positions=new Set();
for(let i=0;i<96;i++){
 const current=order(sample,i);
 assert.deepEqual(current,order(sample,i));
 assert.deepEqual(current.slice().sort((x,y)=>x.value.localeCompare(y.value)),choices);
 positions.add(current.indexOf(choices[0]));
}
assert.equal(positions.size,3);
console.log('EGE_METHODS_OK 416 lesson prompts, 65 transfer tasks, ray comparisons and stable choices');
