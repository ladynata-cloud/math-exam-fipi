
function check(html,bridgeSource){
 const assert=(x,msg)=>{if(!x)throw Error(msg)};
 const eq=(x,y,msg)=>assert(JSON.stringify(x)===JSON.stringify(y),msg+": "+JSON.stringify(x)+" != "+JSON.stringify(y));
 const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
 const modules=new Function(script.split("'use strict';")[0]+"\nreturn modules;")();
 eq(modules.map(m=>m.tasks.flatMap(t=>t.steps.map(s=>s.a))),[[9,25,49,144],[4,6,8,11],[2,1,0,1],[1,1,25,5,1,0,169,13,10,17],[0,1,9,3,0,0,144,12,9,24],[20,8,1,1]],"answer key");
 let steps=0;
 for(const m of modules)for(const t of m.tasks)for(const q of t.steps){steps++;assert(q.h.length===2&&q.e&&(!q.o||q.a>=0&&q.a<q.o.length),"invalid prompt")}
 for(const m of modules)for(const t of m.tasks)if(t.fig?.type==="tri"){const f=t.fig;assert(Math.abs(f.a*f.a+f.b*f.b-f.c*f.c)<1e-8,"bad triangle");}
 function make(embedded=true){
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
  const args=[window,document,{origin},localStorage,set,clear,typeof URL==="function"?URL:class{constructor(s){this.origin=s}}];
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
 const personal=make(false);for(let i=0;i<modules.length;i++){const state=personal.api.getState();state.active=i;personal.api.applyState(state);for(const t of modules[i].tasks)for(const q of t.steps){personal.choose(q.a);assert(personal.api.getState().positions[i].feedback===1,"correct answer rejected");personal.document.getElementById("next").onclick()}eq(personal.api.getState().positions[i].p,4,"module incomplete")}
 assert(personal.storage.size===1,"personal progress not stored");
 return {cards:modules.reduce((s,m)=>s+m.tasks.length,0),steps,mirror:"pass",reconnect:"pass",invalidState:"pass",independence:"pass",localProgress:"pass"};
}

const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
console.log(check(fs.readFileSync(path.join(root,'trainers/grade8-roots-pythagoras.html'),'utf8'),fs.readFileSync(path.join(root,'trainers/board-bridge.js'),'utf8')));
