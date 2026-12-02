'use strict';
// Cross-entry and backwards-bookmark contract for the isolated year-course release.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
function course(text) {
  const window = {};
  vm.runInNewContext(text, {window});
  return window.MakarychevCourse;
}
const current = course(read('school/makarychev8/data.js'));
const map = JSON.parse(read('school/makarychev8/source-map.json'));
assert.equal(current.edition, 'makarychev8-2024');
assert.equal(map.source.isbnElectronic, '978-5-09-116445-9');
assert.equal(current.lessons.length, 51);
const covered = new Set();
for (const [first,last] of current.completedSourceRanges)
  for(let n=first;n<=last;n++) covered.add(n);
for(let n=1;n<=1062;n++) assert(covered.has(n), 'chapter I–IV coverage '+n);
const original = new Set(current.lessons.flatMap(l=>l.tasks).filter(t=>t.source.type==='textbook').map(t=>Number(/№\s*(\d+)/.exec(t.source.reference)?.[1])));
for(const n of covered) assert(original.has(n), 'claimed coverage without textbook card '+n);
if(!covered.has(1076)) {
  assert(!original.has(1076), 'author alternative must not be a textbook exercise');
  for(const item of current.sourceAlternatives.filter(a=>a.number===1076)) {
    const t=current.lessons.find(l=>l.id===item.lessonId).tasks.find(t=>t.id===item.taskId);
    assert.equal(t.source.type,'authored');
    assert.equal(t.source.correspondence,'author-alternative');
    assert.equal(t.source.originalNumber,1076);
  }
  assert.equal(current.sourceAlternatives.filter(a=>a.number===1076).length,2);
}
const solo = read('school/makarychev8/index.html');
const board = read('trainers/makarychev8.html');
function refs(html, url) {
  return [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>new URL(m[1],url));
}
const a=refs(solo,'https://mathexam.space/school/makarychev8/');
const b=refs(board,'https://mathexam.space/trainers/makarychev8.html');
for(const p of ['style.css','task-graphs.js','check.js','models.js','data.js','app.js','../peterson6/math.js']){
  const route=new URL(p,'https://mathexam.space/school/makarychev8/').pathname;
  const x=a.filter(u=>u.pathname===route), y=b.filter(u=>u.pathname===route);
  assert.equal(x.length,1,route+' personal');assert.equal(y.length,1,route+' board');
  assert.equal(x[0].href,y[0].href,route+' inconsistent board/course cache version');
  assert(x[0].searchParams.get('v'),route+' unversioned');
}
assert.match(board,/data-course-board="makarychev8"/);
assert(b.some(u=>u.pathname==='/trainers/board-bridge.js'));
assert(b.some(u=>u.pathname==='/school/makarychev8/board.js'));
const entry=JSON.parse(read('trainers/board-compat.json')).trainers.find(t=>t.trainerId==='makarychev8');
assert(entry);assert.equal(entry.file,'trainers/makarychev8.html');
assert.equal(entry.boardCompatibility,'board-mirror');assert.equal(entry.supportsBoardMirror,true);
assert.equal(entry.allowLegacyHtml,false);assert.equal(entry.stateSchemaVersion,1);
let count=0;
const base=process.env.M8_BASE_SHA;
if(base){
  assert.match(base,/^[a-f0-9]{40}$/);
  const previous=course(execFileSync('git',['show',base+':school/makarychev8/data.js'],{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}));
  assert.equal(previous.edition,current.edition);
  for(const old of previous.lessons){
    const now=current.lessons.find(l=>l.id===old.id);
    assert(now, 'missing previous lesson '+old.id);
    assert.equal(now.order,old.order);
    for(let i=0;i<old.tasks.length;i++){
      assert.equal(now.tasks[i]?.id,old.tasks[i].id,'changed old bookmark #lesson/'+old.id+'/'+i);
      count++;
    }
  }
  const oldRegistry=JSON.parse(execFileSync('git',['show',base+':trainers/board-compat.json'],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024}));
  assert.deepEqual(entry,oldRegistry.trainers.find(t=>t.trainerId==='makarychev8'),'existing registry entry must remain unchanged');
}
console.log('M8_RELEASE_BOUNDARY_OK: source coverage, authorship, paired assets, board manifest; previous stable task positions checked: '+count);
