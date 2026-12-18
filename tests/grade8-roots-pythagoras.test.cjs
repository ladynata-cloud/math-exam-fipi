
function check(html,bridgeSource){
 const assert=(x,msg)=>{if(!x)throw Error(msg)};
 const eq=(x,y,msg)=>assert(JSON.stringify(x)===JSON.stringify(y),msg+": "+JSON.stringify(x)+" != "+JSON.stringify(y));
 const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
 const modules=new Function(script.split("'use strict';")[0]+"\nreturn modules;")();
 eq(modules.slice(0,6).map(m=>m.tasks.flatMap(t=>t.steps.map(s=>s.a))),[[9,25,49,144],[4,6,8,11],[2,1,0,1],[1,1,25,5,1,0,169,13,10,17],[0,1,9,3,0,0,144,12,9,24],[20,8,1,1]],"answer key");
 const answers=i=>modules[i].tasks.flatMap(t=>t.steps.map(s=>s.a));
 eq(answers(6),[1,7,289,2,7,27,1156,41,3600,65,7921,97],"table key");
 eq(answers(7),[6,7,42,11,2,1,169,13,17,9,26,25,5,7,144,12,225,15,7,6,13],"properties key");
 eq(answers(8),[36,2,6,36,5,6,9,63,9,3,6,48,45,2,2,3,5,7,2,5,6,2,5],"simplification key");
 eq(answers(10),[16,25,4,81,100,9,144,169,12,625,676,25],"estimation key");
 const paper=[[2,3,529],[4,8,2304],[7,0,4900],[3,1,31],[4,2,42],[8,3,83],[12,25,300],[48,9,2],[1369,37],[2500,50],[144,2,12],[25,5,4,2,7],[0,1,400,441,841,29],[1,0,1681,81,1600,40],[2,2,784,2025,2809,53],[0,1,4225,3136,1089,33]];
 eq(modules[11].tasks.map(t=>t.steps.map(q=>q.a)),paper,"printed assignment and board steps");
 assert(html.includes('href="/trainers/grade8-roots-homework.pdf"'),"printable homework link");
 eq(modules[11].tasks.slice(12).map(t=>t.steps[0].o[t.steps[0].a]),["AB","AC","BC","AB"],"printed hypotenuses");
 const triples=new Set();
 for(const t of modules[9].tasks){
  const {a,b,c,names,unknown}=t.fig;
  assert([a,b,c].every(x=>Number.isInteger(x)&&x>0&&x<=100),"off table");
  triples.add([a,b,c].join());
  const side=(i,j)=>[names[i],names[j]].sort().join('');
  const s={a:side(0,1),b:side(0,2),c:side(1,2)},hyp=unknown==='c';
  const [first,formula,...nums]=t.steps;
  eq(first.o[first.a],s.c,"opposite side");
  const x=hyp?a:c,y=unknown==='b'?a:b,z=t.fig[unknown];
  eq(formula.o[formula.a],s[unknown]+'² = '+x+'² '+(hyp?'+':'−')+' '+y+'²',"Pythagoras");
  eq(nums.map(q=>q.a),[x*x,y*y,z*z,z],"squares and final length");
 }
 eq(triples.size,20,"distinct triples");
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 for(let a=1;a<100;a++)for(let b=a+1;b<100;b++){
  const c=Math.sqrt(a*a+b*b);
  if(gcd(a,b)===1&&Number.isInteger(c)&&c<=100)assert(triples.has([a,b,c].join()),"missing primitive triple");
 }
 let steps=0;
 for(const m of modules)for(const t of m.tasks)for(const q of t.steps){steps++;assert(q.h.length===2&&q.e&&(!q.o||q.a>=0&&q.a<q.o.length),"invalid prompt")}
 for(const m of modules)for(const t of m.tasks)if(t.fig?.type==="tri"){const f=t.fig;assert(Math.abs(f.a*f.a+f.b*f.b-f.c*f.c)<1e-8,"bad triangle");}
 function make(embedded=true,search=""){
  const origin="https://mathexam.space",messages=[],listeners={},timers=new Map(),storage=new Map();
  let seq=0;const elements={};
  function node(id){return {id,innerHTML:"",textContent:"",style:{},value:"",hidden:false,dataset:{},classList:{toggle(){}},querySelectorAll(sel){let key=sel.match(/data-([a-z]+)/)[1];return [...this.innerHTML.matchAll(new RegExp('data-'+key+'="([^"]+)"','g'))].map(m=>({dataset:{[key]:m[1]}}))}}}
  const main=node("main"),nav=node("nav");
  const document={body:node("body"),getElementById(id){if(id==="main")return main;if(id==="nav")return nav;if(["report","notice","progressText","bar"].includes(id))return elements[id]||(elements[id]=node(id));if(!main.innerHTML.includes('id="'+id+'"'))return null;return elements[id]||(elements[id]=node(id))}};
  const parent={postMessage(m,o){assert(o===origin,"bad target");messages.push(JSON.parse(JSON.stringify(m)))}};
  const window={parent,console:{warn(){}},addEventListener(n,f){listeners[n]=f},removeEventListener(n){delete listeners[n]},dispatchEvent(){}};
  if(!embedded)window.parent=window;
  const set=(fn,ms)=>{const id=++seq;timers.set(id,{fn,ms});return id};
  const clear=id=>timers.delete(id);
  const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
  const scope=["window","document","location","localStorage","setTimeout","clearTimeout","URL"];
  const args=[window,document,{origin,search},localStorage,set,clear,typeof URL==="function"?URL:class{constructor(s){this.origin=s}}];
  new Function(...scope,bridgeSource)(...args);new Function(...scope,script)(...args);
  const api=window.RootsPythagorasBoard,ready=messages[0];
  function send(type,extra={}){listeners.message({source:parent,origin,data:{...ready,type,...extra}})}
  function flush(){for(const [id,x] of [...timers])if(x.ms===40){timers.delete(id);x.fn()}}
  function choose(value){const state=api.getState(),p=state.positions[state.active],q=modules[state.active].tasks[p.p].steps[p.s];
   if(q.o){const next=JSON.parse(JSON.stringify(state));next.positions[state.active].choice=value;next.positions[state.active].feedback=0;api.applyState(next)}
   else{const input=document.getElementById("entry");input.value=String(value);input.oninput()}
   document.getElementById("check").onclick()
  }
  return {api,send,flush,messages,storage,document,main,choose};
 }
 const teacher=make(),student=make();
 teacher.send("mathexam:hydrate",{mode:"empty"});student.send("mathexam:hydrate",{mode:"empty"});
 const fresh=teacher.api.getState();
 eq(fresh.active,6,"table starts a new lesson");
 assert(fresh.table.open,"table visible");
 const cells=[...teacher.main.innerHTML.matchAll(/data-cell="(\d+)"[^>]*>([^<]+)/g)];
 eq(cells.length,101,"table size");
 cells.slice(0,100).forEach((m,i)=>eq([+m[1],+m[2]],[i,i*i],"square cell"));
 const selected=teacher.api.getState();selected.table.row=9;selected.table.col=7;selected.positions[6].value="9";
 teacher.api.applyState(selected);teacher.send("mathexam:request-trainer-state");
 student.send("mathexam:apply-trainer-state",{state:teacher.messages.at(-1).state});
 eq(student.api.getState(),selected,"mirror row and column");
 assert(student.main.innerHTML.includes('data-cell="97" class="hit"'),"cell not drawn");
 const corrupt=student.api.getState();corrupt.table.col=10;
 assert(!student.api.validateState(corrupt),"bad table");
 const old={active:0,positions:fresh.positions.slice(0,6)};
 teacher.api.applyState(old);eq(teacher.api.getState().positions.length,12,"migrate previous lessons");
 teacher.document.getElementById("hintBtn").onclick();teacher.flush();
 const s=teacher.messages.at(-1);eq(s.type,"mathexam:trainer-state","hint state message");
 student.send("mathexam:apply-trainer-state",{state:s.state});eq(student.api.getState(),teacher.api.getState(),"hint mirror");
 assert(student.main.innerHTML.includes("Подсказка 1"),"remote hint not rendered");
 const before=student.messages.length;student.flush();eq(student.messages.length,before,"no echo");
 teacher.choose(6);teacher.flush();student.send("mathexam:apply-trainer-state",{state:teacher.messages.at(-1).state});
 assert(student.main.innerHTML.includes("Квадрат — это не удвоение"),"targeted feedback not mirrored");
 teacher.choose(9);teacher.document.getElementById("next").onclick();teacher.flush();
 student.send("mathexam:apply-trainer-state",{state:teacher.messages.at(-1).state});eq(student.api.getState(),teacher.api.getState(),"next task mirror");
 eq(student.api.getState().positions[0].results,[false],"assisted marked");
 const resumed=make();resumed.send("mathexam:hydrate",{mode:"state",state:student.api.getState()});eq(resumed.api.getState(),student.api.getState(),"reconnect");
 const bad=student.api.getState();bad.active=99;student.send("mathexam:apply-trainer-state",{state:bad});eq(student.api.getState().active,0,"invalid state rejected");
 assert(teacher.storage.size===0&&student.storage.size===0,"room wrote personal storage");
 const personal=make(false);for(let i=0;i<modules.length;i++){const state=personal.api.getState();state.active=i;personal.api.applyState(state);for(const t of modules[i].tasks)for(const q of t.steps){personal.choose(q.a);assert(personal.api.getState().positions[i].feedback===1,"correct answer rejected");personal.document.getElementById("next").onclick()}eq(personal.api.getState().positions[i].p,modules[i].tasks.length,"module incomplete")}
 eq(steps-answers(11).length,224,"practice steps");
 eq(answers(11).length,60,"paper steps");
 const saved=personal.api.getState();
 eq(saved.positions.slice(0,11).flatMap(x=>x.results).filter(Boolean).length,72,"independent completions");
 eq(saved.positions[11].results.filter(Boolean).length,16,"homework completions");
 const prior={...saved,active:9,positions:saved.positions.slice(0,11)};
 const onPaper=make(true,"?hw=1&seed=lesson");
 onPaper.send("mathexam:hydrate",{mode:"empty"});
 eq(onPaper.api.getState().active,11,"paper link starts the assignment");
 onPaper.choose(2);onPaper.document.getElementById("next").onclick();onPaper.flush();
 student.send("mathexam:apply-trainer-state",{state:onPaper.messages.at(-1).state});
 eq(student.api.getState(),onPaper.api.getState(),"homework step mirrored");
 eq(student.api.getState().positions[11].s,1,"ask for column");
 onPaper.send("mathexam:apply-trainer-state",{state:prior});
 eq(onPaper.api.getState().active,9,"restored lesson wins over link");
 eq(onPaper.api.getState().positions.slice(0,11),prior.positions,"preserve practice results");
 eq(onPaper.api.getState().positions[11].p,0,"add blank homework to prior state");
 const oldProgress={active:1,positions:saved.positions.slice(0,6)};
 student.send("mathexam:apply-trainer-state",{state:oldProgress});
 eq(student.api.getState().positions.slice(0,6),oldProgress.positions,"original progress survives");
 assert(personal.storage.size===1,"personal progress not stored");
 return {cards:modules.reduce((s,m)=>s+m.tasks.length,0),steps,mirror:"pass",reconnect:"pass",invalidState:"pass",independence:"pass",localProgress:"pass"};
}

const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
console.log(check(fs.readFileSync(path.join(root,'trainers/grade8-roots-pythagoras.html'),'utf8'),fs.readFileSync(path.join(root,'trainers/board-bridge.js'),'utf8')));
