'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const early=require(path.join(root,'stereo-course/textbook/assets/early-course.js'));
const bundle=JSON.parse(fs.readFileSync(path.join(root,'stereo-course/textbook/data/course.json'),'utf8'));
const bookId='atanasyan-2024-10-11';
const engine=require(path.join(root,'stereo-course/textbook/assets/engine.js'));
const {available}=engine.inspectBundle(bundle.catalog,bundle.lessons);
const groups=early.group(bundle.catalog,available);
assert.equal(groups.length,8);
const entries=groups.flatMap(g=>[...g.theory,...g.exercises]);
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length,'No duplicate lesson in the route');
for(let n=1;n<=22;n++)assert.ok(entries.some(e=>e.source.collection==='theory'&&Number(e.source.point)===n),'Missing theory point '+n);
for(let n=1;n<=176;n++)assert.ok(entries.some(e=>e.source.collection==='main'&&Number(e.source.exercise)===n),'Missing exercise '+n);
assert.equal(early.stageOf({bookId,collection:'main',exercise:'177'}),-1);
assert.equal(early.stageOf({bookId,collection:'theory',point:'23'}),-1);
assert.equal(early.geometry.skew(120),60);
assert.equal(early.geometry.skew(90),90);
assert.equal(early.geometry.projection(3,4).length,5);
assert.equal(early.geometry.projection(1,1).angle,45);
assert.equal(early.geometry.normal(0,1).perpendicular,false);
assert.equal(early.geometry.normal(0,0).perpendicular,true);
assert.equal(early.geometry.three(4,90).perpendicular,true);
assert.equal(early.geometry.three(4,89).perpendicular,false);
for(const n of [9,17,19,20,21,22])assert.ok(available.has('theory-'+String(n).padStart(3,'0')),'Missing lab entry '+n);
console.log('Early route:',entries.length,'cards, 22 points, 176 exercise numbers; geometry checks passed');

const data=require(path.join(root,'stereo-course/textbook/assets/early-practice-data.js'));
const practice=require(path.join(root,'stereo-course/textbook/assets/early-practice.js'));
const crypto=require('node:crypto'),migration=require('./early-route-migration.json'),{beforeEarlyRoute}=require('./early-route-migration.cjs');
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const {phoneHashes,beforePhone}=require('./early-route-migration.cjs');
assert.deepEqual(Object.keys(phoneHashes),['stereo-course/textbook/assets/style.css','stereo-course/textbook/index.html']);
for(const [name,row]of Object.entries(migration.files)){
 const bytes=fs.readFileSync(path.join(root,name));
 const reader=require('./reader-migration.json').files[name];
 if(Object.hasOwn(phoneHashes,name))assert.equal(digest(require('../seo-preservation.cjs').beforeMetadata(name,bytes)),phoneHashes[name],'exact current phone layout');
 assert.equal(digest(beforePhone(name,bytes)),reader?.after||row.afterSHA256);
 assert.equal(digest(require('./early-route-migration.cjs').beforeReader(name,bytes)),row.afterSHA256);
 assert.equal(digest(beforeEarlyRoute(name,bytes)),row.beforeSHA256);
 const corrupt=Buffer.concat([bytes,Buffer.from('UNREVIEWED')]);
 assert.equal(beforeEarlyRoute(name,corrupt),corrupt,'No projection of unknown runtime changes');
 assert.throws(()=>beforeEarlyRoute(name,bytes,()=>Buffer.from('CORRUPT')));
}
const {restorePublicNavigator}=require('../public-navigator-preservation.cjs');
const page='stereo-course/textbook/index.html',pageBytes=fs.readFileSync(path.join(root,page)),oldPage=beforeEarlyRoute(page,pageBytes);
assert.equal(digest(restorePublicNavigator(page,oldPage)),'9539a3f97374f41fd9caa49b6d25c4922096afd7d52d5010184f66536839fb3c','Historical exact HTML');
for(const bytes of [oldPage,pageBytes]){
 const altered=Buffer.concat([bytes,Buffer.from('UNREVIEWED')]);
 assert.deepEqual(restorePublicNavigator(page,altered),altered,'Unknown HTML is never normalized');
}
assert.equal(Object.keys(data.topics).length,22);
assert.ok(groups.every(g=>g.missing.length===0));
assert.equal(groups[0].theory.find(e=>Number(e.source.point)===2).id,'atanasyan2024-theory-002-notation');
assert.equal(groups[7].theory[0].id,'theory-022');
const tasks=Object.values(data.topics).flatMap(t=>t.tasks);
assert.equal(tasks.length,52);
const six=practice.sceneFor('cube-six');
const square=practice.sceneFor('cube-mid'),triangle=practice.sceneFor('tetra-mid');
function checkBoundary(scene,assignments,edges){
 const expected=[];
 for(const [i,[name,first,last]] of assignments.entries()){
  assert.deepEqual(scene.points[name],scene.points[first].map((x,j)=>(x+scene.points[last][j])/2),name+' is the stated midpoint');
  const [next,nextFirst,nextLast]=assignments[(i+1)%assignments.length];
  assert.ok(scene.faces.some(face=>[first,last,nextFirst,nextLast].every(label=>face.includes(label))),name+' '+next+' lies on one face');
  expected.push(name+' '+next);
 }
 assert.deepEqual(edges,expected,'Section sides form the boundary in order');
 if(scene.section)assert.deepEqual(scene.section,assignments.map(([name])=>name),'Section fill follows the same boundary');
}
checkBoundary(six,[['M','B','C'],['N','C','D'],['P','D','D1'],['Q','D1','A1'],['R','A1','B1'],['S','B','B1']],six.construction);
for(const name of ['M','N','P','Q','R','S'])assert.equal(six.points[name].reduce((a,b)=>a+b,0),3,'All six points lie in x+y+z=3');
checkBoundary(square,[['M1','A','A1'],['M2','B','B1'],['M3','C','C1'],['M4','D','D1']],square.special);
checkBoundary(triangle,[['M','D','A'],['N','D','B'],['P','D','C']],triangle.special);
const hidden=name=>{
 const scene=practice.sceneFor(name);
 return [...scene.edges,...(scene.construction||[])].filter(edge=>{
  const parts=scene.lineParts(...edge.split(' ').map(label=>scene.points[label]));
  return parts.some(part=>part.hidden&&part.end-part.start>1-1e-6);
 }).sort();
};
assert.deepEqual(hidden('cube'),['C D','D A','D D1'].sort());
assert.deepEqual(hidden('tetra'),['B C','C A','C D'].sort());
assert.deepEqual(hidden('cube-six'),['C D','D A','D D1','M N','N P','P Q'].sort());
assert.deepEqual(hidden('cube-mid'),['C D','D A','D D1','M3 M4','M4 M1'].sort());
assert.deepEqual(hidden('tetra-mid'),['B C','C A','C D','N P','P M'].sort());
assert.ok(hidden('cube-diagonal').includes('A D1'));
assert.ok(!hidden('cube-dihedral').includes('B C1'));
const cube=practice.sceneFor('cube');
const diagonal=cube.lineParts(cube.points.A,cube.points.C1);
assert.ok(diagonal.some(part=>part.hidden&&part.end-part.start>1-1e-6),'A space diagonal is hidden inside the cube');
// For y=z=1 the ray first reaches the silhouette at x=-29/75 and
// the line emerges at x=2. Check both orientations of the extended segment.
for(const [a,b,cuts] of [
 [[-1,1,1],[3,1,1],[23/150,3/4]],
 [[3,1,1],[-1,1,1],[1/4,127/150]]
]){
 const parts=cube.lineParts(a,b);
 assert.deepEqual(parts.map(part=>part.hidden),[false,true,false]);
 assert.equal(parts[0].start,0);
 assert.equal(parts[2].end,1);
 for(const [i,cut] of cuts.entries()){
  assert.ok(Math.abs(parts[i].end-cut)<1e-7,'Expected visibility transition at '+cut);
  assert.equal(parts[i].end,parts[i+1].start);
 }
}
const middle=practice.sceneFor('tetra-bm-bn');for(const [key,end] of [['M','D'],['N','C']])assert.deepEqual(middle.points[key],middle.points.B.map((v,i)=>(v+middle.points[end][i])/2));
for(const [name,angle,ratio] of [['triangle-6-8',null,3/4],['triangle-at-a30',30,Math.sqrt(3)],['triangle-at-b30',60,1/Math.sqrt(3)],['triangle-at-a60',60,1/Math.sqrt(3)]]){
 const t=practice.sceneFor(name),h=t.points.A[2],b=t.points.B[0];
 assert.ok(Math.abs(h/b-ratio)<1e-9,name+' true ratio');
 if(angle!==null)assert.ok(Math.abs(Math.atan2(b,h)*180/Math.PI-angle)<1e-9,name+' true angle at A');
}
assert.equal(Object.keys(data.supplements).length,15);
for(let n=166;n<=176;n++)assert.ok(data.supplements['ex-main-'+String(n).padStart(4,'0')]);
for(const id of Object.keys(data.supplements))assert.ok(available.has(id),'Supplement must refer to an available card: '+id);
let steps=0;
for(const t of [...tasks,...Object.values(data.supplements)]){
 assert.ok(t.steps.length>=2);
 if(t.scene!=='none')assert.ok(practice.sceneFor(t.scene));
 for(const s of t.steps){
  steps++;
  assert.ok(s.prompt&&s.hint&&s.why&&s.answers.length);
  assert.equal(practice.classify(s,'',engine).status,'empty');
  assert.notEqual(practice.classify(s,'-99999',engine).status,'correct');
  for(const value of s.answers)assert.equal(practice.classify(s,value,engine).status,'correct',t.title+': '+value);
  if(s.kind==='number')for(const value of s.answers)assert.ok(Number.isFinite(engine.numericAnswer(value.replace(/\s*(?:см²|°)$/u,''))),value);
 }
}
const proofTask=data.topics[1].tasks[0],initial=practice.initial(proofTask);
initial.rows[0].done=true;initial.rows[0].outcome='assisted';initial.rows[0].hint=true;
assert.equal(practice.restore(proofTask,JSON.stringify(initial)).rows[0].outcome,'assisted');
assert.equal(practice.classify(data.topics[1].tasks[0].steps[0],'АА₁',engine).status,'correct');
assert.equal(practice.classify(data.topics[1].tasks[0].steps[0],'АА₂',engine).status,'wrong');
console.log('Early practice:',tasks.length,'original tasks,',Object.keys(data.supplements).length,'source-specific workshops,',steps,'guided steps');
