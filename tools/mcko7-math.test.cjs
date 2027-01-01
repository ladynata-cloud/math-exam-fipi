'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {buildVariant, evaluateTaskAgainst: grade, isTaskAnswered: filled} = require('../mcko/7-klass-baza-1/tasks.js');
const ru = require('../mcko/7-klass-baza-1/tasks-ru.js');

const match = s=>({A:s[0],B:s[1],V:s[2]});
const attempt = (task,answer,choice,doubt=false)=>({
  answers:{[task.id]:answer}, anchors:{[task.id]:choice}, doubts:{[task.id]:doubt}
});

test('Numbered variants retain their keys and explanation positions',()=>{
  for (const [seed,answers,choices] of [
    [7001,'4.5 32 -4 21 1350 21 432 32 16 42','121'],
    [1000,'-4.5 16 2 25 1350 21 452 38 18 33','210'],
    [2027,'-3.5 32 -4 25 3960 30 543 28 18 54','100'],
    [4321,'-4.5 27 -3 21 3120 15 542 26 39 44','201'],
    [9999,'-3.5 25 2 25 3120 18 542 22 18 44','202']
  ]) {
    const tasks = buildVariant(seed);
    assert.equal(tasks.map(t=>t.answer).join(' '),answers);
    assert.equal(tasks.filter(t=>t.anchor).map(t=>t.anchor.correctIdx).join(''),choices);
    assert.deepEqual(tasks,buildVariant(String(seed)));
  }
  for (const seed of [999,10000,1234.1,'x',NaN]) assert.throws(()=>buildVariant(seed),RangeError);
});

function checkModel(tasks) {
  const [d,p,l,s,c,m,g,a,t,w] = tasks.map(t=>t.params);
  const answers = tasks.map(t=>Number(t.answer));
  assert.equal(Math.round(d.num*10),answers[0]*(Math.round(d.left*10)-Math.round(d.right*10)));
  assert.equal(p.b**p.m * p.compound**p.n,answers[1]*p.b**p.p);
  assert.equal(l.A*answers[2]-l.f*(l.B*answers[2]-l.c),l.rhs);
  assert.equal((s.a-s.u)**2-s.a*(s.a+s.v),answers[3]);
  assert.equal(c.price*(100+c.up)*(100-c.down),answers[4]*10000);
  const sorted = [...m.values].sort((x,y)=>x-y);
  assert.equal(sorted[2]+sorted[3],2*answers[5]);
  assert.equal(new Set(g.bank.map(f=>f.join(','))).size,5);
  assert.equal(new Set(tasks[6].answer).size,3);
  g.graphs.forEach(([k,b],i)=>{
    const [slope,offset] = g.bank[Number(tasks[6].answer[i])-1];
    assert.equal(b,offset);
    assert.equal(k+b,slope+offset);
  });
  assert.equal(a.alpha+2*answers[7],180);
  if (t.mode==='side') {
    assert.ok(4*t.side < t.value);
    assert.equal(t.side+2*answers[8],t.value);
  } else {
    assert.ok(2*t.side<t.value);
    assert.equal(2*t.value+t.side,answers[8]);
  }
  assert.ok(w.difference>0);
  assert.equal(answers[9]-w.moved-(answers[9]/w.ratio+w.moved),w.difference);
}

test('Every four-digit variant solves the stated problems and has one valid reason per anchor',()=>{
  const seen = new Set(), positions = {5:new Set(),8:new Set(),9:new Set()};
  for (let seed=1000;seed<=9999;seed++) {
    const tasks = buildVariant(seed);
    checkModel(tasks);
    for (const t of tasks) {
      const choice = t.anchor?.correctIdx;
      if (t.anchor) {
        positions[t.id].add(choice);
        assert.equal(t.anchor.optionIds[choice],({5:'raised',8:'sameSide',9:'inequality'})[t.id]);
        assert.equal(new Set(t.anchor.options).size,3);
      }
      const input = t.type==='matching'?match(t.answer):t.displayAnswer;
      const data = attempt(t,input,choice);
      assert.ok(filled(t,data));
      assert.equal(grade(t,data).status,'ok');
      const instance = t.key+JSON.stringify(t.params);
      if (seen.has(instance)) continue;
      seen.add(instance);
      for (const text of [t.promptHtml,t.extraHtml,t.solution,t.hint,...(t.anchor?.options||[])]) {
        assert.equal(typeof text,'string');
        assert.doesNotMatch(text,/NaN|undefined|Infinity/);
      }
      for (const [value,trap] of Object.entries(t.traps)) {
        const result = grade(t,attempt(t,value,choice));
        assert.equal(result.status,'err');
        assert.equal(result.errorId,trap.code);
        assert.ok(result.trapMsg && !result.trapMsg.includes('undefined'));
        assert.match(result.trainer.url,/^\/[a-z]/);
      }
      if (t.type==='matching') assert.equal(grade(t,attempt(t,t.demoError)).errorId,'axes');
    }
  }
  for (const all of Object.values(positions)) assert.equal(all.size,3);
});

test('Skips, partial matches, exact fractions, malformed numbers and doubts remain distinct',()=>{
  const tasks = buildVariant();
  for (const t of tasks) {
    assert.equal(grade(t,{}).status,'skip');
    assert.equal(filled(t,{}),false);
    const value = t.type==='matching'?match(t.answer):t.answer;
    assert.equal(grade(t,attempt(t,value,t.anchor?.correctIdx,true)).errorId,'doubt');
    if (t.anchor) {
      const shaky = grade(t,attempt(t,value,t.anchor.demoWrongIdx));
      assert.ok(shaky.primaryOk && !shaky.reliableOk && shaky.anchorFailMsg);
      assert.equal(shaky.status,'shaky');
      assert.equal(grade(t,attempt(t,value)).errorId,'unexplained');
    }
  }
  const graph = tasks[6];
  assert.equal(grade(graph,attempt(graph,{})).status,'skip');
  assert.equal(grade(graph,attempt(graph,{B:'3'})).errorId,'incomplete');
  assert.equal(grade(graph,attempt(graph,match('432'))).reliableOk,true);
  assert.equal(grade(graph,attempt(graph,match('142'))).errorId,'line');
  const d = tasks[0];
  for (const answer of ['9/2','4 1/2','+4,500','4.50']) assert.equal(grade(d,attempt(d,answer)).status,'ok');
  for (const bad of ['1/0','4,5 см','4 5','4.5e0','4,5+0','NaN','0xFF','__proto__']) {
    assert.equal(grade(d,attempt(d,bad)).errorId,'format');
  }
  assert.equal(grade(d,attempt(d,'4.50000000000001')).status,'err');
  assert.equal(grade(d,attempt(d,'-9/2')).errorId,'sign');
  assert.equal(grade(tasks[2],attempt(tasks[2],'—4')).status,'ok');
  assert.equal(grade(tasks[5],attempt(tasks[5],'23')).errorId,'range+upper');
});

test('Long replacement text does not alter an attempt, choice order or mistake code',()=>{
  const price = buildVariant(4321)[4];
  const data = attempt(price,price.params.discount,price.anchor.demoWrongIdx,true);
  const translated = buildVariant(4321,{price:params=>({
    ...ru.price(params),
    promptHtml:`${params.down}% off after ${params.up}% rise from ${params.price}`,
    options:{original:'first '.repeat(15),raised:'last '.repeat(15),increase:'extra '.repeat(15)}
  })})[4];
  assert.notEqual(price.promptHtml,translated.promptHtml);
  assert.deepEqual(price.anchor.optionIds,translated.anchor.optionIds);
  assert.deepEqual(grade(price,data),grade(translated,data));
  assert.equal(grade(price,data).errorId,'discount');
});
