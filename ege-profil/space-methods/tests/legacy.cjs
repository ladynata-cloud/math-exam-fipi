'use strict';
// Run with node ege-profil/space-methods/tests/legacy.cjs. No network or browser dependency.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.resolve(__dirname,'../../trainers/stereo-t14.html'),'utf8');
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(scripts.length,2);
assert.match(html,/не лежит в плоскости/);
assert.match(html,/использует недоказанное утверждение/);
assert.doesNotMatch(html,/обязано прозвучать|в три строчки|чертёж обязателен/i);
const ctx=vm.createContext({},{codeGeneration:{strings:false,wasm:false}});
const run=code=>vm.runInContext(code,ctx,{timeout:2000});
run(scripts[0]);
const G=ctx.G14, problems=G.PROBLEMS;
assert.equal(problems.length,6);
for(const [i,input] of ['2√3','24/5','48*sqrt(3)','81/2','9','4/5'].entries()){
  const p=problems[i];
  assert.ok(G.check(input,p),p.id+' should accept '+input);
  assert.ok(!G.check('0',p));
  const done=new Set();
  assert.ok(!G.ready(p,p.proof.length-1,done),'no conclusion before its premises');
  for(let k=0;k<p.proof.length;k++){
    assert.ok(G.ready(p,k,done),p.id+' step '+k);
    done.add(k);
  }
  assert.ok(G.hints[p.id]);
}
for(const [i,yes,no] of [[0,'3,46','3,47'],[2,'83.14','83.13']]){
  assert.ok(G.check(yes,problems[i]));
  assert.ok(!G.check(no,problems[i]));
}
for(const bad of ['','1 2','1/0','Infinity','sqrt(-3)','1+2x','0^0','()','1/','3,4,6','x=9','1'.repeat(131)])assert.ok(Number.isNaN(G.parse(bad)),bad);
assert.ok(G.ready(problems[0],1,new Set()));
assert.ok(!G.ready(problems[0],2,new Set([0])));
assert.ok(G.ready(problems[0],2,new Set([0,1])));
assert.ok(G.ready(problems[0],5,new Set([4,3])));
assert.ok(!G.ready(problems[3],1,new Set()));
run('Math.random=()=>.31');
const cos=G.GENS[4]();
assert.match(cos.text,/равна 24.*равна 5/);
assert.match(cos.sol,/12\/13/);
for(const input of ['12/13','24:26','0,9230769','12/√169'])assert.ok(G.check(input,cos),input);
assert.ok(!G.check('0,923',cos));
function generate(index,values){
  ctx.randomValues=values;
  run('Math.random=()=>randomValues.shift()');
  return G.GENS[index]();
}
const triples=[[3,4,5],[6,8,10],[5,12,13],[8,15,17],[9,12,15],[12,16,20],[7,24,25]];
let drillCount=0;
function verify(t,expected){
  assert.ok(G.hints[t.type]);
  assert.ok(G.check(String(expected),t),t.text);
  assert.ok(!G.check(String(expected+.01),t));
  drillCount++;
}
triples.forEach(([h,r,m],i)=>{
  verify(generate(0,[(i+.5)/7]),Math.hypot(h,r));
  verify(generate(4,[(i+.5)/7]),r/m);
});
[4,6,8,10,12,14,16,20].forEach((a,i)=>{
  const t=generate(1,[(i+.5)/8]);
  verify(t,Math.sqrt(3)*a/2);
  assert.ok(G.check(t.answer.toFixed(2),t));
  assert.ok(!G.check((Number(t.answer.toFixed(2))-.01).toFixed(2),t));
});
[3,4,6,9,12].forEach((a,i)=>[4,5,6,8,10,12].forEach((h,j)=>{
  const t=generate(2,[(i+.5)/5,(j+.5)/6]);
  verify(t,a*a*h/3);
  assert.ok(G.check((a*a*h)+'/3',t));
}));
[2,3,4,5,6,8].forEach((d,i)=>[6,9,12,15,18,24,30].forEach((S,j)=>{
  const t=generate(3,[(i+.5)/6,(j+.5)/7]);
  verify(t,d);
  assert.match(t.text,new RegExp('равен '+d*S/3+','));
}));
assert.equal(drillCount,94);
run('let seed=714; Math.random=()=>((seed=seed*16807%2147483647)/2147483647)');
for(let i=0;i<100;i++){
  const quiz=G.quiz();
  assert.equal(quiz.length,8);
  assert.equal(new Set(quiz.map(t=>t.type)).size,5);
  assert.equal(new Set(quiz.map(t=>t.text)).size,8);
}

// Exercise event handlers with storage, including a failed write and repeated submit.
class Element {
  constructor(tagName){
    Object.assign(this,{tagName,children:[],style:{},dataset:{},attrs:{},events:{},value:'',className:'',textContent:''});
    this.classList={
      add:x=>{this.className+=' '+x;},
      remove:x=>{this.className=this.className.split(' ').filter(z=>z!==x).join(' ');},
      contains:x=>this.className.split(' ').includes(x)
    };
  }
  set innerHTML(v){this.children=[];this.html=v;}
  get innerHTML(){return this.html;}
  addEventListener(name,fn){this.events[name]=fn;}
  setAttribute(name,val){this.attrs[name]=String(val);}
  getAttribute(name){return this.attrs[name]??null;}
  appendChild(el){el.parentNode=this;this.children.push(el);return el;}
  remove(){this.parentNode.children=this.parentNode.children.filter(el=>el!==this);}
  querySelector(name){return this.children.find(el=>el.tagName===name);}
  click(){if(!this.disabled)this.events.click.call(this);}
  focus(){}
  scrollIntoView(){}
}
const elements=Object.fromEntries(Array.from(html.matchAll(/<(\w+)[^>]*?\sid="([\w-]+)"/g),m=>[m[2],new Element(m[1])]));
const el=id=>{assert.ok(elements[id],id);return elements[id];};
let saved=JSON.stringify({'other-trainer':{done:1}});
const state=()=>JSON.parse(saved)['stereo-t14'];
Object.assign(ctx,{
  window:{scrollTo(){}},setTimeout:f=>f(),
  document:{
    getElementById:el,createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t),
    querySelectorAll:q=>q==='#tBSteps .step'?el('tBSteps').children:[]
  },
  localStorage:{getItem:()=>saved,setItem:(_,s)=>{saved=s;}}
});
const tap=id=>el(id).click(),input=(id,v)=>{el(id).value=v;};
run(scripts[1]);
const pick=i=>el('tPool').children.find(b=>Number(b.dataset.step)===i).click();
el('taskList').children[0].click();
pick(2);assert.equal(Number(el('tErr').textContent),1);
for(const step of [1,0,4,3,5,2,6])pick(step);
assert.equal(state().tasks.t1.proof,true);
assert.equal(el('tProof').children.length,7);
tap('tBCheck');assert.match(el('tBFb').textContent,/Введите/);
input('tB','3,47');tap('tBCheck');assert.ok(!state().tasks.t1.b);
input('tB','3,46');tap('tBCheck');assert.equal(state().tasks.t1.bKind,'retry');
tap('backToList');el('taskList').children[1].click();
tap('tShowAll');tap('tBSol');input('tB','24/5');tap('tBCheck');
assert.equal(state().tasks.t2.bKind,'help');assert.ok(!state().tasks.t2.proof);
const sample=G.GENS[0]();
G.drill=()=>sample;
tap('dNext');input('dAnswer',String(sample.answer));tap('dCheck');tap('dCheck');
assert.equal(Number(el('dStreak').textContent),1);
tap('dNext');tap('dSol');input('dAnswer',String(sample.answer));tap('dCheck');
assert.equal(Number(el('dStreak').textContent),0);
const paper=G.quiz();G.quiz=()=>paper;
tap('zStart');assert.ok(el('dSol').disabled);assert.ok(el('zStart').disabled);
tap('dCheck');assert.match(el('dTag').textContent,/вопрос 1 /);
for(let i=0;i<8;i++){
  input('dAnswer',i===1?'0':String(paper[i].answer));tap('dCheck');
  if(i<7){tap('dCheck');assert.ok(el('dTag').textContent.includes('вопрос '+(i+2)+' '));}
}
assert.equal(state().drillBest,7);assert.equal(state().passed,true);
assert.equal(el('zReview').children.length,1);assert.ok(!el('zStart').disabled);
assert.equal(JSON.parse(saved)['other-trainer'].done,1);
ctx.localStorage.setItem=()=>{throw Error('disabled');};
el('tSelf').children[2].click();
assert.equal(el('storageWarning').hidden,false);
assert.equal(el('tSelf').children[2].getAttribute('aria-pressed'),'true');
console.log('LEGACY_14_OK · 6 tasks · '+drillCount+' generated cases · 100 quizzes · proof, hints, attempts and storage');
