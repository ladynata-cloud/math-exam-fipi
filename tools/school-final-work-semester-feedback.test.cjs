'use strict';
// Local fixtures only. No account, board or external connection.
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../trainers/school-workshop-check');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const course='makarychev9-semester1', key='mathexam:school-final:v1:'+course;
const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)]
 .filter(m=>!m[1].startsWith('/')).map(m=>fs.readFileSync(path.join(dir,m[1]),'utf8'));
function fresh(items,variant){
 return {course,items,variant,results:[],draft:'',tries:0,hint:0,modelPosition:null,stage:'answer'};
}
function run(record,check){
 const w=new JSDOM(html,{url:'https://example.test/work/?course='+course,runScripts:'outside-only'}).window;
 try{
  w.TextEncoder=TextEncoder;
  if(record)w.localStorage.setItem(key,JSON.stringify(record));
  for(const src of scripts)w.eval(src);
  const el=s=>w.document.querySelector(s), state=()=>JSON.parse(w.localStorage.getItem(key));
  const feedback=()=>el('#feedback').textContent;
  function submit(value){
   el('#answer').value=value;el('#answer').dispatchEvent(new w.Event('input',{bubbles:true}));
   assert.equal(feedback(),'','editing must not diagnose the new draft');
   el('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
   assert.equal(el('#answer').value,value);
   return feedback();
  }
  check({math:w.WorkshopMath,el,state,feedback,submit,click:a=>el('[data-action='+a+']').click()});
 }finally{w.close();}
}
const abs='m9f-absolute-error';
let seed,records;
run(null,({math})=>{
 for(let i=0;i<5000;i++)if(math.generate(abs,i).data.exact===605){seed=i;break;}
 assert.notEqual(seed,undefined);
 records=new Map();
 for(let i=0;i<200;i++){
  const d=math.generate(abs,i).data;
  records.set(d.approx-d.exact,i);
 }
 assert.equal(records.size,5);
});
const sample=fresh([abs],seed);
let saved;
run(sample,({el,feedback,submit,state})=>{
 assert.equal(feedback(),'');
 assert.equal(el('#concept-model'),null);
 assert.match(el('.prompt').textContent,/6,05.*6,1/);
 assert.match(submit('-0,06'),/отрицательным/);
 assert.match(submit('0,6'),/десят.*6,10.*6,05/);
 assert.match(submit('0,06'),/610.*605.*100/);
 saved=state();
 assert.equal(saved.tries,3);
 assert.equal(saved.hint,0);
});
run(saved,({el,feedback,submit,click,state})=>{
 assert.equal(el('#answer').value,'0,06');
 assert.match(feedback(),/610.*605/);
 assert.match(submit('0,05'),/после исправления/);
 click('next');assert.deepEqual(state().results,['corrected']);
});
run(sample,({submit,click,state})=>{
 assert.match(submit('-,05'),/отрицательным/);
 assert.match(submit('−0,05'),/модуль/);
 click('hint');assert.match(submit('0,05'),/с опорой/);
 click('next');assert.deepEqual(state().results,['helped']);
});
for(const [delta,variant] of records)run(fresh([abs],variant),({submit,click,state})=>{
 assert.match(submit(','+String(delta).padStart(2,'0')),/с первой попытки/);
 click('next');assert.deepEqual(state().results,['first']);
});
for(const [id,wrong,pattern] of [
 ['quadratic-vertex',t=>t.answer[0]+';99',/Абсцисса верна/],
 ['rational-solve',t=>String(t.data.a),/знаменател/],
 ['motion-equation',t=>String(t.data.b),/время первой/],
 ['interval-rational',t=>'(-inf;'+t.data.lo+']U['+t.data.hi+';inf)',/знаменател/],
 ['circle-graph',t=>t.answer.slice(0,2).join(';')+';'+t.data.a**2,/квадрат радиуса/]
]){
 const skill='m9f-'+id;
 run(fresh([skill],13),({submit,math,state})=>{
  const v=wrong(math.generate(skill,13));
  const first=submit(v);assert.match(first,pattern);
  const second=submit(v);assert.notEqual(first,second);
  assert.equal(state().stage,'wrong');
 });
}
console.log('PASS semester feedback: six skills, five hundredths cases, resume, first/corrected/helped');
