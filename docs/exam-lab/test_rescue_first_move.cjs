// Node.js: node docs/exam-lab/test_rescue_first_move.cjs [path-to-rescue.html]
// Tests actual inline page JS in a minimal DOM/storage mock; not a browser test.
const fs=require('node:fs');
function verify(html,baseline=false){
 const script=html.match(/<main>[\s\S]*?<script>([\s\S]*?)<\/script>/)[1];
 let count=0; const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+": "+JSON.stringify(a)+" != "+JSON.stringify(b));count++};
 function boot(store={},hash="#lesson"){
   const nodes=new Map(), handlers={};
   function element(){return {value:"",textContent:"",innerHTML:"",hidden:false,open:false,readOnly:false,children:[],focus(){},append(x){this.children.push(x)},replaceChildren(){this.children=[]}}}
   const document={getElementById(id){if(/^field\d+$/.test(id)){const input=nodes.get('fields')?.children.flatMap(l=>l.children).find(el=>el.id===id);if(input)return input}if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement:element,querySelectorAll(){return nodes.get('fields')?.children.flatMap(l=>l.children)||[]}};
   const location={hash,search:"",href:"https://mathexam.space/exam-lab/rescue.html"+hash};
   const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}};
   const window={addEventListener:(k,v)=>{handlers[k]=v}};
   // This single-client harness grants its write turn immediately; real concurrency has a browser test.
   const navigator={locks:{request(key,action){action();return Promise.resolve()}}};
   const api=new Function("document","location","localStorage","window","URL","URLSearchParams","navigator",script+"\nreturn {state:()=>s,tasks,skills,render};")(document,location,localStorage,window,URL,URLSearchParams,navigator);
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
 } // D07: test exact inputs and adaptive response on the actual handlers.
 for(const [mode,t] of Object.entries(c.api.tasks)){
   const n=t.ans, alt=mode==='transfer'?t.B[1]+n:n-t.B[t.C.indexOf('t')];
   for(const raw of [String(n),n+',0',n+'.',3*n+'/3','+00'+n,' '+n+' / 1 ']){
     const p=boot({},'#'+mode);p.write('answer',raw);p.click('check');eq(p.api.state().done,true,mode+' exact '+raw);eq(p.api.state().solo,true,'independent '+raw);
   }
   for(const raw of [n+'.00000000000000001',n+',00000000000000001',String(10000000000000001n*BigInt(n)+1n)+'/10000000000000001']){
     const p=boot({},'#'+mode);p.write('answer',raw);p.click('check');eq(p.api.state().done,false,mode+' no approximate credit '+raw);eq(p.api.state().tries,1,'valid wrong attempt');eq(p.api.state().first,raw,'raw answer preserved');eq(p.api.state().assisted,true,'diagnostic after wrong answer');
   }
   for(const raw of ['2x','1/0','1 2','NaN','5e0','9'.repeat(121)]){
     const p=boot({},'#'+mode);p.write('answer',raw);p.click('check');eq(p.api.state().tries,0,mode+' invalid '+raw);eq(p.api.state().first,'','no false first attempt');
   }
   const p=boot({},'#'+mode);p.write('answer',String(alt));p.click('check');eq(p.api.state().feedback.includes('Возможно, вы нашли'),true,mode+' adaptive cue');eq(p.api.state().first,String(alt),'original wrong answer remains');
   const q=boot({},'#'+mode);q.write('answer','0');q.click('check');eq(q.api.state().feedback.includes('Возможно, вы нашли'),false,'generic wrong does not assume cause');
 }
 let g=boot();g.click('stuck');g.node('field0').value='3.00000000000000001';g.node('field1').value='-2';g.click('testStep');
 eq(g.api.state().repair,true,'near integer in micro-skill is wrong');g.node('field0').value='-8/2';g.node('field1').value='4';g.click('testStep');
 eq(g.api.state().stage,1,'exact fraction passes repaired micro-skill');eq(g.api.state().inSteps,false,'return to original');g.write('answer','10/2');g.click('check');eq(g.api.state().done,true,'original exact fraction');eq(g.api.state().solo,false,'not independent after repair');
 // Separate author transfer: exact integer arithmetic, independent Pythagoras oracle.
 for(const [A,B,C,want] of [[[1,-2],[4,2],x=>[-4,x],8],[[1,2],[5,5],x=>[-1,5+x],8]]){
   const dist=(X,Y)=>X.reduce((sum,v,i)=>sum+(v-Y[i])**2,0);
   for(let x=-100;x<=100;x++){const P=C(x),dot=B.reduce((sum,v,i)=>sum+(A[i]-v)*(P[i]-v),0);eq(dot===0,x===want,'transfer unique dot root');eq(dist(A,P)===dist(A,B)+dist(B,P),x===want,'independent transfer Pythagoras')}
 }

 return count;
}
const html=fs.readFileSync(process.argv[2]||'exam-lab/rescue.html','utf8');
console.log('RESCUE_FIRST_MOVE_OK',verify(html,process.argv.includes('--baseline')));
