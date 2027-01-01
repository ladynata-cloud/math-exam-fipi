import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {exercise, grade, families} from '../ege-baza/drills/bank.mjs';
import {situations, feedback} from '../ege-baza/drills/ru.mjs';
import {diagram} from '../ege-baza/drills/figures.mjs';

const answers={
  meter:[561,756,612], capacity:[8,12.5,6], chart:[3,2,4], denominator:[40,60,36],
  lots:[0.35,0.39,0.28], traffic:[494,320,800], hexagon:[12,18,24], tangent:[4,12,15],
  rhombus:[24,96,140], sines:[14,50,48], cosines:[13,49,103], prism:[30,72,216],
  fractions:[0.7,1.3,2.6], powers:[0.36,0.075,0.0018], quadrant:[0.5,-0.5,-0.5],
  double:[24,120,240], logs:[6,5,4], zero:[0,15,0], rational:[5,3,7], quadratic:[5,9,3],
  train:[18,20,24], floors:[1,4,10], globe:[15,18,28]
};
const {window:w}=new JSDOM('',{url:'https://mathexam.space/ege-baza/',runScripts:'outside-only'});
w.eval(readFileSync('ege-baza/entrance.js','utf8'));
const entry=w.BaseEntrance;
for(const id of ['drill-constructor-0','drill-meter-12','drill-chart-1<script>','drill-unknown-1'])
  assert.equal(entry.drillRoute(id),null);
assert.deepEqual(Object.keys(families),Object.keys(answers));
for(const key of Object.keys(answers)) for(const [index,answer] of answers[key].entries()) {
  const task=exercise(key,index);
  const route=entry.drillRoute('drill-'+key+'-'+index);
  assert.equal(task.pos,route.pos);
  assert.ok(entry.extraTopics(task.pos).includes('#drill-'+key+'-0'));
  assert.equal(task.answer,answer,key);
  assert.equal(grade(task,String(answer).replace('.',',')),'correct');
  for(const incomplete of ['','-','4,','1e1','01/2'])assert.equal(grade(task,incomplete),'incomplete');
  assert.equal(grade(task,(answer+1).toFixed(6)),'mismatch');
  if(task.trial)assert.ok(Math.abs(task.trial(answer)-task.target)<1e-8,key);
  if(key==='sines') {
    const diameter=task.side/Math.sin(task.angle*Math.PI/180);
    assert.ok(Math.abs((index===0?diameter:diameter**2/4)-answer)<1e-8);
    assert.notEqual(task.side,answer);
  }
  if(key==='capacity') assert.equal(task.lakes * 1e12 / task.litres, answer * 1e9);
  if(key==='quadrant') assert.equal(grade(task,answer===0.5?'+0,5':'−0,5'),'correct');
  if(key==='chart')assert.ok(task.a.some((a,i)=>a===task.b[i]));
  for(const value of [-1,0,1,100,9999999,answer]) {
    const items=[...situations[key](task),feedback(task,value,answer===value),diagram(task,route.title,true)];
    for(const s of items)assert.doesNotMatch(s,/NaN|undefined|Infinity|№0\b/,key);
  }
}
w.close();
console.log('Additional practice · 23 topics, 69 variants, routes, answers, hints and feedback OK');
