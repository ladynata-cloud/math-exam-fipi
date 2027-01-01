'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = fs.existsSync(path.join(__dirname,'contrast.js')) ? __dirname : path.join(__dirname,'../ege-baza');
const model = require(path.join(dir,'contrast.js'));

test('All forty proportion questions have exact answers, different from the named traps', () => {
  const expected = [
    [[8,18],[12,27],[8,50],[18,32]],
    [[52200,40000],[43500,70000],[69600,30000],[39150,90000]],
    [[12,3],[18,2],[16,4],[27,3]],
    [[180,160],[240,250],[120,320],[320,500]],
    [[2,54],[4,80],[5,64],[3.2,24]]
  ];
  model.variants.forEach((group,i) => group.forEach((_,j) => {
    const cards = model.ratioPair(i,j);
    assert.deepEqual(cards.map(c => c.answer),expected[i][j]);
    for (const card of cards) { const [,target,actual] = model.compare(card,card.answer); assert.ok(Math.abs(target-actual) < 1e-8); }
    cards.forEach(({answer,traps}) => {
      assert.ok(!Object.hasOwn(traps,answer));
      assert.ok(Object.keys(traps).every(v => Number.isFinite(+v)));
    });
  }));
  assert.deepEqual(model.drafts.map(c => c.answer), [4,15,50000,10,30,3960]);
  assert.equal(model.numberInput('0,7'),0.7);
  for (const input of ['','0,','1,2,3','1e2','Infinity']) assert.equal(model.numberInput(input),null);
});

test('Every drawn segment obeys the monotone Hermite slope bounds', () => {
  for (const [id,knots] of Object.entries(model.curves)) {
    knots.slice(1).forEach(([x,y,k],i) => {
      const [x0,y0,k0] = knots[i], m = (y-y0)/(x-x0);
      assert.ok(x>x0 && m!==0);
      assert.ok([k/m,k0/m].every(n => n>=0 && n<=3),id+' at '+x);
    });
    const tags = knots.map(k => k[3]).filter(Boolean).join('');
    assert.equal(tags,id.startsWith('fipi') ? 'АБВГ' : 'АБВГДЕ');
  }
});

test('Height and derivative sets differ. Pair 1 cannot be solved by counting.', () => {
  for (let version=0;version<2;version++) {
    for (let index=0;index<5;index++) {
      const task = model.graphPair(index,version);
      const [a,b] = task.answers;
      assert.ok(a && b && a!==b);
      if (index===0) {
        assert.equal(a.length,3);
        assert.equal(b.length,3);
        assert.ok([1,2].includes([...a].filter(t => b.includes(t)).length));
      }
      if (index===2) {
        assert.ok(task.knots.some(([,y,k,t]) => t && k!==0 && y!==0));
        assert.ok([...a].every(t => task.knots.some(p => p[3]===t && p[1]===0)));
        assert.ok([...b].every(t => task.knots.some(p => p[3]===t && p[2]===0)));
      }
      if (index===4) {
        assert.equal(task.knots.find(p => p[3]===a)[2],0);
        assert.ok(task.knots.find(p => p[3]===b)[1]<0);
      }
      assert.match(task.feedback(1,a), /[а-я]/);
    }
  }
});

test('Matching uses stable semantic IDs, rejects blanks, and shuffles the correct code', () => {
  for (const task of [...model.matching, model.graphMatch(0), model.graphMatch(2)]) {
    assert.equal(new Set(task.options).size,5);
    for (const exam of [false,true]) {
      let prev;
      for (let i=0;i<25;i++) {
        const next = model.matrix(task,exam,prev);
        assert.equal(next.order.includes(4),!exam);
        assert.equal(new Set(next.code).size,4);
        assert.notDeepEqual(prev,next.order);
        assert.equal(model.gradeMatrix(next,'123'),null);
        assert.equal(model.gradeMatrix(next,next.code).correct,true);
        const swap = next.code[1]+next.code[0]+next.code.slice(2);
        assert.deepEqual(model.gradeMatrix(next,swap),{correct:false,count:2,first:0});
        prev = next.order;
      }
    }
  }
});

function fixture(mode, number, suffix = '') {
  const {JSDOM} = require('jsdom');
  const {window} = new JSDOM('<main></main>', {runScripts:'outside-only', url:'https://mathexam.space/ege-baza/'+suffix});
  const {document} = window;
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.HTMLDialogElement.prototype.showModal = function () {this.open = true;};
  window.HTMLDialogElement.prototype.close = function () {this.open = false;};
  const events = [];
  window.addEventListener('base-practice',e => events.push(e.detail));
  const errors = [];
  window.addEventListener('error',e => errors.push(e.message));
  const source = fs.existsSync(path.join(dir,'reference/exam-data.js')) ? dir : path.join(dir,'../base/ege-baza');
  window.eval(fs.readFileSync(path.join(source,'reference/exam-data.js'),'utf8'));
  window.eval(fs.readFileSync(path.join(dir,'contrast.js'),'utf8'));
  const mount = () => window.BaseContrast.mount(document.querySelector('main'),mode,number);
  mount();
  function click(...actions) {
    for (const action of actions) {
      const el = document.querySelector('[data-cx="'+action+'"]');
      assert.ok(el,action);
      el.dispatchEvent(new window.MouseEvent('click',{bubbles:true}));
      assert.deepEqual(errors,[]);
    }
  }
  function matchCode(index) {
    const labels = [...document.querySelectorAll('.cx-options button')].map(b => b.textContent.slice(2));
    return model.matching[index].options.slice(0,4).map(option => labels.indexOf(option)+1).join('');
  }
  const type = value => click(...[...value].map(d => 'digit:'+d));
  return {document, events, click, mount, matchCode, type};
}

test('No partial attempts, targeted feedback, in-page return, hint flag and new variants', () => {
  const {events,type,click,document,mount} = fixture('ratios',20);
  type('18,');
  click('check');
  assert.equal(events.length,0);
  click('digit:⌫','slot:1');
  type('18');
  click('check');
  assert.equal(events[0].answer,'18 / 18');
  assert.equal(events[0].code,'wrong-relation');
  assert.equal(document.querySelectorAll('meter').length,2);
  click('hint','dismiss');
  mount();
  click('digit:⌫','digit:⌫','digit:8','check');
  assert.equal(events[1].status,'solved_with_hint');
  click('again');
  type('12');
  click('slot:1');
  type('27');
  click('check');
  assert.equal(events[2].status,'solved_independent');
  click('tab:audit');
  type('25');
  click('check');
  assert.equal(events[3].code,'cross_mult_trusted');
});

test('Reference lookup is free. A correct 4×4 code waits for a reason.', () => {
  for (const [index,n] of [2,7,18].entries()) {
    const {events,click,document,matchCode,type} = fixture('match',n);
    click('sheet','ref:6','square:7','square:3');
    assert.match(document.querySelector('output').textContent,/5\s?329/);
    click('dismiss');
    type(matchCode(index));
    click('check');
    assert.equal(events[0].usedRefSheet,true);
    assert.equal(events[0].status,'solved_independent');
    click('tab:exam');
    type('11');
    click('check');
    assert.equal(events.length,1);
    type('11');
    click('check');
    assert.equal(events[1].correct,false);
    assert.equal(document.querySelector('[data-cx="anchor:0"]'),null);
    const code = matchCode(index);
    for (let i=0;i<4;i++) click('slot:'+i,'digit:'+code[i]);
    click('check');
    assert.equal(events.length,2);
    click('anchor:1');
    assert.equal(events[2].code,'elimination_caught');
    click('again','hint','tip:0','dismiss');
    type(matchCode(index));
    click('check','anchor:0');
    assert.equal(events[3].status,'solved_with_hint');
    assert.equal(events[3].number,n);
  }
});

test('Graph grips, diagnosis, lens, independent replay, and all submodes', () => {
  const {events,click,document} = fixture('graphs');
  click('point:Б','point:В','point:Е','pick:1:Б','pick:1:В','pick:1:Е','check');
  assert.equal(events[0].correct,false);
  assert.match(document.querySelector('.cx-result').textContent,/знак функции/);
  click('hint','point:А');
  assert.ok(document.querySelector('.cx-plot [stroke-dasharray]'));
  click('pick:1:В','pick:1:Е','pick:1:А','pick:1:Д','check');
  assert.equal(events[1].status,'solved_with_hint');
  click('again');
  model.graphPair(0,1).answers.forEach((set,i) => [...set].forEach(t => click('pick:'+i+':'+t)));
  click('check');
  assert.equal(events[2].status,'solved_independent');
  click('tab:matrix');
  assert.equal(document.querySelectorAll('.cx-options button').length,5);
  click('tab:audit','vote:0','check');
  assert.equal(events[3].correct,true);
});

test('Projection, clean links and challenges do not dispatch progress or retain student answers', () => {
  for (const suffix of ['?mode=class','?clean=1','?challenge=1']) {
    const {events,click,document,mount,type} = fixture('ratios',20,suffix);
    type('8');
    click('slot:1');
    type('18');
    click('check');
    assert.ok(document.querySelector('.cx-success'));
    assert.equal(events.length,0);
    mount();
    assert.equal(document.querySelector('.cx-success'),null);
  }
});
