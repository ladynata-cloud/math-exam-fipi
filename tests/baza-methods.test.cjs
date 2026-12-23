'use strict';
// Check the personal bank, its three rotating generators and the old drafts
// through the same pure entry point as the lesson. No DOM or stored state.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const world=vm.createContext({});
world.window=world;
for(const name of ['data','practice','equation-practice','task-first']){
 const filename=path.resolve(__dirname,'../ege-baza/path',name+'.js');
 vm.runInContext(fs.readFileSync(filename,'utf8'),world,{filename});
}
const D=world.PathData,plan=world.PathTaskFirst.methodPlan;
const ids=Array.from(D.meta,m=>m.id);
assert.equal(ids.length,113);
assert.equal(plan({id:'unknown'}),undefined);
let checked=0,legacy=0;
// Some models additionally carry a solution, an answer permutation or a
// generator parameter which is unrelated to the visible question.
function givens(source,keys){
 const fields=Object.fromEntries(keys.filter(k=>k in source).map(k=>[k,source[k]]));
 return Object.freeze(fields);
}
function check(t){
 const {id,q,params:p={},model:m={}}=t;
 const tag=id+' seed '+t.seed;
 const inputs=Object.freeze({id,q,
  params:givens(p,[...(id==='practice-chart'?['values']:[]),'total','pack','paid','price','money','m','ask','rows','target','a','b','u','c','d','ratio','major','fault','n','km','hours','g','factor','litres','part','whole','p','up','angle','bracket','digits','divisor','dist','same','L','q','anyWithSaffron','leftOf','rightOf','left','right']),
  model:givens(m,['kind','a','b','x','body','dist','speed'])
 });
 // No key, worked step, answer-specific feedback, root or precomputed solution.
 const row=plan(inputs);
 assert.deepEqual(row,plan(t),tag+' depends on something other than the givens');
 assert.equal(row.length,5,tag);
 const [prompt,yes,no,next,retry]=row;
 for(const text of row){
  assert.equal(typeof text,'string',tag);
  assert.doesNotMatch(text,/NaN|undefined|null|\[object|Infinity|\d\.\d|Ответ\s*[:=]/i,tag);
 }
 assert.match(prompt,/\?$/,tag);
 assert(yes.length>7&&no.length>7&&yes!==no,tag);
 assert(next.length>25&&retry.length>25&&next!==retry,tag);
 assert(prompt.length<125&&yes.length<=60&&no.length<=60&&next.length<=160&&retry.length<=160,tag+' excessive mobile copy');
 // Keep the question tied to the requested quantity, including old conditions.
 switch(id){
 case 'round':
  assert(next.includes(p.total+' на '+p.pack),tag);
  assert.match(yes,/ненулевом/);
  break;
 case 'probability':
  if(p.ratio)assert(prompt.includes(p.major?'белый':'зелёный'),tag);
  else assert.match(yes,p.fault?/Только бракованные/:/Вычесть бракованные/);
  break;
 case 'practice-chart':
  if(p.ask){
   assert.match(yes,/Высоту/);
   assert.equal(t.answer,Math.max(...p.values));
  }else{
   const min=Math.min(...p.values);
   assert.equal(t.answer,p.values.indexOf(min)+1);
   if(p.values.filter(x=>x===min).length>1)assert.match(yes,/левым из самых низких/);
   else assert.match(yes,/Под самым низким/);
  }
  break;
 case 'practice-ranking':{
  assert(prompt.includes(p.rows[p.target][0]),tag);
  const totals=p.rows.map(([,x,y,z])=>x+y+z);
  assert.equal(new Set(totals).size,totals.length,'unambiguous ranking');
  assert.equal(t.answer,1+totals.filter(sum=>sum>totals[p.target]).length);
  break;
 }
 // Equal minimum costs are valid. The question asks for a price, not a shop.
 case 'choice':
 case 'practice-delivery':
 case 'practice-rental':
  assert.equal(t.answer,Math.min(...t.steps.slice(0,-1).map(s=>s.a)),tag);
  break;
 case 'practice-whole-count':
  assert.equal(Math.ceil(p.total/p.b),Math.floor(p.total/p.a),'unique headcount');
  break;
 case 'practice-interval-data':
  assert(prompt.includes('с '+(p.a+1)+'-го по '+(p.b+1)+'-й'),tag);
  break;
 case 'practice-graph-match':
  assert.match(yes,p.hours===2?/разделить на два/:/конечного и начального/);
  break;
 case 'box':
  assert.match(yes,q.includes('см²')?/площадей/:/на высоту/);
  break;
 case 'practice-right-ratio':
  assert.match(yes,q.includes('sin A')?/Противолежащий/:/Прилежащий/);
  break;
 case 'roundbody':
  assert.match(yes,{sphere:/третьей степени/,cone:/Взять треть$/,cylinder:/Умножить на высоту$/}[m.body]);
  break;
 case 'practice-percent-change':
  assert.match(yes,q.includes('увеличилась')?/Прибавить/:/Вычесть/);
  break;
 case 'functions':
 case 'practice-trig-angle':
 case 'practice-log-value':
  if(q.includes('sin'))assert.match(yes,q.includes('150°')?/Они равны/:/360°/);
  else assert.match(yes,/Показатель степени/);
  break;
 case 'equations':
 case 'practice-quadratic':
  if(q.includes('x²'))assert.match(yes,q.includes('меньший')?/минус/:/плюс/);
  else if(q.includes('√'))assert.match(yes,/обе части в квадрат/);
  else if(q.includes('log'))assert.match(yes,/основание в указанную степень/);
  else if(q.includes('^'))assert.match(yes,/Показатели/);
  else assert.match(yes,/из обеих/);
  break;
 case 'equations-brackets':
  assert.match(yes,p.bracket===0?/Умножение/:/оба слагаемых/);
  break;
 case 'practice-digits-multiple':
  assert(next.includes('на '+(p.divisor===45?9:3)),tag);
  break;
 case 'practice-ring-meeting':
  assert.match(yes,p.same?/Вычесть/:/Сумма/);
  break;
 case 'practice-vase-order':
  assert(prompt.includes(p.leftOf)&&prompt.includes(p.rightOf),tag);
  assert(next.includes(p.left+' и '+p.right)&&next.includes(p.total),tag);
  break;
 }
 checked++;
}
// Most families repeat within 240 seeds. Include every combination of the
// longer cycles, e.g. 19 × 7 × 23 for decimals. The two shuffled families
// must include every permutation at each set of givens.
const samples={
 'practice-chart':420,'practice-interval-data':2520,'practice-decimals':3059,
 'practice-percent-part':306,'practice-percent-change':522,'practice-meeting':252,
 'practice-number-match':512,'practice-inequality-match':512
};
const permutations={'practice-units-match':24,'practice-number-match':72,'practice-inequality-match':96};
for(const id of ids){
 const seen=new Set();
 for(let seed=0;seed<(samples[id]||240);seed++){
  const task=D.task(id,seed);
  check(task);
  if(permutations[id])seen.add(JSON.stringify([task.labels,task.choices]));
  if(seed<240&&D.revisedFamily(id)){check(D.replayTask(id,seed,1));legacy++;}
 }
 if(permutations[id])assert.equal(seen.size,permutations[id],id);
}
for(let seed=0;seed<192;seed++)check(D.graphMatchPractice(seed));
for(let seed=0;seed<D.rightRatioPractice.count;seed++)check(D.rightRatioPractice(seed));
for(let seed=0;seed<140;seed++)check(D.roundPractice(seed));
console.log('BAZA_METHODS_OK', {families:ids.length,checked,legacy});
