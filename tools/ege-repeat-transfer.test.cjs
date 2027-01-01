'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../books/ege/repeat');
const src=file=>fs.readFileSync(path.join(file.startsWith('/')?path.resolve(__dirname,'..'):root,file),'utf8');
const S=require(root+'/schedule');
const B=require(root+'/bank');
for (const file of ['base-a','base-b','profile-a','profile-geo','profile-b','routes','profile-transfer-data']) require(root+'/'+file);
const W=require(root+'/sheets'), R=require(root+'/session'), T=require(root+'/profile-transfer');

test('57 profile exercises, independent of both printed banks, with task-specific feedback', t=>{
  const rows=globalThis.MEProfileExamples;
  const text=new Set(), count={first:0,written:0,reactions:0,figures:0};
  for (const level of ['profile','base']) for (let n=1;n<=S.max(level);n++) {
    assert.equal(B.get(level,n,3),undefined);
    for (let i=0;i<3;i++) text.add(B.get(level,n,i).q);
  }
  assert.equal(Object.keys(rows).length,57);
  for (let n=1;n<=19;n++) for (let i=0;i<3;i++) {
    const task=T.example(n,i);
    assert.ok(task?.q && !text.has(task.q));
    text.add(task.q);
    assert.ok(task.hint.length>24 && task.why.length>30);
    assert.ok(B.check(task.a,task).ok,n+'/'+i);
    assert.equal(B.check('',task).invalid,true);
    for (let j=0;j<3;j++) assert.ok(!B.same(task.a,B.get('profile',n,j).end.a,task.kind),n+'/'+i);
    if(n>=13){assert.ok(task.proofCheck.length>25);count.written++}
    else {assert.equal(task.proofCheck,undefined);count.first++}
    if([1,2,3,14,17].includes(n)){
      assert.match(task.svg,/viewBox=["']0 0 320 200["']/);
      assert.match(task.svg,/role=["']img["']/);
      assert.match(task.svg,/aria-label=/);
      assert.doesNotMatch(task.svg,/\bon\w+=|foreignObject|<script|href=|\bid=/i);
      count.figures++;
    }
    assert.ok(Object.keys(task.errors).length>=1);
    for(const [value,message] of Object.entries(task.errors)) {
      const check=B.check(value,task);
      assert.ok(!check.ok && check.specific && message.length>25,n+'/'+i+' '+value);
      assert.equal(T.advice(task,value,check),message);
      count.reactions++;
    }
    assert.equal(T.advice(task,task.a,B.check(task.a,task)),'');
    assert.ok(!T.more({n,index:i}).includes(task.why));
    assert.ok(!T.more({n,index:i}).includes(task.hint));
    assert.deepEqual(T.locate(new URLSearchParams(T.address(n,i))),{n,index:i});
  }
  t.diagnostic(JSON.stringify(count));
  assert.equal(count.written,21);assert.equal(count.first,36);assert.equal(count.figures,15);
  assert.ok(count.reactions>=114);
});
test('wrong syntax, zero denominator, exact fractions, endpoints, no reflected markup',()=>{
  const message=(s,task)=>T.advice(task,s,B.check(s,task));
  const lst={kind:'list',a:'1/2;2;-1/4',hint:'Проверь обе серии.'};
  assert.match(message('1/0',lst),/знаменателе/);
  assert.match(message('2,0',lst),/Запятая/);
  assert.match(message('2,4',{kind:'list',a:'2;4'}),/Запятая/);
  for (const v of ['1,3/10','(0,5/2;4]','1/−2','2/5/6'])assert.equal(T.preview(v),'');
  assert.match(message('2;0,5',lst),/Все записанные/);
  assert.match(message('2;0,5;-2/8;6',lst),/лишнее/);
  assert.equal(message('2;0,5;-2/8',lst),'');
  assert.match(message('[-∞;2]',{kind:'set',a:'(-∞;2]'}),/Бесконечность/);
  assert.match(message('(0;1)',{kind:'set',a:'(0;1]'}),/границ/);
  assert.equal(message('(-1;1)',{kind:'set',a:'(0;1]',hint:'Проверь знак.'}),'Проверь знак.');
  assert.equal(T.preview('1/2<img onerror=bad>'),'');
  assert.match(T.preview('−3 / 4'),/class="frac"/);
  for (const s of ['1-0','20-1','2-4','2-1&skill=1-1','-1-1','2-1x','<b>']) {
    assert.equal(T.locate(new URLSearchParams('level=profile&skill='+s)),false);
  }
  assert.equal(T.locate(new URLSearchParams('level=base&skill=3-1')),null);
  assert.equal(T.locate(new URLSearchParams('level=profile&sheet=18&skill=3-1')),null);
});

// Exercise the real handlers, using a minimal form adapter. No timers or network.
function mount(n,index,at){
  function el(){
    return {hidden:true,innerHTML:'',dataset:{},events:{},value:'',readOnly:false,
      addEventListener(type,fn){this.events[type]=fn},setAttribute(k,v){this[k]=v},
      removeAttribute(k){delete this[k]},focus(){},scrollIntoView(){},closest(){return this},
      setRangeText(t,a,b){this.value=this.value.slice(0,a)+t+this.value.slice(b)}};
  }
  const input=el(),status=el(),why=el(),tip=el(),help=el(),reveal=el(),form=el(),preview=el();
  const parts={'input':input,'[role=status]':status,'[data-help]':help,'[data-reveal]':reveal,
    '.micro-hint':tip,'.micro-why':why,'.micro-preview':preview,'.pad':el()};
  form.dataset={n,index,at}; form.querySelector=k=>parts[k];form.querySelectorAll=()=>[help,reveal];
  T.bind({querySelectorAll(){return [form]}});
  const click=target=>form.events.click({target});
  function submit(value){
    input.value=value;
    input.events.input();
    let stopped=false,prevented=false;
    form.events.submit({preventDefault(){prevented=true},stopPropagation(){stopped=true}});
    assert.ok(stopped&&prevented,'extra practice must not reach the main form');
  }
  return {input,status,why,tip,help,reveal,submit,click,preview};
}
test('all steps, addressed mistakes, hint, correction, reveal and keyboard',t=>{
  let count=0;
  for(let n=1;n<=19;n++)for(let i=0;i<3;i++){
    const task=B.get('profile',n,i), list=[...task.steps,task.end];
    for(const [at,step] of [[undefined,T.example(n,i)],...list.entries()]) {
      const field=mount(n,i,at);
      const [bad,msg]=Object.entries(step.errors)[0];
      field.submit(bad);
      assert.equal(field.status.innerHTML,msg);
      assert.ok(field.why.hidden);
      field.click(field.help);
      assert.equal(field.tip.innerHTML,step.hint);
      assert.ok(field.why.hidden && !field.reveal.hidden);
      field.submit(step.a);
      assert.ok(field.input.readOnly && !field.why.hidden && field.why.innerHTML.includes(step.why));
      if(step.proofCheck)assert.ok(field.why.innerHTML.includes(step.proofCheck));
      const view=mount(n,i,at);
      view.click(view.help);view.click(view.reveal);
      assert.ok(view.input.readOnly && view.why.innerHTML.includes(step.why));
      assert.doesNotMatch(view.status.innerHTML,/Верно/);
      count++;
    }
  }
  const f=mount(13,0);
  f.input.value='12';f.input.selectionStart=f.input.selectionEnd=1;
  f.click({dataset:{ins:'/'},closest(){return this}});
  assert.equal(f.input.value,'1/2');assert.match(f.preview.innerHTML,/class="frac"/);
  t.diagnostic(count+' controls exercised');
});

// Load the real application in each mode. Main forms are deliberately not
// submitted here. This checks routing, initial markup and separation of storage.
function page(search,prepared){
  let accessed=0;
  const nodes={}, storage={getItem(){accessed++;return prepared?JSON.stringify(prepared):null},setItem(){throw Error('unexpected save')}};
  function node(id){return nodes[id]||=( {dataset:{},innerHTML:'',addEventListener(){},querySelectorAll(){return []},
    querySelector(){return node('select')},focus(){},scrollIntoView(){}} )}
  // Deferred scripts see the site's root-relative URLs before DOMContentLoaded.
  const ctx=vm.createContext({URLSearchParams,location:{protocol:'https:',pathname:'/books/ege/repeat/',search,hash:''},innerWidth:390,
    window:{scrollTo(){},localStorage:storage,sessionStorage:storage},addEventListener(){},
    document:{readyState:'loading',body:node('body'),getElementById:id=>['app','catalog','swap','course','storage','warning'].includes(id)?node(id):null,addEventListener(){}}});
  ctx.self=ctx.top=ctx.window;
  for (const [,name] of src('index.html').matchAll(/<script defer src="([^"]+)"/g))
    vm.runInContext(src(name),ctx,{filename:name});
  return {html:node('app').innerHTML,accessed};
}
test('deep links, no spoilers on sheets, no grade changes, base unchanged',()=>{
  for (let n=1;n<=19;n++) for (let i=0;i<3;i++) {
    const {html,accessed}=page(T.address(n,i));
    assert.equal(accessed,0);
    assert.ok(html.includes(T.example(n,i).q) && !html.includes(T.example(n,i).why));
    assert.match(html,/aria-current="page"/);
  }
  assert.doesNotMatch(page('?level=base&skill=1-1').html,/micro-example|profile-extras/);
  assert.match(page('?level=profile').html,/profile-extras/);
  assert.doesNotMatch(page('?level=profile&sheet=03&skill=18-2').html,/micro-example/);
  const url='?level=profile&sheet=03';
  const sheet=W.read(new URLSearchParams(url)),s=S.fresh('profile');
  R.begin(s,21000,[],'all',sheet);
  const {item,d,task}=R.current(s);
  d.trouble={at:0,diagnostic:0};d.wrong=1;d.paper=true;d.input=task.end.a;
  R.finish(s,'retry',21000);
  assert.ok(R.valid(s,'profile',sheet));
  const {html}=page(url,s);
  assert.ok(html.includes(T.example(item.n,item.index).q));
  assert.match(html,/class="small-check retry"/);
  assert.doesNotMatch(html,/class="history card"/);
});
