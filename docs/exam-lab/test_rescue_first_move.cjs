// Node.js: node docs/exam-lab/test_rescue_first_move.cjs [path-to-rescue.html]
// Tests actual inline page JS in a minimal DOM/storage mock; not a browser test.
const fs=require('node:fs');
function verify(html,baseline=false){
 const script=html.match(/<main>[\s\S]*?<script>([\s\S]*?)<\/script>/)[1];
 let count=0; const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+": "+JSON.stringify(a)+" != "+JSON.stringify(b));count++};
 class Params{get(){return null}set(){}}
 class MockURL{constructor(href){this.href=href;this.searchParams=new Params()}}
 function boot(store={},hash="#lesson"){
   const nodes=new Map(), handlers={};
   function element(){return {value:"",textContent:"",innerHTML:"",hidden:false,open:false,readOnly:false,children:[],focus(){},append(x){this.children.push(x)},replaceChildren(){this.children=[]}}}
   const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement:element,querySelectorAll(){return []}};
   const location={hash,search:"",href:"https://mathexam.space/exam-lab/rescue.html"+hash};
   const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}};
   const window={addEventListener:(k,v)=>{handlers[k]=v}};
   const api=new Function("document","location","localStorage","window","URL","URLSearchParams","navigator",script+"\nreturn {state:()=>s,tasks,skills,render};")(document,location,localStorage,window,MockURL,Params,{});
   const node=id=>document.getElementById(id), write=(id,value)=>{node(id).value=value;node(id).oninput()},click=id=>node(id).onclick();
   return {node,write,click,api,store};
 }
 let a=boot(); a.write("idea","Составлю скалярное произведение");a.click("keyBtn");
 if(baseline){eq(a.node("idea").readOnly,false,"original key leaves first idea editable");a.write("idea","Переписанный из ключа ход");a.write("answer","5");a.click("check");eq(a.api.state().idea,"Переписанный из ключа ход","original stores post-key idea");return count}
 eq(a.node("idea").readOnly,true,"key freezes first idea");eq(a.api.state().idea,"Составлю скалярное произведение","first idea preserved");eq(a.api.state().keyBeforeAnswer,true,"key chronology");
 a.write("idea","Переписанный из ключа ход");eq(a.api.state().idea,"Составлю скалярное произведение","guard rejects change");
 a=boot(a.store);eq(a.node("idea").readOnly,true,"reload freezes");eq(a.node("idea").value,"Составлю скалярное произведение","reload preserves");
 a.write("answer","5");a.click("check");eq(a.api.state().first,"5","first numeric answer kept");eq(a.api.state().solo,false,"post-key not independent");eq(a.api.state().idea,"Составлю скалярное произведение","first answer does not overwrite frozen idea");
 eq(a.node("record").textContent.includes("ключ открыт до первой числовой попытки"),true,"chronology visible");
 let b=boot();b.click("keyBtn");eq(b.api.state().idea,"Первый ход не записан","blank idea frozen");b.write("answer","5");b.click("check");eq(b.api.state().solo,false,"blank then key not independent");
 let c=boot();c.write("idea","AB и BC");c.write("answer","5");c.click("check");eq(c.api.state().solo,true,"correct independent");eq(c.api.state().first,"5","first stored");c.click("keyBtn");eq(c.api.state().solo,true,"later key does not erase achieved independence");eq(c.api.state().keyBeforeAnswer,false,"later key not before answer");
 let d=boot();d.write("idea","Не уверен");d.write("answer","4");d.click("check");eq(d.api.state().assisted,true,"wrong begins diagnosis");eq(d.api.state().idea,"Не уверен","wrong first idea preserved");eq(d.api.state().first,"4","wrong first answer retained");eq(d.node("idea").readOnly,true,"wrong first freezes");
 let e=boot();e.click("stuck");eq(e.api.state().first,"Пока не знаю","stuck chronology");eq(e.api.state().idea,"Первый ход не записан","stuck no invented idea");eq(e.api.state().assisted,true,"stuck assistance");e.click("keyBtn");eq(e.api.state().keyBeforeAnswer,true,"stuck is not a numerical attempt");eq(e.api.state().idea,"Первый ход не записан","stuck key preserves blank record");
 let f=boot({"mathexam.rescue.vector.v1.default":JSON.stringify({lesson:{key:true,idea:"Старая запись"}})});eq(f.node("idea").readOnly,true,"legacy key locks");eq(f.api.state().idea,"Старая запись","legacy text retained");eq(f.api.state().ideaFrozen,false,"legacy not misrepresented");eq(f.node("record").textContent.includes("нет подтверждённого первого хода"),true,"legacy uncertainty visible");
 for(const [mode,t] of Object.entries(c.api.tasks)){
   let u=t.B.map((n,i)=>n-t.A[i]);function dot(v){let C=t.C.map((x,i)=>x==="t"?v:x==="dy"?t.B[i]+v:x);return u.reduce((sum,n,i)=>sum+n*(C[i]-t.B[i]),0)}
   eq(dot(t.ans),0,mode+" dot zero");eq(dot(t.ans+1)!==0,true,mode+" unique root");let g=boot({},'#'+mode);g.write("answer",String(t.ans));g.click("check");eq(g.api.state().solo,true,mode+" fresh first correct");eq(g.api.state().first,String(t.ans),mode+" first answer");
 }
 return count;
}
const html=fs.readFileSync(process.argv[2]||'exam-lab/rescue.html','utf8');
console.log('RESCUE_FIRST_MOVE_OK',verify(html,process.argv.includes('--baseline')));
