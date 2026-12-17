/* #850 — regression: first nonempty submission, current feedback, restoration.
 * Run: node tools/growth-850-ribbon-first-attempt.cjs
 * Uses minimal DOM/storage doubles, not a browser. */
const fs=require('node:fs');
const path=require('node:path');
function harness(html, storage=new Map()){
  const code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes("function ribbonSuccess"));
  if(!code)throw Error("inline script missing");
  const nodes=new Map();
  const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,{value:"",textContent:"",hidden:false,parentElement:{prepend(){}},style:{setProperty(){}},setAttribute(){},addEventListener(k,fn){this.events[k]=fn},events:{},prepend(){},focus(){},dataset:{}});return nodes.get(id)},querySelectorAll(){return[]}};
  const win={addEventListener(){}};
  const session={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null,removeItem:k=>storage.delete(k)};
  const api=new Function("document","window","sessionStorage","location",code+"\nreturn {ribbon,mountRibbon,positionRibbon,initialRibbon,rememberRibbon,correctRibbon};")(doc,win,session,{pathname:"/foundations/fraction-studio.html"});
  const get=doc.getElementById.bind(doc),ev={preventDefault(){}};
  return {api,storage,resume(){get("ribbon-next").onclick()},begin(){api.mountRibbon(get("ribbon-initial"),12,true);api.positionRibbon(3);},join(){api.positionRibbon(3)},edit(v){get("ribbon-value").value=v;get("ribbon-value").events.input(ev)},submit(){get("ribbon-answer").events.submit(ev);return api.ribbon.result},restore(){api.initialRibbon(true)},get saved(){return JSON.parse(storage.get("mathExam.foundations.ribbon-join.v1")||"null")}};
}
function verify(html){
  let count=0;const ok=(cond,msg)=>{if(!cond)throw Error(msg);count++};
  let a=harness(html);a.begin();
  a.edit("");ok(a.submit().startsWith("Запиши"),"blank prompt");ok(a.saved.firstOutcome===null,"blank not counted");
  a.edit("5/12");ok(a.submit().includes("С первой попытки"),"first correct");ok(a.saved.firstOutcome==="correct","first saved");
  a.edit("1/2");ok(a.submit().startsWith("Пока"),"wrong after success");ok(a.saved.firstOutcome==="correct","first frozen");
  a.edit("10/24");ok(a.submit().includes("С первой попытки"),"equivalent and frozen");
  a.edit("11/12");let b=harness(html,a.storage);b.restore();ok(b.saved.firstOutcome==="correct","saved first during draft");ok(b.api.ribbon.result==="","unsubmitted draft no success");ok(b.submit().startsWith("Пока"),"restored wrong draft");b.edit("5/12");ok(b.submit().includes("С первой попытки"),"reload first success intact");
  let c=harness(html);c.begin();c.edit("1/2");ok(c.submit().startsWith("Пока"),"wrong first");ok(c.saved.firstOutcome==="incorrect","first wrong saved");c.edit("5/12");ok(c.submit().includes("После исправления"),"correction");let d=harness(html,c.storage);d.restore();ok(d.api.ribbon.result.includes("После исправления"),"restored correct after wrong");ok(d.api.ribbon.firstOutcome==="incorrect","restored first wrong");
  let e=harness(html);e.begin();e.api.positionRibbon(0);e.edit("5/12");ok(e.submit()==="","not joined no submission");ok(e.saved.firstOutcome===null,"not joined not counted");e.join();ok(e.submit().includes("С первой попытки"),"joined first success");
  for(const tried of [false,true]){const st=new Map([["mathExam.foundations.ribbon-join.v1",JSON.stringify({den:12,challenge:true,position:3,tried,draft:"5/12",result:"Верно."})]]);let z=harness(html,st);z.restore();ok(z.api.ribbon.result.includes("неизвестен"),"legacy unknown");z.edit("5/12");ok(z.submit().includes("неизвестен"),"legacy cannot claim first");}
  for(const [value,want] of [["5/12",true],["10/24",true],["-5/-12",true],["5/0",false],["0,4166666666666667",false],["1/2",false],["5/13",false],["",false]]){let z=harness(html);z.begin();z.edit(value);ok(z.api.correctRibbon()===want,"math "+value)}
    // A grid change runs a demo. It may not turn a corrected challenge
  // into a first success, even after refreshing the demo.
  for(const answer of ['2/10','2/12','12/5','1/4','5/0','текст','1/2']){
    const u=harness(html);u.begin();
    u.edit(answer);const message=u.submit();
    ok(message.startsWith('Пока')&&!message.includes('5/12'),'feedback '+answer);
    ok(u.saved.firstOutcome==='incorrect','first wrong '+answer);
    u.api.mountRibbon({prepend(){}},18,false);u.api.positionRibbon(9);
    ok(u.saved.resume?.firstOutcome==='incorrect','demo keeps attempt');
    const v=harness(html,u.storage);v.restore();v.resume();
    ok(v.api.ribbon.challenge&&v.api.ribbon.firstOutcome==='incorrect','resume after reload');
    v.edit('10/24');ok(v.submit().includes('После исправления'),'remember wrong '+answer);
  }
  for(const answer of ['5/12','10/24','-5/-12']){
    const u=harness(html);u.begin();u.edit(answer);u.submit();
    u.api.mountRibbon({prepend(){}},6,false);u.api.positionRibbon(3);u.resume();
    ok(u.api.ribbon.result.includes('С первой попытки'),'demo keeps first '+answer);
    u.edit('');u.submit();ok(u.saved.firstOutcome==='correct','blank keeps first '+answer);
  }
  let z=harness(html);z.begin();z.edit("1/2");z.submit();z.begin();z.edit("5/12");ok(z.submit().includes("С первой попытки"),"explicit new challenge resets");return count;
}
const html=fs.readFileSync(path.join(__dirname,'../foundations/fraction-studio.html'),'utf8');
console.log(verify(html)+' assertions passed');
