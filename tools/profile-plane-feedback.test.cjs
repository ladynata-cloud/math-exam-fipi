'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Check=require('../ege-profil/start/checks.js');
const Feedback=require('../ege-profil/start/practice-feedback.js');
const lessons=require('../ege-profil/start/geometry-data.js').filter(l=>l.group==='geometry');
const bank=new Map(lessons.flatMap(lesson=>lesson.tasks.map(task=>[task.id,{lesson,task}])));
const finalCases=[
  ['right-hypotenuse',225,15,/квадрат/],['right-leg',9,15,/разность/],
  ['right-sine','25/0,28',7,/больше гипотенузы/],['right-cosine','9,6',15,/знаменатель/],
  ['right-tangent','2,4',15,/порядок катетов/],['right-perimeter',12,30,/второй катет/],
  ['similarity-side',17,20,/множитель/],['similarity-parallel','37,5',6,/длиннее BC/],
  ['similarity-perimeter','138,24','57,6',/Периметр/],['similarity-area',30,75,/основание.*высота/],
  ['similarity-from-area','37,5',15,/корень/],['similarity-split',12,8,/вся сторона AC/],
  ['area-triangle',126,63,/произведение/],['area-height','3,5',7,/основание/],
  ['area-parallelogram',44,88,/диагональ/],['area-common-height',16,40,/ABD/],
  ['area-two-heights',90,9,/нового основания/],['area-exterior-height',80,40,/параллелограмма/],
  ['quad-rectangle',625,25,/квадрат/],['quad-trapezoid',13,12,/гипотенузой/],
  ['quad-rhombus',26,13,/целые диагонали/],['quad-midline',26,18,/сумма оснований/],
  ['quad-parallelogram-diagonal',37,74,/другую сторону/],['quad-trapezoid-area',120,96,/боковую сторону/],
  ['circle-inscribed',112,56,/мера дуги/],['circle-central',286,74,/меньший/],
  ['circle-diameter',256,16,/квадрат/],['circle-tangent',18,24,/разность длин/],
  ['circle-major-arc',68,112,/содержащей C/],['circle-two-tangents',5,17,/значение x/]
];
const request=(entry,index,mode,input)=>({...entry,mode,input,step:mode==='guided'?index:0,
  question:mode==='guided'?entry.task.steps[index]:{answer:entry.task.answer}});
test('Profile 1 diagnoses a specific wrong final answer in every non-angle condition and all modes',()=>{
  assert.equal(bank.size,36);
  assert.deepEqual(finalCases.map(([id])=>'geo-'+id).sort(),[...bank.keys()].filter(id=>!id.startsWith('geo-angles-')).sort());
  for(const [id,wrong,right,reason] of finalCases){
    const entry=bank.get('geo-'+id),{task}=entry;
    assert.equal(Check.check(task.answer,right),true,id);
    assert.equal(Check.check(task.answer,wrong),false,id);
    for(const mode of ['guided','plan','independent']){
      const r=request(entry,task.steps.length-1,mode,wrong),before=JSON.stringify(r);
      const message=Feedback.forAnswer(r);
      assert.match(message,reason,id);
      assert.doesNotMatch(message,/\d|<[^>]*>/,id);
      assert.equal(JSON.stringify(r),before);
      for(const input of [right,'('+right+')*2/2',-500,'','1/0','не знаю'])assert.equal(Feedback.forAnswer({...r,input}),null,id);
    }
    for(const change of [
      t=>{t.meta.kind='other';},t=>{t.meta[Object.keys(t.meta)[1]]=null;},
      t=>{t.steps[0].answer='new';},t=>{t.id+='-next';}
    ]){
      const lesson=structuredClone(entry.lesson),copy=lesson.tasks.find(t=>t.id===task.id);
      change(copy);
      assert.equal(Feedback.forAnswer(request({lesson,task:copy},0,'independent',wrong)),null,id);
    }
  }
});
test('A correct intermediate or final result only triggers advice on the appropriate other step',()=>{
  for(const [id,step,input,pattern] of [
    ['right-hypotenuse',0,15,/длину/],['right-perimeter',1,144,/квадрат/],
    ['similarity-parallel',0,'5/2',/числитель/],['similarity-area',1,'5/2',/высотой/],
    ['similarity-from-area',1,'25/4',/квадрате/],['similarity-split',1,8,/вся сторона/],
    ['area-triangle',0,63,/половину/],['area-common-height',0,5,/DC/],
    ['quad-rectangle',0,25,/длина/],['quad-trapezoid-area',1,64,/квадрат/],
    ['circle-major-arc',0,136,/полного оборота/],['circle-two-tangents',0,17,/переменной/]
  ]){
    const entry=bank.get('geo-'+id),r=request(entry,step,'guided',input);
    assert.match(Feedback.forAnswer(r),pattern,id);
    assert.equal(Feedback.forAnswer({...r,question:{...r.question,prompt:'other'}}),null,id);
    assert.equal(Feedback.forAnswer({...r,input:r.question.answer}),null,id);
    assert.equal(Feedback.forAnswer(request(entry,0,'independent',input)),null,id);
  }
});
