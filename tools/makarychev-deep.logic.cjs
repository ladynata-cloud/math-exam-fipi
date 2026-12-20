'use strict';
// State and content regression. Real layout is tested separately in Chromium.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','school','makarychev-deep');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
let clock=1789070000000;
const nodes={},storage={};
function node(sel){
 return nodes[sel]??={value:'',focus(){},scrollIntoView(){},getBoundingClientRect:()=>({bottom:0,top:0}),
  showModal(){this.open=true},close(){this.open=false},set innerHTML(s){
   if(/undefined|NaN|Infinity|\[frac:|\[object Object\]/.test(s)) throw Error(sel+' '+s.match(/.{0,30}(?:undefined|NaN|Infinity|\[frac:|\[object Object\]).{0,30}/)?.[0]);
   this.html=s},get innerHTML(){return this.html||''}};
}
const env=vm.createContext({console,assert,Date:class extends Date{static now(){return clock}},
 setClock:v=>{clock=v},innerHeight:900,location:{hash:''},window:{addEventListener(){},scrollTo(){}},
 document:{body:{dataset:{}},addEventListener(){},querySelector:node,querySelectorAll:()=>[]},
 localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=v}},setTimeout(){},clearTimeout(){}});
for(const [,file] of html.matchAll(/<script src="([^"]+)"/g))vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),env,{filename:file});
function verify(){
 const counts={lessons:0,problems:0,actions:0,questions:0,states:0,hints:0,diagnostics:0,forms:0,exercises:0,tests:0,
  skills:0,entryAnswers:0,assistedTrials:0,restores:0,windowChecks:0};
 function visit(s){location.hash='#'+s;route()}
 const reset=()=>{db=fresh();P=db.profiles[0];save()};
 function solveStep(bad=null){
  let {r,d}=A,c=r.cells[r.at],s=d.steps[r.at];
  assert(!$('#main').innerHTML.includes('<textarea'));
  c.draft=bad??(Array.isArray(s.ans)?'0':String(s.ans));sendStep()
 }
 function solve(){
  let {r,d}=A;
  if(A.pilot&&A.i>=20&&!r.started){openPlan(false)}
  for(let i=r.at;i<d.steps.length;i++){solveStep();assert.equal(r.at,i+1,d.q)}
  if(!r.done){r.why='Обоснование для преподавателя';finish()}
  assert(r.done)
 }
 function open(g,i){
  if(i>=40&&i<60){visit('master/'+g+'/'+(i-20));solve();setClock(Date.now()+49*3600000)}
  visit('master/'+g+'/'+i)
 }
 // Test the student routes with a saved profile, including partial work and exact time boundaries.
 function verifyModule(g){
  const keys={7:[-392,-60,-140,-25,912,-539,-3,3,12,24],8:[2,'-3/2','5/3',-4,'53/4',23,13,121,4,50],
   9:[3,5,1,-2,-1,7,-9,'-1/2',12,-21]}[g];
  function restore(snapshot=JSON.stringify(P)){
   db.profiles[0]=P=profileCopy({version:2,profile:JSON.parse(snapshot)});
   save();counts.restores++
  }
  function answer(v){
   const {s}=pathView;
   stageInput('draft',v??(Array.isArray(s.ans)?'0':s.ans));stageSend()
  }
  assert.equal(MODULES[g].length,5);
  for(const mode of ['0','1','2','skip']){
   reset();visit('check/'+g);
   for(let f=0;f<5;f++){
    assert.equal(pathView.f,f);assert.equal(pathView.j,0);
    if(mode==='skip')stageSend(true);else answer(mode);
    counts.entryAnswers++;assert.equal(testsTaken(),f+1);assert.equal(trailAt(f,0).solo,mode==='0');
    if(f<4){
     assert.equal(nextFor(f)[0],checkUrl());assert(!weakEntry(f));
     visit('evidence/'+g);
     if(mode!=='skip')assert(!$('#main').innerHTML.includes(math(moduleAt(f).probe.why[+mode])));
     restore();assert.equal(P.resume[g],checkUrl());visit(P.resume[g])
    }
   }
   for(let f=0;f<5;f++)assert.equal(nextFor(f)[0],trailUrl(f,mode==='0'?3:1))
  }
  const weak=JSON.stringify(P);
  reset();visit('master/'+g+'/20');visit('studio/'+g);
  assert($('#main').innerHTML.includes('href="#'+checkUrl()+'"'));
  visit(checkUrl());for(let j=0;j<5;j++)stageSend(true);
  assert($('#main').innerHTML.includes('href="#'+trailUrl(0,1)+'"'));
  visit(trailUrl(0,1));repairLink();visit(articleUrl(0));
  assert($('#main').innerHTML.includes('href="#'+trailUrl(0,1)+'"'));
  restore(weak);
  visit(trailUrl(0,3));stageInput('draft','3');setClock(Date.now()+1);
  visit(trailUrl(1,3));stageInput('draft','4');visit(trailUrl(0,3));restore();visit('studio/'+g);
  const intro=$('#main').innerHTML.split('</aside>')[0];
  assert(intro.includes('href="#'+trailUrl(0,3)+'"')&&intro.includes(math(moduleAt(0).name)));
  assert.equal(trailAt(0,3).draft,'3');assert.equal(trailAt(1,3).draft,'4');
  for(let f=0;f<5;f++){
   restore(weak);
   for(const j of [1,2]){
    visit(nextFor(f)[0]);assert.equal(pathView.j,j);answer();assert(trailAt(f,j).done)
   }
   visit(nextFor(f)[0]);assert.equal(A.i,f);solve();
   const base=JSON.stringify(P);
   for(const mode of ['hint','reveal','wrong','unknown']){
    restore(base);visit(nextFor(f)[0]);assert.equal(pathView.j,3);
    let {s,r}=pathView;assert(same(s.ans,keys[2*f]));
    assert.equal(r.attempts.length,0);assert(!$('#main').innerHTML.includes('<textarea'));
    if(mode==='hint')stageHelp();
    if(mode==='reveal')stageHelp(true);
    if(mode==='wrong'){answer(s.wrong[0]);assert.equal(selectHelp(s,r.attempts[0]),s.why[1])}
    if(mode==='unknown'){
     answer('8734621');assert(r.clarify);stageLocate(1)
    }
    stageInput('draft',s.ans);restore();assert.equal(P.resume[g],trailUrl(f,3));visit(P.resume[g]);
    r=pathView.r;assert.equal(r.reason,'');assert.equal(r.draft,s.ans);
    if(mode==='unknown')assert.equal(r.attempts[0].line,'Выбрал действие');
    stageSend();assert(r.done&&!r.solo);counts.assistedTrials++
   }
   visit(nextFor(f)[0]);assert.equal(pathView.j,4);
   answer(String(keys[2*f+1]));restore();assert(trailAt(f,4).solo&&!trailAt(f,3).solo);
   visit('studio/'+g);visit('evidence/'+g);visit(nextFor(f)[0]);assert.equal(A.i,f+20);
   openPlan(true);solve();assert(!A.r.transfer&&!pilotStart(f));
   setClock(Date.now()+2*day);visit(nextFor(f)[0]);assert.equal(A.i,f+25);solve();
   assert(A.r.transfer);const start=A.r.when,transfer=JSON.stringify(P);
   for(const elapsed of [2*day-1,2*day,3*day,3*day+1]){
    setClock(start+elapsed);restore(transfer);visit(labUrl(f+40));counts.windowChecks++;
    if(elapsed<2*day){assert(!A&&!entry('m',f+40));continue}
    assert.equal(A.i,f+40);solve();assert.equal(A.r.late,elapsed>3*day);
    assert.equal(A.r.delayed,elapsed<=3*day);restore();assert.equal(entry('m',f+40).delayed,elapsed<=3*day)
   }
   counts.skills++
  }
 }
 assert(same('3/6','0,50')&&same('−1,2 / -0.4','+3')&&same('9/−3','−3')&&!same('3.00000000000000000001','3'));
 for(let s of ['0/0','-1/0','нет','',null,'1..3','4/5/6','1e3','1 2','<b>'])assert.equal(evaluate({ans:'3'},s),null);
 for(const g of [7,8,9]){
  verifyModule(g);
  let prompts=new Set();
  for(let i=0;i<80;i++){
   reset();open(g,i);
   let {r,d}=A;assert(!prompts.has(d.q),d.q);prompts.add(d.q);
   assert(d.why&&d.model.predict&&d.model.conclusion);
   assert(d.steps.length>=4&&d.steps.length<=9);counts.questions++;
   solve();assert(r.solo);assert.equal(r.delayed,i>=40&&i<60);
   assert.equal(r.transfer,i>=20&&i<40||i>=60);profileCopy(JSON.parse(JSON.stringify({version:2,profile:P})));
   reset();open(g,i);r=A.r;
   if(i>=20){openPlan(false)}
   experiment();assert.equal(new Set(predictionList()).size,3);pickGuess(0);
   let m=d.model,pictures=new Set();
   for(let v=m.min;v<=m.max;v+=m.step){
    slide(v);let pic=$('#canvas').innerHTML;assert(pic.includes('<svg'));pictures.add(pic);counts.states++
   }
   assert(pictures.size>=2);keepGuess();assert(r.concluded&&r.compare==='Прогноз подтвердился');
   for(let [j,s] of d.steps.entries()){
    counts.actions++;let c=r.cells[j],pick=Array.isArray(s.ans);
    if(pick)assert.equal(new Set(s.ans).size,3);
    else assert(rational(s.ans),s.ans);
    let errors=pick?['1','2']:Object.keys(s.wrong);
    assert(errors.length>=2,d.q+' '+s.ask);let notes=new Set();
    for(let wrong of [errors[0],errors[1],errors[1]]){
     assert(evaluate(s,wrong)&&!evaluate(s,wrong).ok,wrong+' / '+s.ans);
     solveStep(wrong);assert.equal(r.at,j);notes.add(c.note);counts.diagnostics++;
     if(c.clarify){c.line='Откуда взял число';locate(0)}
    }
    assert(notes.size>=2,d.q+' / '+s.ask);assert(c.tier>0);
    c.tier=0;
    for(let h of [s.hint,s.cue,s.gap]){clue();assert(h&&$('#main').innerHTML.includes(math(h)),h);counts.hints++}
    solveStep();assert.equal(r.at,j+1)
   }
   r.why='Запись';finish();assert(!r.solo&&!r.delayed&&!r.transfer);assert(r.done);
   reset();open(g,i);if(i>=20)openPlan(true);showKey(true);let k=A.k;
   visit(gotoKey(k));assert(A.r.shown&&A.r.full);solve();assert(!A.r.solo);
  }
  reset();visit('studio/'+g);
  assert.equal(PAPER_CHECK[g].length,5);
  visit('paper/'+g);
  for(let [q,s] of PAPER_CHECK[g])assert($('#main').innerHTML.includes(math(q))&&!$('#main').innerHTML.includes(math(s)));
  paperCheck(true);for(let [q,s] of PAPER_CHECK[g])assert($('#main').innerHTML.includes(math(s)));
  visit(home(1));
  for(let [n,a,b] of RANGES[g]){
   for(let x=a;x<=b;x++){catalog('№ '+x);assert($('#catalog').innerHTML.includes('#lesson/'+g+'/'+n+'"'));counts.exercises++}
  }
  visit('chapter/'+g+'/1');assert.equal(P.query[g],'');assert($('#catalog').innerHTML.includes('Главы курса'));
  for(let t of course()){
   reset();visit(read(t.n));counts.lessons++;
   showStep(1);visit(read(t.n));assert.equal(stepNo,1);
   sheet(t.n,'lesson');sheet(t.n,'lesson',true);
   for(let i=0;i<8;i++){
    reset();
    if(i===7){
     visit(linkTo(t.n,i));assert(!A);visit(linkTo(t.n,6));solve();setClock(Date.now()+2*day)
    }
    visit(linkTo(t.n,i));let url=gotoKey(A.k);
    let cell=A.r.cells[0],s=A.d.steps[0];assert(s.hint&&s.ok);
    writeField('draft',Array.isArray(s.ans)?'2':'7/9');let draft=cell.draft;
    visit(url);assert.equal(A.r.cells[0].draft,draft);
    solve();assert(A.r.solo);assert.equal(A.r.delayed,i===7);counts.problems++;
    delete P.work[A.k];visit(url);clue();showKey(false);visit(url);solve();assert(!A.r.solo&&!A.r.delayed&&!A.r.transfer);
    profileCopy(JSON.parse(JSON.stringify({version:2,profile:P})))
   }
  }
  reset();
  for(let c=0;c<=CH[g].length;c++){
   if(c){visit(home(c));sheet(c,'chapter');sheet(c,'chapter',true);counts.forms++}
   const target=c?'test/'+g+'/'+c:'diagnostic/'+g;visit(target);
   for(let [n,i] of quiz.plan){
    let b=lesson(n).tasks[i][1];quizWrite('draft',Array.isArray(b)?'0':b);visit(target);quizNext(false)
   }
   assert(quiz.z.answers.every(a=>a.ok));profileCopy(JSON.parse(JSON.stringify({version:2,profile:P})));counts.tests++
  }
  visit('progress/'+g)
 }
 // Each lesson has a direct route and a distinct graded family. Clocks are synthetic.
 Object.assign(counts,{units:0,variants:0,steps:0,cues:0,modelPoints:0,deadlineTests:0,restoreUnits:0,checks:0});
 function assertUnit(g,t){
  const n=t.n,tag=g+'.'+n;
  const marks={};
  function mark(k,result){assert(result,tag+' · '+k);assert(!marks[k]);marks[k]=true;counts.checks++}
  const content=()=>$('#main').innerHTML;
  const reopen=()=>{
   let copy=profileCopy(JSON.parse(JSON.stringify({version:2,profile:P})));
   db.profiles[0]=P=copy;save();counts.restoreUnits++;route()
  };
  const show=k=>{visit(workUrl(n,k));assert(!content().includes('textarea'),tag);assert.equal(U?.k,k,tag+' '+k)};
  const correct=()=>{
   let s=currentWork().s;
   workInput('draft',Array.isArray(s.ans)?'0':String(s.ans));respond()
  };
  const finishJob=()=>{for(let i=0;i<8&&!U.r.done;i++)correct();assert(U.r.done,tag)};
  const meet=new Set();
  for(let k=0;k<=10;k++){
   let m=WORK[g][n](k);assert(m.q&&m.ask&&m.predict&&m.explain&&m.label,tag);
   assert(!meet.has(m.q),tag+' duplicate '+k);meet.add(m.q);
   assert(m.steps.length>=3&&m.watch.length>=2,tag);
   assert(m.errors.length===2&&new Set(m.errors).size===2,tag);
   assert(m.watch.every(([l,v])=>l&&Number.isFinite(v)),tag);
   for(let a of [...m.steps,m.transfer]){
    let s=unitStep(a);
    assert.equal(a.length,7,tag);assert(rational(s.ans)&&rational(s.mistake)&&!same(s.ans,s.mistake),tag+' step '+s.ask);
    assert(s.ask&&s.ok&&s.feedback&&s.hint&&s.cue&&s.cue!==s.hint,tag);
    assert.equal(issueText(s,s.mistake),s.feedback);
    if(k<7&&a!==m.transfer)counts.steps++
   }
   if(k<7)counts.variants++
  }
  reset();visit(unitUrl(n));assert(content().includes('#work/'+g+'/'+n+'/probe'));
  show('probe');respond(true);visit(unitUrl(n));assert(!content().includes('Сразу верно'));
  show('method');workInput('draft','1');respond();assert(content().includes(math(WORK[g][n](0).errors[0])));
  assert.equal(unitNext(n),'base');mark('route',needBasics(n)&&job(n,'probe').skip);show('base');finishJob();
  assert.equal(unitNext(n),'guide');show('guide');mark('steps',U.d.steps.length>=3&&!content().includes('textarea'));
  let tipChecks=0,feedbackChecks=0,secondChecks=0;
  for(let j=0;j<U.d.steps.length;j++){
   let s=currentWork().s;
   workInput('draft',s.mistake);respond();assert(content().includes(math(s.feedback)),tag);
   if(content().includes(math(s.feedback))&&!U.r.done)feedbackChecks++;
   if(s.hint!==s.cue&&s.ok!==s.hint&&s.ok!==s.cue)tipChecks++;
   if(s.feedback!==s.ok&&currentWork().i===j)secondChecks++;
   for(let h of [s.hint,s.cue]){helpWork('hint');assert(content().includes(math(h)),tag);counts.cues++}
   correct()
  }
  assert(U.r.done&&!U.r.solo);reopen();
  mark('context',feedbackChecks===U.d.steps.length);
  mark('two-levels',tipChecks===U.d.steps.length);
  mark('correction',secondChecks===U.d.steps.length&&U.r.cells.every(c=>c.tries.length===2));
  mark('restore',U.r.help&&!U.r.solo&&U.r.cells[0].tries[0]===U.d.steps[0].mistake);
  show('model');let ex=expData(g,n);mark('predict',!content().includes('id="expRange"')&&new Set(changeWords).size===3);forecast(ex.correct);
  const pictures=new Set();
  for(let j=0;j<4;j++){explore(j);let pic=$('#observations').innerHTML;assert(pic.includes('<svg'));pictures.add(pic);counts.modelPoints++}
  assert.equal(pictures.size,4);endExp();reopen();assert(U.r.done&&U.r.hit);
  mark('model',ex.cases.some(x=>x.watch.some((d,i)=>d[1]!==ex.m.watch[i][1]))&&content().includes('<svg'));
  mark('compare',U.r.moved&&U.r.hit&&content().includes(math(ex.cases[3].explain)));
  show('a');assert(!content().includes('textarea'));helpWork('repair');finishJob();assert(!U.r.solo);
  show('b');helpWork('show');finishJob();assert(!U.r.solo);
  show('c');workInput('draft',currentWork().s.ans);reopen();respond();assert(U.r.solo);
  mark('solo',job(n,'a').repair&&job(n,'b').reveal&&job(n,'c').solo&&new Set(ownKeys.map(k=>unitJob(g,n,k).q)).size===3);
  show('use');finishJob();assert(U.r.solo,tag);mark('transfer',U.r.cells.length===2&&new Set([U.d.q,unitJob(g,n,'a').q]).size===2);
  let snapshot=JSON.stringify(P),origin=transferStamp(n);
  assert(origin&&unitNext(n)==='wait');
  for(let delta of [2*day-1,2*day,3*day,3*day+1]){
   P=db.profiles[0]=JSON.parse(snapshot);setClock(origin+delta);save();
   visit(workUrl(n,'later'));counts.deadlineTests++;
   if(delta<2*day){assert(!job(n,'later'));continue}
   finishJob();reopen();assert.equal(U.r.delayed,delta<=3*day);assert.equal(U.r.late,delta>3*day);
   show('use');assert(!content().includes('undefined'))
  }
  visit(journalUrl(n));assert(content().includes(math(WORK[g][n](0).ask)));
  mark('teacher',content().includes('Спросите устно')&&content().includes('попыток 2'));
  mark('window',job(n,'later').late&&!job(n,'later').delayed&&job(n,'later').when-origin>3*day);
  visit(paperUrl(n));assert(content().includes(math(WORK[g][n](5).q)));unitPaper(t,true);assert(content().includes(math(WORK[g][n](6).steps[0][6])));
  reset();show('use');visit(linkTo(n,6));showKey(false);show('use');finishJob();assert(!transferStamp(n));
  show('extra');finishJob();assert(transferStamp(n));assert(job(n,'use').seen&&!job(n,'use').solo&&job(n,'extra').solo);
  reset();show('method');workInput('draft','2');respond();show('probe');correct();
  assert(content().includes(math(WORK[g][n](0).errors[1])));mark('method',new Set(WORK[g][n](0).errors).size===2&&t.tasks[5][1].length===3);
  reset();show('use');let intermediate=U.d.steps[1];correct();workInput('draft',intermediate.mistake);respond();
  assert(content().includes(math(intermediate.feedback)));correct();assert(!U.r.solo);
  reset();show('guide');workInput('draft','99999999999');respond();helpWork('focus',1);reopen();assert.equal(currentWork().c.focus,1);
  mark('diagnosis',U.r.cells[0].focus===1&&!U.r.done);assert.equal(Object.keys(marks).length,15);counts.units++
 }
 for(let g of [7,8,9]){
  reset();visit('map/'+g);assert.equal((contentCount($('#main').innerHTML,'class="topicline"')),size[g]);
  for(let t of course())assertUnit(g,t)
 }
 function contentCount(s,fragment){return s.split(fragment).length-1}
 reset();visit('practice/7/3/5');assert(!$('#main').innerHTML.includes('textarea'));
 writeField('draft','0');sendStep();assert(A.r.solo);
 assert.equal(counts.units,158);assert.equal(counts.variants,1106);


 reset();visit('practice/8/29/4');
 for(let [v,fragment] of [['1/2','оба и сравни'],['25','дискриминанта'],['5','числитель']]){
  solveStep(v);let c=A.r.cells[0];assert(c.note.includes(fragment));if(c.clarify){c.line='Строка перед ответом';locate(1)}
 }
 solveStep('6/2');assert(A.r.done&&!A.r.solo&&A.r.errors===3);
 reset();visit('master/9/0');writeField('start','Сохраняю');let copy=localStorage.getItem(key);
 localStorage.setItem(key,copy+' ');writeField('start','Устарело');assert(conflict);assert.equal(localStorage.getItem(key),copy+' ');
 console.log('PASS',JSON.stringify(counts))
}
vm.runInContext('('+verify.toString()+')()',env)
