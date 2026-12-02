'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const ROOT=resolve(__dirname,'../..');
const dir=resolve(ROOT,'geometry-course/textbook');
const read=f=>JSON.parse(readFileSync(resolve(dir,f),'utf8'));
const engine=require(resolve(dir,'assets/engine.js'));
const viewer=require(resolve(dir,'assets/planar-viewer.js'));
const additional=require(resolve(dir,'assets/additional-lessons.js'));
const {plan}=require(resolve(dir,'assets/grade-routes.js'));
require(resolve(ROOT,'assets/geometry-step-views.js'));
function fixture(){
 let bundle=read('data/course.json');
 for(const f of additional.unitFiles){
  bundle=additional.append(bundle,read('data/'+f.split('/').at(-1)));
 }
 bundle=global.GeometryStepViews.prepare(bundle);
 const checked=engine.inspectBundle(bundle.catalog,bundle.lessons,{sceneViewer:viewer});
 return {bundle,checked};
}
test('route agrees with the verified edition and covers every source number once',()=>{
 const {bundle,checked}=fixture();
 assert.deepEqual(checked.issues,[]);
 assert.equal(checked.available.size,1516);
 const routes=plan(bundle,checked.available);
 assert.deepEqual(routes.map(r=>[r.grade,r.exerciseRange,r.theoryRange,r.availableExercises,r.availableTheory]),[
  [7,[1,461],[1,45],461,45],[8,[462,925],[46,83],464,38]
 ]);
 assert.deepEqual(routes.map(r=>r.chapters.map(c=>c.roman)),[['I','II','III','IV','V'],['VI','VII','VIII','IX']]);
 for(const route of routes){
  const chapters=route.chapters;
  const tasks=chapters.flatMap(c=>c.paragraphs.flatMap(p=>p.tasks).concat(c.additional)).concat(route.advanced);
  assert.deepEqual(tasks.map(g=>g.number),Array.from({length:route.exerciseCount},(_,i)=>route.exerciseRange[0]+i));
  const points=chapters.flatMap(c=>c.paragraphs.flatMap(p=>p.theory));
  assert.deepEqual(points.map(g=>g.number),Array.from({length:route.theoryCount},(_,i)=>route.theoryRange[0]+i));
  const reviews=chapters.flatMap(c=>c.review);
  assert.equal(reviews.length,route.grade===7?117:71);
  assert(reviews.every(x=>x.complete));
  const links=tasks.concat(points,reviews).flatMap(g=>g.cards);
  assert.equal(new Set(links.map(x=>x.id)).size,links.length);
  assert(links.every(x=>checked.available.has(x.id)));
 }
 assert.equal(routes[0].advanced.length,49);
 assert.equal(routes[1].advanced.length,102);
});
test('missing and partial source groups remain visible and are not counted as complete',()=>{
 const {bundle,checked}=fixture();
 const copy=new Map(checked.available);
 const original=plan(bundle,copy);
 const multi=original[0].chapters.flatMap(c=>c.tasks).find(g=>g.cards.length>1);
 copy.delete(multi.cards[0].id);
 copy.delete('atanasyan-7-9-main-925-part-1');
 copy.delete('atanasyan-7-9-theory-1-part-1');
 const next=plan(bundle,copy);
 const altered=next[0].chapters.flatMap(c=>c.tasks).find(g=>g.number===multi.number);
 assert(!altered.complete);
 assert.equal(altered.cards.length,multi.cards.length-1);
 assert.equal(next[0].availableExercises,460);
 assert.equal(next[0].availableTheory,44);
 assert.equal(next[1].availableExercises,463);
 assert.equal(next[1].advanced.at(-1).complete,false);
});
test('personal and board wrappers load the same presentation correction',()=>{
 const personal=readFileSync(resolve(dir,'index.html'),'utf8');
 const board=readFileSync(resolve(ROOT,'trainers/atanasyan-grade7.html'),'utf8');
 for(const s of [personal,board])assert(s.includes('/assets/geometry-step-views.js'));
 const session=readFileSync(resolve(dir,'assets/grade7-board-session.js'),'utf8');
 assert(session.includes('root.GeometryStepViews.prepare(bundle)'));
 const {checked}=fixture();
 const thales=checked.available.get('atanasyan-7-9-main-488-part-1');
 assert.equal(thales.visualization.model.views.neutral.label,'Условие');
});
