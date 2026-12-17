'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const inline = html => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const book = read('books/oge-practice/index.html');
const proof = read('trainers/oge-task24-proofs.html');
const graphs = read('trainers/oge-task11-graphs-trainer.html');
const notes = read('trainers/oge-course-proof.js');
function section(src, from, to) {
  const start = src.indexOf(from), end = src.indexOf(to, start);
  assert.ok(start >= 0 && end > start, from);
  return src.slice(start, end);
}
test('Проверка синтаксиса сценариев', () => {
  for (const s of [notes, ...[book, proof, graphs].flatMap(inline)]) new vm.Script(s);
});

function trainer24() {
  const src = inline(proof)[0];
  const ctx = vm.createContext({
    document:{getElementById:()=>null}, rec(){}, renderTask(){},
    missOnce(){}, stripTags:t=>t
  });
  vm.runInContext([
    section(src, 'const DATA =', '/*__SHEET_MAP_START__'),
    'const byId=Object.fromEntries(TASKS.map(t=>[t.id,t]));',
    section(src, 'let ST=null;', 'function onSolved(){'),
    'function onSolved(){ ST.solvedNow=true; }',
    section(src, 'function useHint()', 'function nextTask()'),
    'function start(id,mode){ST={mode,qi:0,queue:[id]};loadTask();return ST}',
    'globalThis.tasks=TASKS;'
  ].join('\n'), ctx);
  return ctx;
}
test('№24. Исходный порядок для всей базы и независимые шаги в режиме «Обоснуй»', () => {
  const c = trainer24();
  const variants = {
    t1:[2,0,1,3], t2:[2,1,0,3,4], t3:[1,0,2,3,4], t4:[2,0,1,3], t5:[1,0,2],
    t8:[1,2,3,0,4], t9:[2,0,1,3], t10:[1,2,0,3,4], t13:[0,1,3,4,2,5,6],
    t14:[1,0,2,3], t17:[1,0,2,3,4], t19:[1,0,2,3], t20:[2,0,1,3]
  };
  assert.equal(c.tasks.length, 20);
  for (const t of c.tasks) {
    for (const order of [Array.from(t.steps.keys()), variants[t.id]].filter(Boolean)) {
      const s = c.start(t.id, 'justify');
      for (const i of order) {
        c.pickCard({type:'s',i});
        if (s.awaitJust != null) {
          assert.equal(s.awaitJust, i);
          c.pickJust(s.justPool.findIndex(o => o.ok));
        }
        assert.equal(c.activeLit(), t.steps[i].lit, t.id);
      }
      assert.equal(s.err, 0, t.id);
      assert.equal(s.solvedNow, true, t.id);
      assert.deepEqual([...s.order], order);
    }
  }
  assert.match(proof, /data-proof-step/);
  assert.match(notes, /node\.dataset\.proofStep/);
});
test('№24. Обоснование до предпосылок, повторный клик, подсказка и достройка', () => {
  const c = trainer24(), s = c.start('t14','study');
  const choose = i => c.pickCard({type:'s',i});
  choose(1); choose(1);
  assert.deepEqual([...s.order], [1]);
  assert.equal(s.err, 0);
  assert.match(c.proofQuestion(c.curTask()), /IA и IB/);
  choose(2);
  assert.equal(s.err, 1);
  c.hintPlace();
  assert.deepEqual([...s.order], [1,0]);
  c.surrender();
  assert.deepEqual([...s.order], [1,0,2,3]);
  assert.equal(s.gaveUp, true);
  c.start('t10','study');
  assert.match(c.curTask().given, /за точки <b>A<\/b> и <b>B<\/b> соответственно/);
});
test('№11. Тренировка и проверка без подсказки разделены, ошибку учитываем один раз', () => {
  const src = inline(graphs).join('\n'), state = {skills:{lin_k:{total:50,first:50}}};
  const rows = [], M1 = {};
  const c = vm.createContext({
    CP:{ext:()=>state, isObj:v=>!!v&&typeof v==='object'&&!Array.isArray(v), num:v=>Number(v)||0, saveExt:fn=>fn(state)},
    document:{createElement:()=>({})}, $:()=>({appendChild:el=>rows.push(el.innerHTML)}),
    M1, fbHide(){}, fb(){}, recordError(){}, renderProgressNotes(){}
  });
  vm.runInContext([
    section(src, 'const SKILLS = ', 'function recordError('),
    section(src, 'function m1Answer', '$("m1-hint").addEventListener'),
    section(src, 'function renderDiagnostics()', '/* сброс')
  ].join('\n'), c);
  function submit(hintStep, ...answers) {
    Object.assign(M1,{q:{skill:'lin_k', hints:[]}, hintStep, wrongs:0});
    for (const ok of answers) c.m1Answer({classList:{add(){}}},{ok});
  }
  function status() { rows.length=0; c.renderDiagnostics(); return rows[0]; }
  for (let i=0;i<3;i++) submit(1,true);
  assert.equal(state.skills.lin_k.total,53);
  assert.match(status(), /мало данных/);
  submit(0,false,false,true);
  assert.equal(state.withoutHelp.lin_k.total,1);
  assert.equal(state.withoutHelp.lin_k.first,0);
  for (let i=0;i<3;i++) submit(0,true);
  assert.match(status(), /почти получается/);
  submit(0,true);
  assert.match(status(), /освоено/);
  assert.match(status(), /4 из 5/);
  submit(0,false);
  assert.match(status(), /4 из 6/);
});
test('С. 63. Соответствие вершин, периметр и переход к доказательству по первому признаку', () => {
  const data = JSON.parse(section(book, 'id="bank">', '</script>').slice('id="bank">'.length));
  const problems = data.find(r=>r.key==='d03').problems;
  assert.deepEqual(problems.map(p=>p.answer),['7','11',String(37-9-12)]);
  assert.match(problems[1].question, /Найди DE/);
  assert.match(problems[2].question, /Периметр/);
  const help = vm.runInNewContext(section(book,'function geometryHelp','function algebraHelp')+'\ngeometryHelp');
  for (let i=0;i<3;i++) {
    const steps = help('d03',i);
    assert.equal(steps.length,3);
    for (const s of steps) {
      assert.equal(s.options.length,3);
      assert.ok(s.options[s.answer]);
      assert.ok(s.hints.every((h,n)=>n===s.answer || h.length>10));
      assert.ok(s.svg.includes(i===1?'DFE':'DEF'));
    }
    assert.equal(steps[0].options[steps[0].answer], i===1?'∠B и ∠F':'∠B и ∠E');
  }
  assert.ok(book.includes('oge-task24-proofs.html#sas'));
  assert.match(proof, /location.hash==='#sas'\)startStudy\('t16'\)/);
  const c = trainer24();
  c.start('t16','study');
  assert.match(c.curTask().steps[1].text||c.curTask().steps[1].t, /по двум сторонам и углу между ними/);
});
