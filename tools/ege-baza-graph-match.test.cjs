'use strict';
const assert=require('node:assert/strict');
const D=require('../ege-baza/path/data.js');
require('../ege-baza/path/practice.js');
const hints=require('../ege-baza/path/task-hints.js');
const changesSeen=new Set(), roundTrips=new Map(), families=new Set();
let last;
for(let seed=0;seed<192;seed++){
 const t=D.graphMatchPractice(seed), vals=t.display.values, times=t.display.labels.map(Number);
 assert.deepEqual(t,D.graphMatchPractice(seed));
 assert.equal(t.id,'practice-graph-match');
 assert.equal(t.pos,7);
 assert(vals.every(v=>Number.isSafeInteger(v)&&v>0));
 const delta=vals.slice(1).map((v,i)=>v-vals[i]), signs=delta.map(Math.sign).join(',');
 const perHour=t.choices.every(c=>c.includes('за час'));
 const rises=delta.filter(x=>x>0),falls=delta.filter(x=>x<0);
 const descriptions=delta.map((d,i)=>{
  const hours=times[i+1]-times[i];
  assert.equal(hours,perHour?2:1);
  const hint=hints.hint(t,i);
  assert(hint.includes(t.display.intervals[i])&&hint.includes(vals[i]+' см')&&hint.includes(vals[i+1]+' см'));
  assert.equal(hint.includes('Раздели изменение за два часа на 2'),perHour);
  assert.equal(hint,hints.hint({...t,answer:'',steps:t.steps.map(()=>({}))},i));
  if(!delta.includes(0))return (d>0?'Подъём':'Спад')+' на '+Math.abs(d/hours)+' см'+(perHour?' за час':'');
  if(!d)return 'Уровень не менялся';
  if(d>0)return rises.length===1?'Уровень повысился':(d===Math.max(...rises)?'Больший':'Меньший')+' из двух подъёмов';
  return falls.length===1?'Уровень понизился':(d===Math.min(...falls)?'Больший':'Меньший')+' из двух спадов';
 });
 const expected=descriptions.map(c=>t.choices.indexOf(c)+1).join('');
 assert.match(expected,/^[1-4]{4}$/);
 assert.equal(new Set(expected).size,4);
 assert.equal(expected,t.answer);
 assert.equal(t.steps.map(s=>s.a).join(''),expected);
 assert(t.steps.every((s,i)=>s.why.includes(vals[i+1]+' − '+vals[i])&&D.correct(s,String(s.a))));
 assert(D.correct(t,expected));
 for(const bad of ['',expected.slice(1),'1111',expected.split('').reverse().join(''),expected+'0',expected.split('').join(' ')])assert(!D.correct(t,bad));
 changesSeen.add(delta.join(','));
 families.add(perHour?'rate':!delta.includes(0)?'change':rises.length===2?'rise':'fall');
 roundTrips.set(expected,1+(roundTrips.get(expected)||0));
 if(last){assert.notEqual(signs,last.signs);assert.notEqual(t.answer,last.answer);}
 last={signs,answer:t.answer};
}
assert.equal(changesSeen.size,192);
assert.equal(families.size,4);
assert.equal(roundTrips.size,24);
assert([...roundTrips.values()].every(count=>count===8));
for(const seed of [0,11,191,192,1e9]){
 const v=D.graphMatchPractice(seed);
 assert.deepEqual(v.display,D.graphMatchPractice(seed%192).display);
 const legacy=D.task(v.id,seed), b=10+2*(seed%9);
 assert.deepEqual(legacy.display.values,[b,b+2,b-2,b-2,b+4]);
 assert.equal(legacy.answer,['1234','4123','3412','2341'][seed%4]);
}
console.log('GRAPH_MATCH_OK: 192 distinct change sequences, 4 question types, 24 balanced keys, old seeds unchanged.');
