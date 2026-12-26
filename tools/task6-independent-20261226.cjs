'use strict';
// Run with node --test tools/task6-independent-20261226.cjs.
// Use the actual trainer script and click handlers with synthetic controls.
// These checks supplement, rather than replace, the Chromium and bank tests.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.resolve(__dirname, '../trainers/oge-task6-fractions.html'), 'utf8');
const script = new vm.Script(html.match(/<script>([\s\S]+?)<\/script>/)[1]);
const back = new vm.Script(fs.readFileSync(path.resolve(__dirname, '../assets/oge-fractions-return.js'), 'utf8'));
const key = 'mathExam.oge6.practice.v1';
function boot({data={},tab={},shared=false,blocked=false,resume=false}={}){
  const controls = new Map();
  function node(id){
    return {value:'',children:[],dataset:{},hidden:id==='hintPanel',parentElement:{},
      setAttribute(){},removeAttribute(){},focus(){},select(){},addEventListener(k,fn){this['on'+k]=fn;},
      prepend(n){this.children.unshift(n);},appendChild(n){this.children.push(n);},replaceChildren(...nodes){this.children=nodes;},
      getAttribute(k){return this[k];}};
  }
  function control(id){if(!controls.has(id))controls.set(id,node(id));return controls.get(id);}
  const repeat = node();repeat.href='./oge-basics/fraction-common-denominator.html';
  const window={OgeCourseSharedMode:shared,addEventListener(){}};
  window.self=window.top=window;
  const document={getElementById:control,createElement:node,addEventListener(){},querySelector:control,querySelectorAll:()=>[repeat]};
  const storage=(store,deny)=>({
    setItem(k,v){if(deny)throw Error('disabled');store[k]=v;},
    getItem(k){if(deny)throw Error('disabled');return store[k]??null;}
  });
  const ctx=vm.createContext({window,document,URL,URLSearchParams,history:{state:{},replaceState(){}},
    location:new URL('https://mathexam.space/trainers/oge-task6-fractions.html'+(resume?'?resumeTask=0':'')),
    localStorage:storage(data,blocked),sessionStorage:storage(tab,false)});
  script.runInContext(ctx);back.runInContext(ctx);
  const read=s=>vm.runInContext(s,ctx);
  const click=id=>control(id).onclick();
  const answer=(value='-0,62')=>{control('ans').value=value;click('check');};
  const step=()=>{
    control('stepAnswer').value=read("hintSession().plan.steps[hintSession().index].expected.join('/')");
    click('stepCheck');
  };
  return {read,click,answer,step,control,repeat,data,tab};
}
function verify(ui,status,credit){
  assert.equal(ui.read('currentRecord().status'),status);
  assert.equal(ui.read('summarizeRecords(order,records).independent'),credit);
  assert.equal(ui.read('streak'),credit);
}
test('first answer, correction and explicit reveal remain distinct',()=>{
  let ui=boot();ui.answer('1/0');ui.answer();verify(ui,'solved-first',1);
  ui=boot();ui.answer('3');ui.answer();verify(ui,'solved-retry',1);
  ui=boot();ui.click('hintToggle');ui.click('reveal');verify(ui,'revealed',0);
  ui=boot(ui);ui.answer();verify(ui,'revealed',0);
});
test('097E41: all guided steps, final answer, reload and repeat',()=>{
  let ui=boot();assert.equal(ui.read('TASKS[order[pos]].code'),'097E41');
  ui.click('hintToggle');
  const length=ui.read('hintSession().plan.steps.length');
  assert.ok(length>1);
  for(let i=0;i<length;i++)ui.step();
  assert.equal(ui.read('hintSession().index'),length);
  assert.equal(ui.read('currentRecord().status'),null);
  assert.equal(ui.control('ans').value,'');
  ui.answer();verify(ui,'supported',0);
  assert.equal(ui.read('summarizeRecords(order,records).supported'),1);
  assert.match(ui.control('mark').children[0].textContent,/с помощью/i);
  ui=boot(ui);ui.answer();verify(ui,'supported',0);
  ui.click('check');ui.answer('1,8');verify(ui,'solved-first',1);
});
test('closing a hint, skipping, reload, or correcting a mistake cannot erase support',()=>{
  let ui=boot();ui.answer('3');ui.click('hintToggle');ui.click('hintToggle');
  ui.click('skip');ui.click('previous');ui=boot(ui);ui.answer();verify(ui,'supported',0);
  ui.click('restart');ui.answer();verify(ui,'solved-first',1);
});
test('the tab restores the current step even if persistent storage is blocked',()=>{
  const tab={};let ui=boot({tab,blocked:true});
  ui.click('hintToggle');ui.step();ui.control('stepAnswer').value='13/';ui.control('stepAnswer').oninput();
  ui.repeat.onclick({});assert.equal(ui.repeat.target,'_self');
  ui=boot({tab,blocked:true,resume:true});
  assert.equal(ui.read('hintSession().index'),1);
  assert.equal(ui.control('stepAnswer').value,'13/');
  ui.answer();verify(ui,'supported',0);
});
test('independent history from v1 is preserved, including after a later hint',()=>{
  const first=boot();first.answer();
  const old=JSON.parse(first.data[key]);delete old.guided;
  const ui=boot({data:{[key]:JSON.stringify(old)}});
  verify(ui,'solved-first',1);ui.click('hintToggle');ui.answer();verify(ui,'solved-first',1);
});
test('shared mode cannot read or overwrite personal progress',()=>{
  const first=boot();first.click('hintToggle');first.answer();
  const data={...first.data},ui=boot({data,shared:true});
  verify(ui,null,0);ui.click('hintToggle');ui.answer();verify(ui,'solved-first',1);
  assert.deepEqual(data,first.data);
});
test('all 174 tasks including numerator-only prompts give no assisted credit',()=>{
  const ui=boot();
  const result=ui.read(`(()=>{
    cat='all';startSet();
    for(pos=0;pos<order.length;pos++){
      renderTask();renderHint();
      const task=TASKS[order[pos]];
      $('ans').value=task.mode==='numerator'?String(task.n):task.n+'/'+task.d;
      check();
      if(currentRecord().status!=='supported')throw Error('Incorrect mark on '+order[pos]);
    }
    return summarizeRecords(order,records);
  })()`);
  assert.equal(result.supported,174);assert.equal(result.independent,0);
  assert.equal(result.unseen,0);assert.equal(ui.read('streak'),0);
});
test('a later skipped or revealed attempt cannot create a fresh credit',()=>{
  for(const action of ['skip','reveal','wrong','correct','guided-correct']){
    const ui=boot();ui.click('hintToggle');ui.answer();
    ui.read('applyCurrent("'+action+'")');verify(ui,'supported',0);
  }
});
test('a visit to prerequisite practice counts even without opening the steps',()=>{
  const ui=boot();
  ui.repeat.onclick({});
  const resumed=boot({...ui,resume:true});
  resumed.answer();verify(resumed,'supported',0);
  assert.equal(resumed.read('hintSessions[order[pos]]'),undefined);
});
