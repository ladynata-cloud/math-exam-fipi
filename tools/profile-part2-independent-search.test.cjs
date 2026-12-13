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
  assert.equal(bank.length,16);
  assert.deepEqual(new Set(bank.flatMap(t=>[...t.from])),new Set(w.sourceIds));
  const expected=n===18?['[0.25;+∞)','[2;6) или -0.25','(5/3;25/9] ∪ {1}','(1;2) ∪ (2;3) ∪ (3;4)','[-1;1) ∪ {sqrt(2)}','(log2(12);log2(15)]','4<|a|<5','{1;0.75}','1<|a|<3','[0;0.75)','{1;13/9}','2','{0;1.5}','(-∞;-2.5] ∪ [2.5;+∞)','{-4;2;8}','(-∞;-3] ∪ {-1/3;1/3} ∪ [3;+∞)']:
    '2 2 17 6 9 17 1350 12 4 14949 9 13 151 1089 52 8'.split(' ');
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
  let steps=0;
  bank.forEach((t,i)=>{
    const id=(n===18?'P':'N')+('0'+(i+1)).slice(-2);
    assert.equal(t.id,id);
    q('[data-pick="'+id+'"]').click();
    assert(q('#task').textContent===t.problem && !q('#clue,#sample,#part,#other'));
    assert(!q('main').textContent.includes(t.method));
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
    input('result',t.answer);assert.match(q('#confirmed').textContent,/самостоятельно/);
    q('#menu').click();
  });
  assert.equal(steps,n===18?63:68);
  console.log('INDEPENDENT_OK',n,bank.length,steps);
  dom.window.close();
}
