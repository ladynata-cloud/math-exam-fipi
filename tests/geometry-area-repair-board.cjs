const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','trainers');
function assert(v,msg){if(!v)throw Error(msg)}
function simulated(bridge,script){
 let msgs=[],listener,callbacks=new Map(),counter=0,els=new Map();
 function el(){return {innerHTML:"",textContent:"",style:{},classList:{toggle(){}},querySelectorAll(){return[]}}}
 const parent={postMessage(m,origin){assert(origin==="https://mathexam.space","unexpected origin");msgs.push(JSON.parse(JSON.stringify(m)))}};
 const w={parent,addEventListener(t,f){if(t==="message")listener=f},removeEventListener(){},console:{warn(){}}};
 const doc={body:el(),getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)}};
 const location={origin:"https://mathexam.space"};
 const set=(fn,ms)=>{let id=++counter;callbacks.set(id,{fn,ms});return id},clear=id=>callbacks.delete(id);
 const URLClass=class {constructor(value){if(value!==location.origin)throw Error("origin");this.origin=value}};
 const run=new Function("window","document","location","setTimeout","clearTimeout","URL",bridge+"\n"+script+"\nreturn {modules,state:()=>getState(),changed,api:window.AreaRepairBoard};");
 const a=run(w,doc,location,set,clear,URLClass),ready=msgs.find(x=>x.type==="mathexam:trainer-ready");
 assert(ready,"missing ready");
 const send=(type,extra)=>listener({origin:location.origin,source:parent,data:{...ready,type,...extra}});
 const flush=()=>{for(let [id,x]of [...callbacks])if(x.ms===40){callbacks.delete(id);x.fn()}};
 return {a,msgs,send,flush,doc};
}
function verify(bridge,script){
 const teacher=simulated(bridge,script),student=simulated(bridge,script);
 teacher.send("mathexam:hydrate",{mode:"empty"});student.send("mathexam:hydrate",{mode:"empty"});
 let snapshot=teacher.a.state();snapshot.active=1;snapshot.positions[1]={p:1,s:3,value:"30",choice:null,feedback:1,hint:true};
 teacher.a.api.applyState(snapshot);teacher.a.changed();teacher.flush();
 const sent=teacher.msgs.at(-1);assert(sent.type==="mathexam:trainer-state","no teacher state");
 student.send("mathexam:apply-trainer-state",{state:sent.state});
 assert(JSON.stringify(student.a.state())===JSON.stringify(snapshot),"mirror mismatch");
 assert(student.doc.getElementById("main").innerHTML.includes("Верно!"),"feedback missing");
 assert(student.doc.getElementById("main").innerHTML.includes("30"),"answer missing");
 let count=student.msgs.length;student.flush();assert(student.msgs.length===count,"echo");
 let broken=JSON.parse(JSON.stringify(snapshot));broken.positions[1].value="<b>wrong</b>";
 student.send("mathexam:apply-trainer-state",{state:broken});
 assert(JSON.stringify(student.a.state())===JSON.stringify(snapshot),"invalid state applied");
 student.send("mathexam:request-trainer-state",{});
 assert(student.msgs.at(-1).type==="mathexam:trainer-state","request state failed");
 assert(JSON.stringify(student.msgs.at(-1).state)===JSON.stringify(snapshot),"reply mismatch");
 const late=simulated(bridge,script);late.send("mathexam:hydrate",{mode:"state",state:snapshot});
 assert(JSON.stringify(late.a.state())===JSON.stringify(snapshot),"late join mismatch");
 return {teacherStudent:true,noEcho:true,rejectHtml:true,lateJoin:true,requestState:true};
}
const bridge=fs.readFileSync(path.join(root,'board-bridge.js'),'utf8');
const source=fs.readFileSync(path.join(root,'geometry-area-repair.html'),'utf8');
const script=source.match(/<script>([\s\S]+?)<\/script>/)[1];
console.log(verify(bridge,script));
