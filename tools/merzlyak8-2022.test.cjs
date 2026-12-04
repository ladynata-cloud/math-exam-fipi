'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {JSDOM} = require('jsdom');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const api = {window: {}};
const libraries = ['trainers/tyurin-statistics/content.js', 'trainers/merzlyak8-2022/lessons.js'];
for (const source of libraries) vm.runInNewContext(read(source), api);
const bank = api.window.MathExamTopicPractice.lessons;
// Independently compute each answer from the question's displayed table.
function answers(point, rows) {
  switch (point) {
    case 7: {
      const [excluded, surviving]=rows[0][1].match(/x − (\d+)/g).slice(0,2).map(x=>Number(x.slice(4)));
      const candidates=Array.from({length:25},(_,x)=>x).filter(x=>(x-excluded)*(x-surviving)===0);
      return [excluded,candidates.find(x=>x!==excluded),excluded-surviving];
    }
    case 9: {
      const [[,a,m],[,b,n]]=rows, quotient=(a*10**m)/(b*10**n);
      const [coefficient,exponent]=quotient.toExponential(9).split('e').map(Number);
      return [m-n,coefficient,exponent];
    }
    case 10: {
      const [[x,y,,secondLine]]=rows, slope=y/x, k=x*y;
      const secondSlope=Number(/^y = (-?\d+)x$/.exec(secondLine)[1]);
      const hits=m=>Array.from({length:81},(_,i)=>(i-40)/2).filter(u=>u!==0&&Math.abs(k/u-m*u)<1e-12);
      return [k,hits(slope).find(u=>u!==x),hits(secondSlope).length];
    }
    case 11: {
      const [[,horizontal,bound]]=rows, y=Number(horizontal.split(' = ')[1]), limit=Number(bound.split(' ≤ ')[1]);
      const roots=Array.from({length:41},(_,i)=>i-20).filter(x=>x*x===y);
      return [roots[0],roots.at(-1)-roots[0],roots.filter(x=>x<=limit).length];
    }
    case 12: {
      const [[n,t]]=rows;assert(!Number.isInteger(Math.sqrt(n)));
      return [Math.floor(Math.sqrt(n)),Math.ceil(-Math.sqrt(n)),Math.sqrt(t*t)];
    }
    default: throw Error('Unexpected book paragraph '+point);
  }
}
const points=[7,9,10,11,12];
assert.deepEqual([...bank.values()].map(l=>l.point),points);
let count=0;
for(const l of bank.values()) for(let seed=1;seed<=11;seed++){
  const data=l.make(seed), expected=answers(l.point,data.rows);
  assert.equal(data.questions.length,3);
  data.questions.forEach((q,j)=>{
    assert.ok(Number.isFinite(q.answer) && Math.abs(expected[j]-q.answer)<1e-9,
      l.id+' seed '+seed+' question '+j+' expected '+expected[j]+' got '+q.answer);
    assert(q.error && q.calculation && q.prompt);
    for(const [wrong,message] of q.mistakes||[])assert(wrong!==q.answer && message);
    count++;
  });
}
// Cover all phases of the 11-seed, 3-question independent check.
const decisions={9:new Set(),10:new Set(),11:new Set()};
for(let variant=0;variant<33;variant++){
  for(let step=0;step<3;step++){
    if((variant+step)%3!==2) continue;
    const sample=1+(variant+3+step)%11;
    for(const point of [9,10,11]){
      const rows=bank.get('64-'+point).make(sample).rows;
      if(point===9){
        decisions[point].add(Math.sign(rows[0][1]-rows[1][1]));
      }else{
        decisions[point].add(answers(point,rows)[2]);
      }
    }
  }
}
assert.deepEqual([...decisions[9]].sort(),[-1,0,1]);
assert.deepEqual([...decisions[10]].sort(),[0,2]);
assert.deepEqual([...decisions[11]].sort(),[0,1,2]);
const html=read('trainers/merzlyak8-2022/index.html');
const app=read('trainers/tyurin-statistics/app.js');
for(const l of bank.values()){
  const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://school.example/trainers/merzlyak8-2022/#lesson/'+l.id});
  const win=dom.window, doc=win.document;
  for(const file of libraries)win.eval(read(file));
  win.Math.random=()=>0.123456;
  win.eval(app);
  const key='math:merzlyak8-2022:v1:'+l.id, state=()=>JSON.parse(win.localStorage.getItem(key));
  const action=id=>doc.querySelector('[data-action="'+id+'"]').click();
  function submit(value) {
    const input=doc.getElementById('answer');
    input.value=value;input.dispatchEvent(new win.Event('input',{bubbles:true}));
    doc.querySelector('#work form').dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
  }
  assert.equal(doc.getElementById('title').textContent,l.title);
  action('practice');
  for(let pos=-1;pos<3;pos++){
    const s=state(), sample=1+(s.variant+(pos<0?1:3+pos))%11;
    const data=l.make(sample), type=(s.variant+(pos<0?2:pos))%3;
    if(pos===-1 || pos===0){
      submit('999999');assert.match(doc.getElementById('feedback').textContent,/Проверь ещё раз/);
      if(pos===-1)action('hint');
    }
    const answer=answers(l.point,data.rows)[type];
    submit(String(answer).replace('.',','));
    assert.match(doc.getElementById('feedback').textContent,/Верно/);
    action('next');
  }
  assert.deepEqual(state().results,['fixed','first','first']);
  assert.equal(state().stage,'done');
  const next=points[points.indexOf(l.point)+1];
  if(next){action('advance');assert.equal(doc.getElementById('lesson').value,'64-'+next);}
  dom.window.close();
}
console.log('MERZLYAK8_CHECKPOINTS_OK', {paragraphs:bank.size, independentAnswers:count, completedStudentJourneys:bank.size});
