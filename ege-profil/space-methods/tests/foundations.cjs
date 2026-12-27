'use strict';
// Run with node --test ege-profil/space-methods/tests/foundations.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const state = require('../../part-two/state.js');
const checker = require('../../start/checks.js');
const lessons = require('../../part-two/content-geometry.js').filter(lesson=>lesson.exam===15);
const tasks = lessons.flatMap(lesson=>lesson.tasks.map(t=>({...t,...globalThis.ProfileSpatialView(t)})));

function expected({kind,u,v,h,m,n,a}){
  const k=m/n, b=Math.hypot(u,v), z=u*v/b;
  switch(kind){
    case 'projection': return [b,z,h*h+z*z,Math.hypot(h,z)];
    case 'line-plane': return [u*u+v*v,Math.hypot(b,h),h,h/Math.hypot(b,h)];
    case 'dihedral': return [a/2,90,h/(a/2),h/(a/2)];
    case 'distance': {
      const d=1/Math.hypot(1/u,1/v,1/h), N=u*v*h;
      return [N,(N/d)**2,N,d];
    }
    case 'section': return [u*v/2,u*v*h/6,k**3,(u*k)*(v*k)/2,u*v*h/6*(1-k**3)];
    case 'coordinate-angle': return [h*h,u*u+h*h,v*v+h*h,h*h/Math.hypot(u,h)/Math.hypot(v,h)];
    default: throw Error('Unknown geometry family '+kind);
  }
}
test('Six families, original task IDs and a three-part proof before arithmetic',()=>{
  assert.equal(lessons.length,6);
  assert.equal(new Set(tasks.map(t=>t.id)).size,36);
  for(const lesson of lessons){
    assert.equal(lesson.tasks.length,6);
    lesson.tasks.forEach((task,i)=>assert.equal(task.id,lesson.id+'-'+(i+1)));
  }
  for(const t of tasks){
    assert.ok(t.constructionTitle&&t.proofPlan,t.id);
    assert.equal(t.construction.length,3,t.id);
    assert.equal(t.steps.length,3,t.id);
    for(const q of t.construction){
      assert.ok(q.prompt&&q.why,t.id);
      assert.equal(q.choices.length,new Set(q.choices).size,t.id);
      assert.ok(q.answer>=0&&q.answer<q.choices.length,t.id);
      assert.equal(q.errors[q.answer],'',t.id);
      assert.equal(new Set(q.errors).size,q.choices.length,t.id);
      q.choices.forEach((_,i)=>{if(i!==q.answer)assert.ok(q.errors[i]?.length>20,t.id)});
    }
    const diagrams=t.construction.map(q=>q.figure).concat(t.solutionFigures,t.calculationFigures||[]);
    for(const figure of diagrams){
      assert.match(figure.diagram,/<svg .*role="img"/,t.id);
      assert.doesNotMatch(figure.diagram,/undefined|NaN|Infinity/,t.id);
      assert.ok(figure.caption,t.id);
    }
    if(t.meta.kind==='projection'){
      for(const q of t.construction)assert.doesNotMatch(q.figure.diagram,/data-right-angle="SKC"/);
      assert.match(t.solutionFigures[0].diagram,/data-right-angle="SKC"/);
    }
  }
});
test('Every numerical step and final field agrees with the dimensions',()=>{
  let count=0;
  for(const t of tasks){
    const fields=[...t.steps,...t.final],values=expected(t.meta);
    assert.equal(fields.length,values.length,t.id);
    fields.forEach((field,i)=>{
      const actual=checker.number(field.answers[0]);
      assert.ok(Math.abs(actual-values[i])<1e-8,t.id+' field '+i);
      assert.equal(state.matches(field.answers,field.answers[0],checker),true,t.id);
      assert.equal(state.matches(field.answers,String(actual+1),checker),false,t.id);
      count++;
    });
  }
  assert.equal(count,150);
});
test('Proof progress neither replaces earlier drafts nor earns independent credit',async()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const store=state.create(storage);
  for(const t of tasks){
    const oldDraft={final:['9'],steps:['5','1/2'],proof:'Свой довод'};
    await store.patch(t.id,r=>{r.drafts=oldDraft;r.solvedSteps=[0];r.helped=true});
    assert.equal(store.read(t.id).constructionStep,undefined);
    for(let i=1;i<=3;i++){
      await store.patch(t.id,r=>{r.constructionStep=i});
      const saved=state.create(storage).read(t.id);
      assert.deepEqual(saved.drafts,oldDraft,t.id);
      assert.deepEqual(saved.solvedSteps,[0],t.id);
      assert.equal(saved.constructionStep,i,t.id);
      assert.equal(saved.completed,false,t.id);
      assert.equal(saved.independent,false,t.id);
    }
  }
});
