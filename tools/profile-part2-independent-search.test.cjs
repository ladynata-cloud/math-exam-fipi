'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {JSDOM} = require('jsdom');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'ege-profil', name),'utf8');
for (const n of [18,19]) {
  const dom = new JSDOM('<body><button>Войти</button></body>', {url:'https://mathexam.space/',runScripts:'outside-only'});
  const w = dom.window, d = w.document;
  w.HTMLElement.prototype.scrollIntoView = function(){};
  w.HTMLDialogElement.prototype.showModal = function(){this.open=true;};
  w.HTMLDialogElement.prototype.close = function(){this.open=false;};
  const data = n===18 ? ['trainers/parameters-18/bank.js','trainers/parameters-18/checker.js','trainers/parameters-18/transfer.js'] :
                       ['part-two/numbers-workshop-data.js','part-two/numbers-transfer.js'];
  w.eval(data.concat('method-transfer.js').map(read).join('\n')+'\nglobalThis.sourceIds='+
    (n===18?'parameterTasks':'Profile19Examples')+'.map(t=>t.id);');
  const bank=w['MathTransfer'+n];
  assert.equal(bank.length,n===18?40:32);
  assert.deepEqual(new Set(bank.flatMap(t=>[...t.from])),new Set(w.sourceIds));
  const expected=n===18?['[0.25;+∞)','[2;6) или -0.25','(5/3;25/9] ∪ {1}','(1;2) ∪ (2;3) ∪ (3;4)','[-1;1) ∪ {sqrt(2)}','(log2(12);log2(15)]','4<|a|<5','{1;0.75}','1<|a|<3','[0;0.75)','{1;13/9}','2','{0;1.5}','(-∞;-2.5] ∪ [2.5;+∞)','{-4;2;8}','(-∞;-3] ∪ {-1/3;1/3} ∪ [3;+∞)']:
    '2 2 17 6 9 17 1350 12 4 14949 9 13 151 1089 52 8'.split(' ');
  if(n===18)expected.push('[-2/3;2/3)','(3/4;1]','{-1;8}','(-∞;-5/2) ∪ {-2;2} ∪ [10/3;+∞)','[2;11/2)','(-39/16;0)','[-4;-4/5) ∪ (4/5;4]','{-5} ∪ (-4;4]',
    '-1','{0;1} ∪ (16;36)','1','[-5;-3] ∪ {-1}','[-1;-1/2) ∪ (1/2;1]','(3;+∞)','(-3;-2) ∪ (-2;2)','(-∞;-44/3) ∪ (-44/3;-6) ∪ (-6;-4) ∪ (2;+∞)',
    '{1/4} ∪ [1;9/4) ∪ (9/4;9]','(-∞;-1/2) ∪ {0} ∪ (9;+∞)','[-4;-3)','(-∞;-1/2] ∪ [7/2;+∞)','[61/10;433/68)','{2} ∪ [82/9;+∞)','(-∞;-5) ∪ {3} ∪ [7;+∞)','[-2;1/2) ∪ {3}');
  else{
    expected[8]='3, 1';
    expected.push(...'3 1814400 1048576 24 55 19 161 8 8 20 1013 506 3135 318 5 2880'.split(' '));
  }
  w.MathTransfer.open(n);
  const ui=d.querySelector('dialog[data-method-search]').firstElementChild.shadowRoot;
  const q=s=>ui.querySelector(s);
  const input=(id,v)=>{
    const el=q('#'+id);
    el.value=v;
    el.dispatchEvent(new w.Event('input'));
    if (el.form) el.form.requestSubmit();
  };
  const mark='Моя идея </textarea><img src=x>';
  const field=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'))};
  const series=()=>JSON.parse(w.localStorage.getItem('mathexam.method-search.v1.set.'+n));
  q('#diagnose').click();
  const targets=series().items.map(x=>bank.find(p=>p.id===x.id));
  assert.equal(new Set(targets).size,3);
  assert(!q('details,#clue,#confirmed,#result,#quality'));
  assert(!series().items.some(x=>x.earlier));
  targets.forEach((t,i)=>{
    assert(!q('main').textContent.includes(t.method));
    field(q('[data-answer="'+i+'"]'),i===1?'-987654':t.answer);
  });
  field(q('[data-plan="0"]'),mark);q('[data-paper="1"]').click();
  q('#finish').click();q('#no').click();assert(!q('details,#yes'));
  q('#close').click();w.MathTransfer.open(n,'','','diagnose');
  assert.equal(q('[data-plan="0"]').value,mark);assert(q('[data-paper="1"]').checked);
  assert(!q('img, details, #quality'));
  q('#finish').click();q('#yes').click();
  assert(!q('[data-answer], img'));assert.match(q('main').textContent,/2 из 3/);
  assert.equal(ui.querySelectorAll('details').length,3);
  ui.querySelectorAll('[data-rubric^="0-"]').forEach(b=>b.click());
  q('[data-talk="0"]').click();assert.match(q('#quality').textContent,/1 из 3.*1 из 3/);
  q('[data-follow="0"]').click();assert.notEqual(q('#task').textContent,targets[0].problem);
  q('#returnSet').click();assert(q('[data-talk="0"]').checked);
  q('#newset').click();q('#yes').click();assert(!q('details'));
  assert(series().items.every(x=>!targets.some(y=>x.id===y.id)&&!x.earlier));
  q('#menu').click();
  const fresh=bank.find(t=>![...series().used].includes(t.id)&&q('[data-pick="'+t.id+'"] small').textContent==='Новая');
  q('[data-pick="'+fresh.id+'"]').click();
  input('result',fresh.answer);assert.match(q('#confirmed').textContent,/самостоятельно/);
  q('#similar').click();assert.notEqual(q('#task').textContent,fresh.problem);
  q('#menu').click();
  ui.querySelectorAll('.grid [data-pick] small').forEach(b=>{
    if(b.textContent!=='Новая'){b.parentElement.click();q('#again')?.click();q('#reset')?.click();q('#menu').click()}
  });
  let steps=0;
  bank.forEach((t,i)=>{
    const id=(n===18?'P':'N')+('0'+(i+1)).slice(-2);
    assert.equal(t.id,id);
    q('[data-pick="'+id+'"]').click();
    assert(q('#task').textContent===t.problem && !q('#clue,#sample,#part,#other'));
    assert(!q('main').textContent.includes(t.method));
    if(id==='P01'){input('result','x ≥ 1/4');assert(!q('#confirmed'))}
    if(id==='N09')for(const v of ['4','1','1 3 3']){input('result',v);assert(!q('#confirmed'))}
    input('plan',mark);
    q('#close').click();w.MathTransfer.open(n,'',id);
    assert.equal(q('#plan').value,mark);assert(!q('img'));
    input('result','-987654');assert(!q('#confirmed,#sample'));
    assert(q('#resultForm [role=status]').textContent);
    q('#hint').click();assert.equal(q('#clue').textContent,t.hint);
    q('#hint').click();assert(q('#clue').textContent.includes(t.deeper));
    q('#walk').click();
    const levels={P02:[2,2,1],P03:[2,3,2],P05:[1,2,1],P06:[7,5,3,1]}[id];
    if(levels) levels.forEach((count,k)=>{
      q('[data-stop="'+k+'"]').click();
      assert.equal(q('[data-count]').textContent,String(count));
      assert(!/NaN|Infinity|undefined/.test(q('#experiment svg').innerHTML));
    });
    for (const [question,key,hint,why] of t.steps) {
      assert.equal(q('#partForm label').textContent,question);
      input('part','-987654');assert(q('#partForm [role=status]').textContent.includes(hint));
      input('part',key);assert(q('#last').textContent.includes(why));steps++;
    }
    assert(!q('#part,#sample'));
    input('result',expected[i]);assert(q('#confirmed'),id+' '+q('#resultForm [role=status]').textContent);
    assert.match(q('#confirmed').textContent,/с опорой/);
    assert(q('#other').textContent.includes(t.other));
    assert.equal(ui.querySelectorAll('[data-flag]').length,t.checks.length);
    q('[data-flag]').click();q('#teacher').click();
    q('#menu').click();q('[data-pick="'+id+'"]').click();
    assert(q('[data-flag]').checked&&q('#teacher').checked&&q('#discussed').textContent);
    q('#again').click();q('#reset').click();
    assert.equal(q('#plan').value,'');assert(!q('#sample'));
    input('result',t.answer);assert.match(q('#confirmed').textContent,/повторно/);
    q('#menu').click();
  });
  assert.equal(steps,n===18?167:141);
  w.MathTransfer.open(n,'','','diagnose');
  assert(series().items.every(x=>x.earlier));
  q('#finish').click();q('#yes').click();assert.match(q('main').textContent,/0 из 3/);
  const related=n===18?'geo11':'A7';
  w.MathTransfer.open(n,related,'','near');
  assert(bank.some(t=>t.from.includes(related)&&t.problem===q('#task').textContent));
  // Recreate a submitted set with each possible first item. No random draw
  // should conceal an unavailable or shifted related-task link (P08–P16).
  const links=n===18?
    [39,8,21,28,31,38,37,2,12,24,33,9,34,17,24,40,18,17,20,19,22,21,15,15,26,25,28,27,30,29,32,31,34,33,36,35,38,37,40,39]:
    [32,4,20,19,21,25,9,24,28,5,24,17,21,23,25,24,18,17,4,3,13,21,14,16,15,25,28,27,30,29,25,1];
  assert.equal(links.length,bank.length);
  bank.forEach((item,i)=>{
    const peer=bank[links[i]-1];
    assert(peer && peer!==item,item.id);
    const items=[item,...bank.filter(b=>b!==item&&b!==peer).slice(0,2)]
      .map(({id})=>({id,answer:'',plan:'',paper:false,checked:[],teacher:false}));
    w.localStorage.setItem('mathexam.method-search.v1.set.'+n,JSON.stringify({done:true,items,used:items.map(b=>b.id)}));
    w.MathTransfer.open(n,'','','diagnose');
    q('[data-follow="0"]').click();
    assert.equal(q('#task')?.textContent,peer.problem,item.id+' from the set');
    w.MathTransfer.open(n,'',item.id);
    q('#show')?.click();
    q('#similar').click();
    assert.equal(q('#task')?.textContent,peer.problem,item.id+' after the solution');
  });
  console.log('RELATED_OK',n,bank.length*2);
  console.log('INDEPENDENT_OK',n,bank.length,steps);
  dom.window.close();
}
