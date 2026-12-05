'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const lessons=['algebra','geometry','models'].flatMap(name=>require('../ege-profil/part-two/content-'+name+'.js'));
const state=require('../ege-profil/part-two/state.js'),check=require('../ege-profil/start/checks.js');
const examMap=require('../ege-profil/exam-map.js');

test('all seven legacy topic groups retain six real method lessons with separate conditions',()=>{
 assert.equal(lessons.length,42);assert.equal(new Set(lessons.map(l=>l.id)).size,42);
 const ids=new Set();
 for(let n=14;n<=20;n++)assert.equal(lessons.filter(l=>l.exam===n).length,6,'section '+n);
 for(const l of lessons){
  assert.ok(l.title&&l.goal&&l.theory.length>=2,l.id);assert.equal(l.tasks.length,l.exam===14?8:6,l.id);
  assert.equal(new Set(l.tasks.map(t=>t.prompt)).size,l.tasks.length,'distinct conditions '+l.id);
  for(const t of l.tasks){
   assert.ok(!ids.has(t.id),t.id);ids.add(t.id);
   assert.ok(t.proof?.prompt&&t.proof.criteria.length>=2&&t.solution.length>=2,t.id);
   if(t.equationAnswer){assert.equal(t.hints.length,2,t.id);assert.equal(t.steps.length+t.final.length,0,t.id);}
   else assert.ok(t.steps.length>=2&&t.final.length,t.id);
  }
 }
 assert.equal(ids.size,264);
});

test('all actual answer aliases can be entered, empty answers cannot pass',()=>{
 for(const l of lessons)for(const t of l.tasks)for(const q of [...t.steps,...t.final]){
  assert.ok(q.answers.length,t.id);
  for(const a of q.answers)assert.ok(state.matches(q.answers,String(a),check),t.id+': '+a);
  assert.equal(state.matches(q.answers,'',check),false,t.id);
  assert.equal(state.matches(q.answers,'   ',check),false,t.id);
 }
});

test('prior START curriculum, foundational bridges and published collections remain available',()=>{
 const original=['geometry','stereo','algebra','probability','equations','functions','applied','finance','readiness'].flatMap(n=>require('../ege-profil/start/'+n+'-data.js'));
 assert.equal(original.length,81);assert.equal(original.reduce((s,l)=>s+l.tasks.length,0),486);
 for(let n=1;n<=13;n++)assert.ok(original.some(l=>l.position===n),'legacy START group '+n);
 for(const f of ['ege-profil/trigonometry/index.html','ege-profil/circle/index.html','ege-profil/atanasyan-10-11/index.html','ege-profil/trainers/stereo/index.html','ege-profil/trainers/inequalities.html','ege-profil/trainers/parameters-18/index.html','ege-profil/exam/full-exam.html'])assert.ok(fs.existsSync(path.join(root,f)),f);
});

test('all prior-resource links exist and primary lesson links resolve to actual IDs',()=>{
 const original=['geometry','stereo','algebra','probability','equations','functions','applied','finance','readiness'].flatMap(n=>require('../ege-profil/start/'+n+'-data.js'));
 const oldIds=new Set(original.map(l=>l.id));
 for(const l of lessons)for(const link of l.prerequisites){
  const url=new URL(link.href,'https://mathexam.space');assert.equal(url.origin,'https://mathexam.space');
  let file=path.join(root,url.pathname);if(file.endsWith('/'))file+='index.html';assert.ok(fs.existsSync(file),l.id+' -> '+link.href);
  if(url.pathname.startsWith('/ege-profil/start/')&&url.hash.startsWith('#lesson/'))assert.ok(oldIds.has(url.hash.slice(8)),link.href);
 }
});

test('entrance exposes nineteen official routes, extra topics and original courses without hidden disclosure',()=>{
 const dom=new JSDOM(fs.readFileSync(path.join(root,'ege-profil/index.html'),'utf8'));const d=dom.window.document;
 for(const entry of [...examMap.entries,...examMap.extras]){
  const href=entry.source+'/index.html'+examMap.hash(entry);
  const link=d.querySelector('#profile-2027 a[href="'+href+'"]');assert.ok(link,href);assert.equal(link.closest('details:not([open])'),null,href);
 }
 assert.ok(d.querySelector('#legacy-course[open]'));assert.ok(d.querySelector('a[href="trigonometry/index.html"]'));assert.ok(d.querySelector('a[href="atanasyan-10-11/index.html"]'));
 assert.ok(d.querySelector('a[href="/"]'));dom.window.close();
});

test('task SVGs are self-contained and accessible, with no executable or external payloads',()=>{
 for(const l of lessons)for(const t of l.tasks)if(t.diagram){const dom=new JSDOM(t.diagram),svg=dom.window.document.querySelector('svg');assert.ok(svg?.getAttribute('viewBox'),t.id);assert.ok(svg.getAttribute('aria-label')||svg.querySelector('title'),t.id);assert.equal(svg.querySelector('script,foreignObject,image'),null,t.id);assert.ok(!/NaN|Infinity|undefined/.test(t.diagram),t.id);dom.window.close();}
});

test('new course is an explicit public sitemap hub',()=>{
 const config=JSON.parse(fs.readFileSync(path.join(root,'tools/seo-public-pages.json'),'utf8'));
 assert.ok(config.seed_paths.includes('/ege-profil/part-two/'));
});


async function courseDOM(hash = 'map') {
 const folder=path.join(root,'ege-profil/part-two');
 const dom=new JSDOM(fs.readFileSync(path.join(folder,'index.html'),'utf8'),{url:'https://mathexam.space/ege-profil/part-two/#'+hash,runScripts:'outside-only'});
 const w=dom.window;w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const script of w.document.querySelectorAll('script[src]')){
  const src=script.getAttribute('src').split('?')[0];if(src.startsWith('/assets/'))continue;
  w.eval(fs.readFileSync(path.resolve(folder,src),'utf8'));
 }
 await w.ProfilePartTwoApp.render();
 return dom;
}

test('all six altitude drawings mark the given and constructed right angles on their actual rays',async()=>{
 const dom=await courseDOM(),w=dom.window;
 const near=(a,b)=>assert.ok(Math.abs(a-b)<0.015,a+' differs from '+b);
 try{
  for(let i=1;i<=6;i++){
   w.history.replaceState({},'','#task/p2-18-altitude-'+i+'/'+(i<=3?'guided':'independent'));
   await w.ProfilePartTwoApp.render();
   const svg=w.document.querySelector('.diagram svg'),vertices={};
   for(const label of svg.querySelectorAll('circle + text')){
    const dot=label.previousElementSibling;
    vertices[label.textContent]=[+dot.getAttribute('cx'),+dot.getAttribute('cy')];
   }
   assert.deepEqual([...svg.querySelectorAll('[data-right-angle]')].map(e=>e.dataset.rightAngle),['BAC','AHB']);
   for(const mark of svg.querySelectorAll('polyline[data-right-angle]')){
    const [start,vertex,end]=Array.from(mark.dataset.rightAngle,l=>vertices[l]);
    const points=mark.getAttribute('points').split(' ').map(pair=>pair.split(',').map(Number));
    const [u,v]=[points[0],points[2]].map(([x,y])=>[x-vertex[0],y-vertex[1]]);
    for(const [offset,toward] of [[u,start],[v,end]]){
     const ray=[toward[0]-vertex[0],toward[1]-vertex[1]],length=Math.hypot(...ray);
     assert.ok(11<length);
     near(Math.hypot(...offset),11);
     near((offset[0]*ray[0]+offset[1]*ray[1])/length,11);
     near((offset[0]*ray[1]-offset[1]*ray[0])/length,0);
    }
    near((u[0]*v[0]+u[1]*v[1])/11,0);
    near(points[1][0],vertex[0]+u[0]+v[0]);near(points[1][1],vertex[1]+u[1]+v[1]);
   }
   assert.match(svg.getAttribute('aria-label'),/BAC и AHB/);
  }
  w.history.replaceState({},'','#task/p2-18-similarity-1/guided');
  await w.ProfilePartTwoApp.render();
  assert.equal(w.document.querySelectorAll('.diagram [data-right-angle="AHB"]').length,0);
 }finally{w.close();}
});

test('altitude first move matches vertices and rays, keeps the first choice and stays out of independent work',async()=>{
 const id='p2-18-altitude-1',dom=await courseDOM('task/'+id+'/guided'),w=dom.window,d=w.document;
 const store=w.ProfilePartTwoApp.store,section=()=>d.querySelector('#altitude-first-move');
 async function choose(index){
  section().querySelectorAll('button')[index].click();
  await store.flush();await Promise.resolve();
 }
 try{
  await choose(0);
  assert.match(section().textContent,/Одной пары прямых углов мало/);
  assert.equal(store.read(id).altitudeOpening.first,0);
  assert.equal(store.read(id).altitudeOpening.stage,0);
  await choose(1);
  assert.equal(d.querySelectorAll('svg [data-altitude-triangle]').length,2);
  assert.match(section().textContent,/порядке назвать вершины/);
  await choose(0);
  assert.match(section().textContent,/вершина B соответствовала бы C/);
  await choose(2);
  assert.match(section().textContent,/Какая пропорция/);
  await choose(1);assert.match(section().textContent,/разные места/);
  await choose(0);
  assert.match(section().textContent,/AH² = BH·HC/);
  await w.ProfilePartTwoApp.render();
  const record=store.read(id);
  assert.equal(record.altitudeOpening.stage,3);assert.equal(record.altitudeOpening.first,0);
  assert.equal(record.attemptCount,0);assert.equal(record.completed,false);assert.equal(record.helped,true);
  assert.equal(section().querySelectorAll('button').length,0);
  w.history.replaceState({},'','#task/p2-18-altitude-4/independent');await w.ProfilePartTwoApp.render();
  assert.equal(section(),null);assert.equal(d.querySelectorAll('[data-altitude-triangle]').length,0);
  assert.equal(store.read('p2-18-altitude-4').altitudeOpening,undefined);
  assert.equal(store.read('p2-18-altitude-4').helped,false);
 }finally{w.close();}
});

test('projection opening separates the projected endpoints, the construction and the theorem',async()=>{
 const dom=await courseDOM('task/p2-15-projection-1/guided'),w=dom.window,d=w.document,app=w.ProfilePartTwoApp;
 const exercise=()=>d.querySelector('#projection-first-move');
 async function choose(index){
  exercise().querySelectorAll('button')[index].click();await app.store.flush();await Promise.resolve();
 }
 try{
  for(let i=1;i<=6;i++){
   const id='p2-15-projection-'+i;
   w.history.replaceState({},'','#task/'+id+'/guided');await app.render();
   assert.match(exercise().textContent,/точку проецируется S/);
   await choose(0);assert.match(exercise().textContent,/перпендикуляр из S/);
   await choose(1);await choose(2);
   assert.equal(d.querySelectorAll('[data-opening-projection]').length,0);
   await choose(0);
   const svg=d.querySelector('.diagram svg'),line=svg.querySelector('line[data-opening-projection="AK"]');
   const endpoints={};
   for(const label of svg.querySelectorAll('circle + text'))endpoints[label.textContent]=label.previousElementSibling;
   assert.equal(+line.getAttribute('x1'),+endpoints.A.getAttribute('cx'));
   assert.equal(+line.getAttribute('y1'),+endpoints.A.getAttribute('cy'));
   assert.equal(+line.getAttribute('x2'),+endpoints.K.getAttribute('cx'));
   assert.equal(+line.getAttribute('y2'),+endpoints.K.getAttribute('cy'));
   await choose(2);assert.match(exercise().textContent,/построение K/);
   await choose(1);await choose(0);assert.match(exercise().textContent,/могут образовывать любой угол/);
   await choose(2);await app.render();
   const r=app.store.read(id);
   assert.match(exercise().textContent,/AK ⟂ BC по построению/);
   assert.equal(r.projectionOpening.first,0);assert.equal(r.projectionOpening.stage,5);
   assert.equal(r.helped,true);assert.equal(r.completed,false);assert.equal(r.attemptCount,0);
  }
  w.history.replaceState({},'','#task/p2-15-projection-4/independent');await app.render();
  assert.equal(exercise(),null);assert.equal(d.querySelector('[data-opening-projection]'),null);
 }finally{w.close();}
});

test('second-part home links written finance and keeps numerical preparation and extra optimization',async()=>{
 const dom=await courseDOM(),d=dom.window.document;
 for(const number of [13,14,15,17,18,19])assert.ok(d.querySelector('a[href="#fipi/2027/'+number+'"]'),'official '+number);
 const finance=d.querySelector('a[href="/ege-profil/start/#fipi/2027/16"]');assert.ok(finance);
 const written=finance.closest('.card').querySelector('a[href="#fipi/2027/16"]');
 assert.ok(written);
 assert.match(written.closest('.card').textContent,/18 условий с письменным решением/);
 assert.match(written.closest('.card').textContent,/запишите полное обоснование/);
 const domFinance=await courseDOM('fipi/2027/16'), financeDocument=domFinance.window.document;
 assert.equal(financeDocument.querySelectorAll('.grid .card a[href^="#lesson/h12-"]').length,3);
 assert.match(financeDocument.querySelector('#main').textContent,/16 тем и 96 числовых упражнений/);
 domFinance.window.close();
 assert.ok(d.querySelector('a[href="#topic/optimization"]'));
 assert.equal(d.querySelectorAll('.grid .card').length,8);
 assert.match(d.querySelector('#main').textContent,/39 тем, включая финансовые задачи №16/);
 assert.equal(d.querySelector('#main .stats .tag').textContent,'246 условий');
 dom.window.close();
});

test('written finance progress leaves the original 42 lessons and their results separate',async()=>{
 const dom=await courseDOM('progress'),w=dom.window,d=w.document;
 try{
  const {store,financeLessons}=w.ProfilePartTwoApp;
  const original=lessons[0].tasks[3],written=financeLessons[0].tasks;
  const save=(task,mode)=>store.attempt(task.id,{kind:'final',answers:task.final.map(field=>field.answers[0]),correct:true,mode,independentEligible:mode==='independent'});
  await save(original,'independent');
  await save(written[3],'independent');
  await save(written[0],'guided');
  await w.ProfilePartTwoApp.render();
  const originalStats=d.querySelector('#main > .stats');
  assert.match(originalStats.textContent,/264 условий/);
  assert.match(originalStats.textContent,/Самостоятельные ответы: 1/);
  assert.match(originalStats.textContent,/С опорой: 0/);
  assert.equal(d.querySelectorAll('.table-wrap tbody tr').length,42);
  const financeProgress=d.querySelector('[aria-labelledby="finance-progress-title"]');
  assert.match(financeProgress.textContent,/18 условий/);
  assert.match(financeProgress.textContent,/Самостоятельные ответы: 1/);
  assert.match(financeProgress.textContent,/С опорой: 1/);
  assert.ok(financeProgress.querySelector('a[href="#fipi/2027/16"]'));
 }finally{w.close();}
});

test('legacy second-part routes retain their topics and show current labels without renumbering lessons',async()=>{
 const cases=[[14,13,'Уравнения'],[15,14,'Стереометрия'],[16,15,'Неравенства'],[17,null,'Моделирование'],[18,17,'Планиметрия'],[19,18,'параметром'],[20,19,'Числа']];
 for(const [legacy,official,title]of cases){
  const dom=await courseDOM('exam/'+legacy),w=dom.window,d=w.document;
  assert.match(d.querySelector('h1').textContent,new RegExp(title));
  const label=d.querySelector('#main > .eyebrow').textContent;
  if(official)assert.match(label,new RegExp('№\\s*'+official+'$'));else assert.match(label,/Дополнительная тема/);
  // The stereometry learning map has prerequisite cross-links as well as
  // one primary lesson entry per route. Check those entries individually;
  // the deliberate learning order differs from the legacy bank order.
  const routeIds=()=>{
   if(legacy!==15)return [...d.querySelectorAll('.grid .card a[href^="#lesson/"]')].map(a=>a.hash.slice(8));
   const cards=[...d.querySelectorAll('#stereo-route-map [data-stereo-route]')];
   return cards.map(card=>{
    const primary=card.querySelector('.actions > a:first-child');
    assert.ok(primary,'each route must have a primary lesson entry');
    assert.equal(primary.getAttribute('href'),'#lesson/'+card.dataset.stereoRoute);
    return primary.hash.slice(8);
   });
  };
  const actual=routeIds();
  const expected=lessons.filter(l=>l.exam===legacy).map(l=>l.id);
  if(legacy===15){
   assert.deepEqual([...actual].sort(),[...expected].sort(),'all original lessons exactly once');
   assert.deepEqual(actual,['p2-15-projection','p2-15-line-plane','p2-15-dihedral','p2-15-section-volume','p2-15-distance','p2-15-coordinate-angle']);
  }else assert.deepEqual(actual,expected);
  const canonical=official?'fipi/2027/'+official:'topic/optimization';
  w.history.replaceState({},'','#'+canonical);await w.ProfilePartTwoApp.render();
  assert.match(d.querySelector('h1').textContent,new RegExp(title));
  assert.deepEqual(routeIds(),actual);
  dom.window.close();
 }
});


test('optimal choice: all 48 author tasks have feasible verified optima and valid repair routes',()=>{
 const oc=require('../ege-profil/part-two/optimal-choice.js');
 const ids=new Set(oc.stations.map(s=>s.id));
 assert.equal(ids.size,8);assert.equal(oc.stations.reduce((n,s)=>n+s.tasks.length,0),48);
 const prompts=new Set();
 for(const s of oc.stations){
  for(const dep of s.prereq)assert.ok(ids.has(dep),dep);
  for(const t of s.tasks){
   assert.ok(!prompts.has(t.prompt),'duplicate prompt');prompts.add(t.prompt);
   const a=t.fields.map(f=>f.answer),p=t.params;
   assert.ok(t.hint&&t.proof&&a.every(Number.isFinite)&&t.fields.every(f=>ids.has(f.repair)));
   if(t.kind==='model'){assert.deepEqual(a,[p.a*p.x*p.x+p.b*p.y*p.y,p.x+p.y,+(p.a*p.x*p.x+p.b*p.y*p.y<=p.B)]);}
   if(t.kind==='fixed'||t.kind==='integer'){
    const [x,y,C]=a;assert.equal(x+y,p.S);assert.ok(x>=0&&y>=0&&(p.cap==null||x<=p.cap));assert.equal(C,p.a*x*x+p.b*y*y);
    const candidates=t.kind==='integer'?Array.from({length:p.S+1},(_,i)=>i):[0,p.S,p.b*p.S/(p.a+p.b),p.cap].filter(v=>v!=null&&v>=0&&v<=p.S&&(p.cap==null||v<=p.cap));
    for(const v of candidates)assert.ok(p.a*v*v+p.b*(p.S-v)**2>=C-1e-8);
   }
   if(t.kind==='budget'){const [x,y,S]=a;assert.equal(x+y,S);assert.equal(p.a*x*x+p.b*y*y,p.B);assert.ok(Math.abs(S-Math.sqrt(p.B*(p.a+p.b)/(p.a*p.b)))<1e-8);}
   if(t.kind==='linear'){const [x,y,S]=a;assert.equal(x,p.cap);assert.equal(x+y,S);assert.equal(p.a*x+p.b*y,p.B);assert.ok(p.b>p.a);assert.ok(Math.abs(S-(p.B+(p.b-p.a)*p.cap)/p.b)<1e-8);}
   if(t.kind==='capBudget'){
    const [x,y,S]=a;
    assert.equal(x,p.cap);assert.equal(x+y,S);assert.equal(p.a*x*x+p.b*y*y,p.B);
    assert.ok(p.a*x<p.b*y);assert.ok(p.b*S/(p.a+p.b)>p.cap);
    const printedNumbers=(t.hint.match(/\d+(?:[.,]\d+)?/g)||[]).map(Number);
    assert.ok(!printedNumbers.includes(S),'the opening hint must leave the maximum for the learner to derive');
   }
   if(t.kind==='integerBudget'){const [S,x,y,C]=a;assert.equal(x+y,S);assert.equal(C,p.a*x*x+p.b*y*y);assert.ok(C<=p.B);assert.equal(S,Math.floor(Math.sqrt(p.B*(p.a+p.b)/(p.a*p.b))+1e-10));for(let v=0;v<=S;v++)assert.ok(p.a*v*v+p.b*(S-v)**2>=C);}
   if(t.kind==='payoff'){const [price,x,P]=a;assert.equal(P*p.n,p.I);assert.equal(price*x-p.a*x*x-p.b*x-p.c,P);assert.equal(price,p.b+2*p.a*x);}
   if(t.kind==='timing'){const [best,n]=a;assert.equal(n,p.T-best);for(let v=1;v<=p.T;v++)if(v!==best)assert.ok(v*v*p.q**(p.T-v)<best*best*p.q**(p.T-best));}
  }
 }
});
test('optimal choice: three entrances, linked map, honest progress, saved proof and repair',async()=>{
 for(const hash of ['map','fipi/2027/16','topic/optimization']){
  const dom=await courseDOM(hash);assert.ok(dom.window.document.querySelector('#main a[href="#topic/optimal-choice"]'),hash);dom.window.close();
 }
 const dom=await courseDOM('topic/optimal-choice'),w=dom.window,d=w.document;
 const oc=w.ProfileOptimalChoice;
 assert.equal(d.querySelectorAll('.oc-map .task-link').length,8);
 const go=async hash=>{w.location.hash=hash;await w.ProfilePartTwoApp.render();};
 await go(oc.href('fixed',1));
 assert.ok(d.querySelector('#oc-form'));assert.equal(d.querySelector('#oc-help').textContent,'');
 const inputs=[...d.querySelectorAll('[data-oc-field]')];const t=oc.stations.find(s=>s.id==='fixed').tasks[1];
 inputs.forEach((el,j)=>el.value=String(t.fields[j].answer));
 d.querySelector('#oc-proof').value='Модель и доказательство записаны отдельно';
 d.querySelector('#oc-form').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));
 assert.match(d.querySelector('#oc-feedback').textContent,/Первая самостоятельная попытка/);
 await go(oc.href('fixed'));assert.match(d.querySelector('#main').textContent,/самостоятельно/);
 await go(oc.href('fixed',1));assert.equal(d.querySelector('#oc-proof').value,'Модель и доказательство записаны отдельно');
 await go(oc.href('fixed',2));
 d.querySelector('#oc-hint').click();
 const inputs2=[...d.querySelectorAll('[data-oc-field]')];inputs2.forEach(el=>el.value='0');
 d.querySelector('#oc-form').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));
 assert.ok(d.querySelector('#oc-feedback a[href^="#topic/optimal-choice/"]'));
 const t2=oc.stations.find(s=>s.id==='fixed').tasks[2];inputs2.forEach((el,j)=>el.value=String(t2.fields[j].answer));
 d.querySelector('#oc-form').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));
 assert.match(d.querySelector('#oc-feedback').textContent,/с опорой или после исправления/);
 const data=JSON.parse(w.localStorage.getItem('mathexam:profile-optimal-choice:v1'));
 assert.equal(data['fixed-2'].first,true);assert.equal(data['fixed-3'].first,false);assert.equal(data['fixed-3'].correct,true);
 await go(oc.route);assert.match(d.querySelector('#main').textContent,/1 из 8 станций с завершённой числовой частью/);
 dom.window.close();
});

test('optimal choice: first move and lab count as support; fresh conditions remain available',async()=>{
 const dom=await courseDOM('topic/optimal-choice/fixed/4'),w=dom.window,d=w.document,oc=w.ProfileOptimalChoice;
 try{
  const t=oc.stations.find(s=>s.id==='fixed').tasks[3];
  const move=d.querySelector('#oc-firstmove');assert.ok(move);move.open=true;
  move.querySelector('[data-oc-move="1"]').click();
  assert.match(move.querySelector('#oc-move-note').textContent,/Верно/);
  const lab=d.querySelector('#oc-lab');assert.ok(lab);lab.open=true;
  const range=lab.querySelector('input[type=range]');range.value='100';range.dispatchEvent(new w.Event('input',{bubbles:true}));assert.match(lab.querySelector('#oc-lab-out').textContent,/затраты/);
  [...d.querySelectorAll('[data-oc-field]')].forEach((el,j)=>el.value=String(t.fields[j].answer));
  d.querySelector('#oc-form').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));
  const r=JSON.parse(w.localStorage.getItem('mathexam:profile-optimal-choice:v1'))['fixed-4'];
  assert.equal(r.first,false);assert.equal(r.help,true);assert.equal(r.correct,true);
  assert.ok(d.querySelector('#oc-feedback a[href="#topic/optimal-choice/fixed/2"]'));
 }finally{w.close();}
});
