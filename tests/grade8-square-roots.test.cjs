
function verify(html,bridgeSource,registry,picker,combined){
const assert=(x,m)=>{if(!x)throw Error(m)};
const eq=(x,y,m)=>assert(JSON.stringify(x)===JSON.stringify(y),m+": "+JSON.stringify(x)+" != "+JSON.stringify(y));
const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const lessons=new Function(script.split("'use strict';")[0]+"\nreturn lessons;")();
const expected=[[9,49,121],[3,7,11],[8,10,14],["4",0,12],["Нет",-7,"x ≥ 0"],["−5 и 5","x = 0","Нет действительных решений"],["3/4",.9,1.5],["3 и 4","√7","4"],[13,.7,12],[6,"−x",5],[20,20,40],[3,"5/6",5],["3√2","5√2","4√3"],["√28","√75","−√12"],["5√5","√3","5"],[6,5,18],["x ≥ 7","x ≥ −2","x ≤ 5"],[9,10,"√13"]];
eq(lessons.map(l=>l.practice.map(q=>q.o?q.o[q.a]:q.a)),expected,"Independent answer key");
for(const l of lessons){assert(l.explain.length>=3&&l.example.length===3&&l.rule,"Incomplete lesson");assert(l.practice.every(q=>q.h.length===2&&q.e),"Missing feedback");}
const e=JSON.parse(registry).trainers.filter(t=>t.trainerId==="grade8-square-roots");
assert(e.length===1&&e[0].boardCompatibility==="board-mirror"&&e[0].supportsBoardMirror&&e[0].file==="trainers/grade8-square-roots.html","Registry mismatch");
assert(JSON.parse(picker).entries.filter(t=>t.href==="/trainers/grade8-square-roots.html").length===1,"Picker entry");
assert(combined.includes('href="/trainers/grade8-square-roots.html"'),"No link from Pythagoras");
function make(embedded=true,initialStorage=null){
 const origin="https://mathexam.space",messages=[],listeners={},timers=new Map(),storage=new Map(initialStorage||[]);
 let seq=0;const el={};
 function node(id){return {id,innerHTML:"",textContent:"",style:{},value:"",hidden:false,dataset:{},classList:{toggle(){}},cache:{},querySelectorAll(sel){
  let key=sel.match(/data-([a-z]+)/)[1],raw=this.innerHTML,k=key+":"+raw;
  return this.cache[k]||(this.cache[k]=[...raw.matchAll(new RegExp('data-'+key+'="([^"]+)"','g'))].map(m=>({dataset:{[key]:m[1]}})))
 }}}
 const main=node("main"),nav=node("nav"),document={body:node("body"),getElementById(id){
  if(id==="main")return main;if(id==="nav")return nav;
  if(["report","notice","progressText","bar"].includes(id)||main.innerHTML.includes('id="'+id+'"'))return el[id]||(el[id]=node(id));return null;
 }};
 const parent={postMessage(m,o){assert(o===origin,"Bad target");messages.push(JSON.parse(JSON.stringify(m)))}};
 const window={parent,console:{warn(){}},addEventListener(n,f){listeners[n]=f},removeEventListener(n){delete listeners[n]},dispatchEvent(){}};
 if(!embedded)window.parent=window;
 const set=(fn,ms)=>{const id=++seq;timers.set(id,{fn,ms});return id},clear=id=>timers.delete(id);
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 const scope=["window","document","location","localStorage","setTimeout","clearTimeout","URL"];
 const args=[window,document,{origin},localStorage,set,clear,typeof URL==="function"?URL:class{constructor(s){this.origin=s}}];
 new Function(...scope,bridgeSource)(...args);new Function(...scope,script)(...args);
 const api=window.SquareRootsBoard,ready=messages[0];
 const send=(type,extra={})=>listeners.message({source:parent,origin,data:{...ready,type,...extra}});
 const flush=()=>{for(const [id,x]of [...timers])if(x.ms===40){timers.delete(id);x.fn()}};
 function click(id){const n=document.getElementById(id);assert(n&&typeof n.onclick==="function","No action "+id);n.onclick()}
 function choose(value){const st=api.getState(),r=st.positions[st.active],q=lessons[st.active].practice[r.p];
  if(q.o){const b=main.querySelectorAll("[data-choice]").find(b=>Number(b.dataset.choice)===value);assert(b&&b.onclick,"No choice handler");b.onclick()}
  else{const inp=document.getElementById("entry");inp.value=String(value);inp.oninput()}
  click("check");
 }
 function navTo(i){const b=nav.querySelectorAll("[data-nav]").find(b=>Number(b.dataset.nav)===i);assert(b&&b.onclick,"No nav handler");b.onclick()}
 return {api,send,flush,messages,storage,main,click,choose,navTo,document}
}
const teacher=make(),student=make();
teacher.send("mathexam:hydrate",{mode:"empty"});student.send("mathexam:hydrate",{mode:"empty"});
function transfer(a,b){a.flush();const m=a.messages.at(-1);eq(m.type,"mathexam:trainer-state","message type");b.send("mathexam:apply-trainer-state",{state:m.state});eq(b.api.getState(),a.api.getState(),"Room state mirror");}
teacher.click("modelUp");transfer(teacher,student);assert(student.main.innerHTML.includes("5² = 5 · 5 = 25"),"Square model not updated");
teacher.click("reveal");transfer(teacher,student);assert(student.main.innerHTML.includes("Шаг 1."),"Worked example not mirrored");
teacher.click("start");transfer(teacher,student);
student.click("hintBtn");transfer(student,teacher);assert(teacher.main.innerHTML.includes("Подсказка 1"),"Reverse hint mirror");
student.choose(6);transfer(student,teacher);assert(teacher.main.innerHTML.includes("показатель степени"),"Targeted feedback");
student.choose(9);transfer(student,teacher);student.click("next");transfer(student,teacher);eq(teacher.api.getState().positions[0].results,[false],"Assisted attempt");
teacher.navTo(1);transfer(teacher,student);teacher.click("modelDown");transfer(teacher,student);assert(student.main.innerHTML.includes("√16 = 4"),"Inverse model");
const prior=student.messages.length;student.flush();eq(student.messages.length,prior,"No echo");
const saved=teacher.api.getState(),reconnected=make();reconnected.send("mathexam:hydrate",{mode:"state",state:saved});eq(reconnected.api.getState(),saved,"Reconnect");
for(const mutate of [s=>s.active=99,s=>s.positions[1].model=13,s=>s.positions[1].reveal=3,s=>s.positions[1].results=[true]]){const bad=JSON.parse(JSON.stringify(saved));mutate(bad);student.send("mathexam:apply-trainer-state",{state:bad});eq(student.api.getState(),saved,"Reject malformed state");}
assert(teacher.storage.size===0&&student.storage.size===0,"Room persisted in personal storage");
const personal=make(false);
for(let i=0;i<lessons.length;i++){personal.navTo(i);personal.click("start");for(const q of lessons[i].practice){personal.choose(q.a);assert(personal.api.getState().positions[i].feedback===1,"Correct answer rejected at "+i);personal.click("next")}eq(personal.api.getState().positions[i].results,[true,true,true],"Independent practice results")}
eq(personal.api.getState().positions.reduce((s,r)=>s+r.p,0),54,"All practice done");
const resumed=make(false,personal.storage);eq(resumed.api.getState(),personal.api.getState(),"Local reload");
return {lessons:18,workedExamples:18,practice:54,answerKey:"PASS",theoryAndModelMirror:"PASS",twoWayActions:"PASS",invalidState:"PASS",reconnect:"PASS",personalIsolation:"PASS",localReload:"PASS"}
}

const fs=require('node:fs');const path=require('node:path');const root=path.resolve(__dirname,'..');
const files=["trainers/grade8-square-roots.html","trainers/board-bridge.js","trainers/board-compat.json","trainers/board-picker-data.json","trainers/grade8-roots-pythagoras.html"];
console.log(verify(...files.map(p=>fs.readFileSync(path.join(root,p),'utf8'))));
