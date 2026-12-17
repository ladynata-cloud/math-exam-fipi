'use strict';
const test=require('node:test');
const fs=require('node:fs'),path=require('node:path');

function verify(first,second,Params){
 const check=(c,msg)=>{if(!c)throw Error(msg)};
 check(first.includes('Сколько процентов составляет одна конфета?')&&!first.includes('Одна конфета — это 1%?'),'title');
 check((first.match(/{title:'/g)||[]).length===20&&first.includes("key='mx-prosto-procenty-6-class-v1'"),'old tasks and key');
 check(first.includes("a.href='prosto-procenty-6-part2.html'+(course?location.search:'')"),'link');
 check(first.includes("practice.href='./procenty-cherez-1.html'"),'keep standalone 1% practice');
 check(second.includes('<meta name="robots" content="noindex,follow">'),'continuation is reached through the indexed first part');
 check(first.includes('100% : 4 = 25%.'),'task 14 explanation');
 check(!/пропорц/i.test(second),'no proportions');
 const js=second.slice(second.lastIndexOf('<script>')+8,second.lastIndexOf('</script>'));
 const expected=[[8],[3.5],[0.75],[24],[21],[7,42],[2.5,30],[3.6,54],[84],[27],[0.6,20],[0.36,25],[40],[30],[17.5],[4,400],[0.9,90],[96],[300],[60],[300,1200],[60,660],[28],[30,170],[100,1350],[0],[64],[86],[80],[126,714]];
 const saved=new Map();
 function mount(search='',store=saved){
  const nodes=new Map();
  function make(id){
   const e={id,hidden:false,open:false,value:'',textContent:'',style:{},parentElement:{before(){}},append(){},insertAdjacentHTML(){},focus(){},select(){},scrollIntoView(){},addEventListener(){},setAttribute(){},removeAttribute(){},getBoundingClientRect(){return{bottom:0}},showModal(){this.open=true},close(){this.open=false}};
   Object.defineProperty(e,'innerHTML',{get(){return this._html||''},set(v){this._html=v;if(id==='controls')nodes.delete('number')}});
   return e;
  }
  const el=id=>{if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)};
  const document={getElementById:el,createElement:make},window={scrollTo(){}};window.top=window.self=window;
  const location={protocol:'https:',search};
  const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  const api=new Function('document','window','location','localStorage','innerHeight','URLSearchParams',js+'\nreturn {tasks,jump,readNumber,state:()=>({ix,si,passed:passed.size,solved,finished}),course};')(document,window,location,localStorage,800,Params);
  return {api,el,submit(v){el('number').value=String(v);el('action').onsubmit({preventDefault(){}})}};
 }
 const {api,el,submit}=mount('?from=ege-lesson&lesson=practice-percent-part&guide=steps');
 check(api.tasks.length===30,'task count');
 check(api.course.href==='/ege-baza/path/index.html?guide=steps#lesson=practice-percent-part','return');
 check(el('partOne').href==='prosto-procenty-6.html?from=ege-lesson&lesson=practice-percent-part&guide=steps','first part return');
 check(api.readNumber('0,75','₽')===.75&&api.readNumber('0','₽')===0&&api.readNumber('17,5%','%')===17.5,'decimal input');
 check(Number.isNaN(api.readNumber('17 ₽','%')),'wrong unit rejected');
 check(api.readNumber('008,000 ₽','₽')===8,'equivalent decimal with zeros');
 check(mount('?from=oge-skills&topic=n4&route=route-practical-n4-percent&map=1',new Map()).api.course.href==='/oge/skills/?topic=n4&route=route-practical-n4-percent&map=1','OGE return');
 check(!mount('?from=oge&mode=exam',new Map()).api.course,'no exam route');
 for(const bad of ['','1e2','7,9999999999','8.00000000000000001','8%']){
  submit(bad);check(!api.state().solved&&api.state().passed===0,'invalid or inexact answer '+bad);
 }
 check(!api.tasks[26].steps[0].hint.join(' ').includes('Взяли все 64'),'no early answer');
 let count=0;
 for(let i=0;i<30;i++){
  const t=api.tasks[i];check(JSON.stringify(t.steps.map(s=>s.a))===JSON.stringify(expected[i]),'answer '+i);
  for(let j=0;j<t.steps.length;j++){
   const st=t.steps[j];count++;
   check(st.hint.length===2&&st.hint.every(Boolean)&&st.yes&&st.errors[st.a]===undefined,'data '+i+'/'+j);
   check(api.state().ix===i&&api.state().si===j&&api.state().passed===i,'sequence '+i+'/'+j);
   el('hint').onclick();check(el('tip').innerHTML.includes(st.hint[0]),'hint one');
   el('hint').onclick();check(el('tip').innerHTML.includes(st.hint[1]),'hint two');
   el('hint').onclick();check(el('tip').hidden,'hide');
   for(const [wrong,action] of Object.entries(st.errors)){
    submit(wrong.replace('.',','));check(!api.state().solved&&api.state().passed===i,'wrong not counted: '+wrong);
    check(el('feedback').innerHTML.includes(action),'specific wrong answer '+i+'/'+j+' '+wrong);
   }
   if(i===25){submit('0,0000000001');check(!api.state().solved&&api.state().passed===i,'positive decimal is not zero')}
   submit(st.a+1);check(!api.state().solved&&api.state().passed===i,'wrong not counted');
   submit(String(expected[i][j]).replace('.',','));check(api.state().solved,'correct');
   check(api.state().passed===i+(j===t.steps.length-1?1:0),'only final counts');
   check(el('feedback').innerHTML.includes(st.yes),'feedback');el('next').onclick();
  }
 }
 check(count===42&&api.state().passed===30&&api.state().finished,'finished');
 check(mount('?from=oge').api.state().finished,'completed restore');
 const fresh=new Map();let m=mount('',fresh);m.api.jump(5);m.submit('7');check(m.api.state().passed===0,'partial not counted');
 m=mount('',fresh);check(m.api.state().ix===5&&m.api.state().si===1,'step restore');m.submit('42');check(m.api.state().passed===1,'restored answer');
 check(fresh.has('mx-prosto-procenty-6-class-v2-part2')&&!fresh.has('mx-prosto-procenty-6-class-v1'),'isolated key');
 return count;
}

test('Part 2: all answers, simulated DOM, hints, wrong answers, restoration and course context',()=>{const read=p=>fs.readFileSync(path.join(__dirname,'..','trainers',p),'utf8');verify(read('prosto-procenty-6.html'),read('prosto-procenty-6-part2.html'),URLSearchParams)});
