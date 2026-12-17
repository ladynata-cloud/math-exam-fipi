'use strict';
// Run with node tools/ege-base-experiments.test.cjs from the repository root.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const page=read('ege-baza/experiments/index.html');
const script=page.match(/<script>([\s\S]+?)<\/script>/)[1];
const route=read('ege-baza/path/task-first.js');
const registry=JSON.parse(read('tools/ege-books-1028/printed-2027.json'));
const context=vm.createContext({location:{search:'',protocol:'https:'},URLSearchParams});
const {topics,parseNumber,equals,load}=vm.runInContext(
 script.slice(0,script.indexOf("$('topic').innerHTML="))+
 ';({topics,parseNumber,equals,load:(t,m,p)=>{item=t;mode=m;return restore(p)}})',context);
const keys={
 1:[[47,3,11,4],[63,4,7,5],[54,3,0,3]],
 3:[[4,5,28],[4,6,32],[5,7,38]],
 5:[[17,20,0.85],[19,25,0.76],[6,10,0.6]],
 6:[[60,130,144,130],[36,96,72,72],[72,152,180,152]],
 7:[[-8,4,-2],[12,4,3],[-6,2,-3]],
 11:[[4,30,120],[4,45,180],[6,25,150]],
 14:[[6,1,6],[10,1,10],[6,2,3]],
 15:[[80,6,600],[70,9,900],[60,12,1200]],
 20:[[60,60,500,200],[60,60,1000,600],[120,120,750,250]],
 21:[[60,7,21,3],[64,5,25,5],[45,5,30,6]]
};
let steps=0,models=0;
assert.deepEqual(Object.keys(topics),Object.keys(keys));
for(const [n,[label,book,practice,task]] of Object.entries(topics)){
 assert.equal(registry.base[n-1],'/ege-baza/path/index.html?guide=steps#lesson='+book);
 assert(route.includes(n+':['+"'"+label+"','"+book+"'"));
 assert(route.includes("'"+practice+"'"));
 for(const [i,solution] of keys[n].entries()){
  const t=task(i),[,min,max,inc,start,,target]=t.range;
  assert(target>=min&&target<=max&&(target-min)%inc===0);
  assert.deepEqual(Array.from(t.steps,s=>s.a),solution);
  assert.equal(!!t.staticChart,['3','7'].includes(n));
  for(const s of t.steps){
   assert(s.how&&s.q&&s.why);
   assert(equals(parseNumber(String(s.a).replace('.',',')),s.a));
   for(const [incorrect,hint] of s.wrong){
    assert(hint&&!equals(parseNumber(String(incorrect)),s.a));
   }
   steps++;
  }
  for(let pos=min;pos<=max;pos+=inc){
   const [plot,caption]=t.draw(pos);
   assert.match(plot,/<svg.+role="img" aria-label="[^"]+"/);
   assert(caption&&!/NaN|undefined|Infinity/.test(plot+caption));
   models++;
  }
  const corrupt=load(t,i,{current:101,slider:-100,draft:3,guided:'yes',misses:-1});
  assert.equal(corrupt.slider,start);assert.equal(corrupt.current,0);
  assert.equal(corrupt.guided,i===0);assert.equal(corrupt.draft,'');
  const saved=load(t,i,{guided:true,slider:max,draft:'−2',current:2,misses:1,repeated:true});
  assert(saved.guided&&saved.repeated&&saved.slider===max&&saved.current===2&&saved.draft==='−2'&&saved.misses===1);
 }
}
for(const bad of ['','  ','0/0','1/0','1/2/3','1,2.3','2 1','Infinity','1e2','2 кг','2+2','<img>'])assert.equal(parseNumber(bad),null);
for(const [text,value] of [['−4/2',-2],['17 / 20',.85],['0,76',.76],['.60',.6],['-0',0],['0003',3]])assert(equals(parseNumber(text),value));
assert(!equals(parseNumber('0.85000000000000001'),.85));
console.log('ЕГЭ база — '+Object.keys(keys).length+' опытов, '+steps+' шагов, '+models+' положений модели.');
