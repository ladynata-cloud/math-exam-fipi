'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const code=readFileSync('assets/mathexam-bridge.js','utf8');
const lab=vm.runInNewContext(readFileSync('ege-profil/part-two/numbers-explore-gh.js','utf8')+'\nProfile19Experiments.H1');
function host(url='/ege-profil/part-two/'){
 const w=new JSDOM('',{url:'https://mathexam.space'+url,runScripts:'outside-only'}).window;
 w.eval(code);
 return w;
}
for(const [v,s,check] of [
 [70,{m:8},/достижим.*целое.*m > 8/],
 [70,{m:10},/общий средний.*сумма второй школы/],
 [70,undefined,/если такой балл возможен/i],
 [76,{m:10},/не делится на 21/]
]){
 test('H1 · '+v+' при m = '+s?.m,()=>{
  const msg=lab.error(v,s);
  assert.match(msg,check);
  assert.doesNotMatch(msg,/\b74\b/);
 });
}
test('H1 · 74 without a proof is a verified number only',()=>{
 const cases=[];
 for(let m=2;m<=15;m++)for(let n=2;n<=50;n++){
  const score=85*n-86*(n-1);
  if(score===54*(m+1)-52*m&&(85*n+52*m)%(m+n)===0)cases.push(score);
 }
 assert.equal(Math.max(...cases),74);
 assert.equal(lab.answer,74);
 const w=host();
 const item=w.MathExamBridge.mark('ege:19:explore:H1','correct',{proof:true});
 assert.equal(item.status,'proof_pending');
 assert.equal(item.method,'clean');
 w.close();
});
test('neutral feedback, requested help, proof and immutable credit',()=>{
 const w=host(),b=w.MathExamBridge;
 w.localStorage.setItem('legacy','old');
 assert.equal(b.mark('a','neutral').status,'in_progress');
 assert.equal(b.mark('a','correct').status,'self_fixed');
 assert.equal(b.mark('a','hint').status,'self_fixed');
 for(const event of ['hint','explanation','support','step']){
  b.mark(event,'neutral');b.mark(event,event);
  assert.equal(b.mark(event,'correct').status,'assisted');
 }
 assert.equal(b.mark('b','correct').status,'clean');
 b.mark('c','step');
 assert.equal(b.mark('c','correct',{proof:true}).status,'proof_pending');
 assert.equal(b.read('c').method,'assisted');
 assert.equal(w.localStorage.legacy,'old');
 w.close();
});
test('tab-local stack, immediate off switch and storage barrier',()=>{
 const w=host(),b=w.MathExamBridge;
 b.push('a','/ege-profil/part-two/',{draft:'3/'});b.push('b','/ege-profil/part-two/',{draft:'10'});
 assert.equal(b.take('b','/ege-profil/part-two/').draft,'10');
 w.MATHEXAM_BRIDGE_OFF=true;
 assert.equal(b.read('a'),undefined);
 assert.equal(b.mark('a','hint'),undefined);
 assert.equal(b.take('a','/ege-profil/part-two/'),undefined);
 w.MATHEXAM_BRIDGE_OFF=false;
 assert.equal(b.take('a','/ege-profil/part-two/').draft,'3/');
 assert.equal(b.take('a','/ege-profil/part-two/'),undefined);
 assert.equal(w.localStorage.length,0);
 Object.defineProperty(w,'localStorage',{get(){throw Error('unavailable')}});
 b.mark('c','hint');
 assert.equal(b.mark('c','correct').status,'assisted');
 assert.equal(b.read('c').status,'assisted');
 w.close();
});
test('projector, board and iframe receive no bridge',()=>{
 for(const path of ['/trainers/trainer-board.html','/?mode=projector','/?mode=class','/?board=1']){
  const w=host(path);assert.equal(w.MathExamBridge,undefined);w.close();
 }
 const w=host(),f=w.document.createElement('iframe');w.document.body.append(f);
 f.contentWindow.eval(code);assert.equal(f.contentWindow.MathExamBridge,undefined);w.close();
});
