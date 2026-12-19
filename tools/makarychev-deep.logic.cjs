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
 const counts={lessons:0,problems:0,actions:0,questions:0,states:0,hints:0,diagnostics:0,forms:0,exercises:0,tests:0};
 function visit(s){location.hash='#'+s;route()}
 const reset=()=>{db=fresh();P=db.profiles[0];save()};
 function solveStep(bad=null){
  let {r,d}=A,c=r.cells[r.at],s=d.steps[r.at];
  c.start='Проверяю допустимость перехода.';
  c.draft=bad??(Array.isArray(s.ans)?'0':String(s.ans));sendStep()
 }
 function solve(){
  let {r,d}=A;
  if(A.pilot&&A.i>=20&&!r.started){r.plan='Контрольная запись до показа шагов';openPlan(false)}
  for(let i=r.at;i<d.steps.length;i++){solveStep();assert.equal(r.at,i+1,d.q)}
  if(!r.done){r.why='Обоснование для преподавателя';finish()}
  assert(r.done)
 }
 function open(g,i){
  if(i>=40&&i<60){visit('master/'+g+'/'+(i-20));solve();setClock(Date.now()+49*3600000)}
  visit('master/'+g+'/'+i)
 }
 assert(same('3/6','0,50')&&same('−1,2 / -0.4','+3')&&same('9/−3','−3')&&!same('3.00000000000000000001','3'));
 for(let s of ['0/0','-1/0','нет','',null,'1..3','4/5/6','1e3','1 2','<b>'])assert.equal(evaluate({ans:'3'},s),null);
 for(const g of [7,8,9]){
  let prompts=new Set();
  for(let i=0;i<80;i++){
   reset();open(g,i);
   let {r,d}=A;assert(!prompts.has(d.q),d.q);prompts.add(d.q);
   assert(d.why&&d.model.predict&&d.model.conclusion);
   assert(d.steps.length>=4&&d.steps.length<=9);counts.questions++;
   solve();assert(r.solo);assert.equal(r.delayed,i>=40&&i<60);
   assert.equal(r.transfer,i>=20&&i<40||i>=60);profileCopy(JSON.parse(JSON.stringify({version:2,profile:P})));
   reset();open(g,i);r=A.r;
   if(i>=20){r.plan='Тест';openPlan(false)}
   experiment();writeField('prediction','Прогноз');freeze();
   let m=d.model,pictures=new Set();
   for(let v=m.min;v<=m.max;v+=m.step){
    slide(v);let pic=$('#canvas').innerHTML;assert(pic.includes('<svg'));pictures.add(pic);counts.states++
   }
   assert(pictures.size>=2);writeField('compare','Сравнение');conclude();assert(r.concluded);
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
