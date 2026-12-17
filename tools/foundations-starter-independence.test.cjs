'use strict';

const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const ids = ['place-value', 'decimal-ops', 'fraction-meaning', 'fraction-add', 'ratio', 'proportion'];
const map = require('../learning/preparation-map.js');
const sources = ['grades-56-content.js', 'route56-corridor.js', 'grades-56-engine.js', 'grades-56.js']
  .map(name => ({ name, body: readFileSync(path.join(root, 'foundations', name), 'utf8') }));

function session(storage = new Map()) {
  const sandbox = {
    LearningPreparation: map,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    addEventListener() {}, dispatchEvent() {},
    CustomEvent: class { constructor(type) { this.type = type; } }
  };
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  for (const {name, body} of sources) vm.runInContext(body, context, {filename:name});
  return { course: context.MathExamFoundation56, lessons: context.MathExamFoundation56Content };
}

// The browser-facing course controller, freshly initialized in every test, is
// the grading boundary. Tests send pupil input without invoking the grader.
for (const id of ids) {
  test(id + ': a corrected probe or a worked example cannot grant independent credit', () => {
    const { course, lessons } = session();
    const lesson = lessons.find(item => item.id === id);
    course.act('choose', id);
    for (const value of ['', ' ', '3/0', 'NaN', '1+1']) {
      course.act('answer', value);
      assert.notEqual(course.view().statuses[id], 'independent');
    }
    if (course.view().stage === 'probe') {
      if (course.view().canNext) course.act('next');
      else course.act('skipProbe');
    }
    assert.equal(course.view().stage, 'worked');
    if (id === 'fraction-add') {
      const step = course.view().scaffold.step;
      course.act('micro', '5');
      assert.equal(course.view().scaffold.step, step, 'an incorrect denominator leaves the model at the same step');
      for (const value of ['6','3','2']) course.act('micro', value);
      assert.equal(course.view().scaffold.done, true);
    }
    course.act('next');
    if (course.view().corridor) course.act('bounds', id === 'decimal-ops' ? {low:'3',high:'4'} : {low:'-100000',high:'100000'});
    course.act('hint');
    course.act('answer', lesson.practice.answer);
    assert.equal(course.view().canNext, true);
    course.act('next');
    if (id === 'decimal-ops') {
      assert.equal(course.view().stage, 'carry');
      for (const value of ['3', '5']) {
        course.act('warmExchange');
        course.act('warmRemainder', value);
      }
    }
    assert.equal(course.view().stage, 'transfer');
    const variant = course.view().transferIndex;
    course.act('answer', Object.keys(lesson.transfer[variant].wrong)[0]);
    assert.equal(course.view().canNext, false);
    course.act('answer', lesson.transfer[variant].answer);
    if (course.view().stage !== 'done') course.act('next');
    assert.equal(course.view().statuses[id], 'supported', 'correction counts as supported evidence');
    course.act('retry');
    assert.notEqual(course.view().transferIndex, variant, 'a second independent attempt uses a fresh prompt');
    course.act('answer', lesson.transfer[course.view().transferIndex].answer);
    if (course.view().stage !== 'done') course.act('next');
    assert.equal(course.view().statuses[id], 'independent', 'the new unassisted solution earns independent evidence');
  });
}

test('all six lessons expose actual public practice destinations', () => {
  const { course, lessons } = session();
  assert.deepEqual(Array.from(lessons, item => item.id), ids);
  for (const lesson of lessons) {
    course.act('choose', lesson.id);
    const links = course.view().practiceLinks;
    assert(links.length >= 2, lesson.id);
    assert.equal(new Set(links.map(link => link.href)).size, links.length);
    for (const link of links) {
      const url = new URL(link.href, 'https://mathexam.space/');
      assert.equal(url.origin, 'https://mathexam.space');
      assert(!url.pathname.startsWith('/learning/'), 'a public activity opens without a pupil account');
      const local = path.join(root, decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
      assert(existsSync(local), lesson.id + ': ' + link.href);
    }
  }
});

// Checked from each visible problem, in diagnostic/practice/transfer order.
// Integer ratios avoid importing the product parser or its expected answers.
const independentAnswers = {
  'place-value': [[4, 1], [5, 1], [12 * 100 + 63, 100], [7 * 1000 + 80, 1000]],
  'decimal-ops': [[150 + 24, 100], [320 + 15, 100], [580 + 142, 100], [436 + 205, 100], [785 + 136, 100], [276 + 358, 100]],
  'fraction-meaning': [[4, 2], [6 * 2, 3], [10 * 2, 5], [12 * 3, 4]],
  'fraction-add': [[3 + 2, 6], [2 + 1, 6], [4 + 3, 10], [1 + 2, 8]],
  ratio: [[15, 1 + 2], [24 * 5, 3 + 5], [100 * 4, 4 + 1], [60 * 2, 2 + 1]],
  proportion: [[80, 2], [160 * 7, 4], [60 * 5, 3], [210 * 4, 120]]
};

function ratio(input) {
  const literal = String(input).trim().replace(',', '.');
  if (/^[+-]?\d+\/[1-9]\d*$/.test(literal)) return literal.split('/').map(BigInt);
  assert.match(literal, /^[+-]?\d+(\.\d+)?$/, 'a single numerical answer is required: ' + input);
  const [whole, decimal = ''] = literal.split('.');
  return [BigInt(whole + decimal), 10n ** BigInt(decimal.length)];
}
const equal = ([a, b], [c, d]) => BigInt(a) * BigInt(d) === BigInt(b) * BigInt(c);

for (const [id, expected] of Object.entries(independentAnswers)) {
  test(id + ': every scored answer and named misconception agrees with independent arithmetic', () => {
    const { lessons } = session(), lesson = lessons.find(item => item.id === id);
    const items = [lesson.probe, lesson.practice, ...lesson.transfer];
    assert.equal(new Set(items.map(item => item.prompt)).size, expected.length, 'each prompt is a distinct task');
    for (const [index, question] of items.entries()) {
      assert(equal(ratio(question.answer), expected[index]), question.prompt);
      assert(question.hint.trim(), question.prompt + ': general hint');
      const feedback = Object.entries(question.wrong);
      assert(feedback.length, question.prompt + ': misconception feedback');
      for (const [wrong, hint] of feedback) {
        assert(!equal(ratio(wrong), expected[index]), question.prompt + ': wrong-answer key ' + wrong);
        assert(hint.trim(), question.prompt + ': feedback for ' + wrong);
      }
    }
  });
}

test('the diagnostic accepts decimal-comma and equivalent-fraction forms without rounding a near miss', () => {
  for (const [input, correct] of [['4',true], ['4,00',true], ['8/2',true], ['4.0000001',false],
    ['4/0',false], ['3 + 1',false], ['Infinity',false], ['',false]]) {
    const { course } = session();
    course.act('choose', 'place-value');
    course.act('answer', input);
    const state = course.view();
    assert.equal(state.feedback?.kind === 'correct', correct, input || '(empty)');
    assert.notEqual(state.statuses['place-value'], 'independent', 'the diagnostic only chooses the teaching path');
  }
});

test('an unreadable previous save starts a usable diagnostic and preserves unrelated keys', () => {
  const storage = new Map([['mathExamFoundations.grade56.v1','{"broken":'], ['mathExamFoundations.visits.v1','older visits']]);
  const { course } = session(storage);
  assert.equal(course.view().stage, 'probe');
  course.act('answer', '4');
  assert.equal(course.view().feedback.kind, 'correct');
  assert.equal(storage.get('mathExamFoundations.visits.v1'), 'older visits');
});

test('repeating the two used transfer tasks cannot turn supported evidence into independent evidence', () => {
  const storage = new Map();
  const {course, lessons} = session(storage);
  const lesson = lessons[0];
  course.act('answer', lesson.probe.answer);
  course.act('next');
  for (let variant = 0; variant < 2; variant++) {
    assert.equal(course.view().transferIndex, variant);
    course.act('hint');
    course.act('answer', lesson.transfer[variant].answer);
    course.act('next');
    assert.equal(course.view().statuses[lesson.id], 'supported');
    course.act('retry');
  }
  const restored = session(storage).course;
  restored.act('retry');
  restored.act('answer', lesson.transfer[1].answer);
  assert.equal(restored.view().stage, 'done');
  assert.equal(restored.view().statuses[lesson.id], 'supported');
});


test('typing in a stale tab preserves a later completed lesson and its independent result', () => {
  const storage = new Map(), first = session(storage), stale = session(storage);
  first.course.act('answer', '4');
  first.course.act('next');
  first.course.act('answer', '12,63');
  first.course.act('next');
  assert.equal(first.course.view().stage, 'done');
  stale.course.act('draft', '3');
  const restored = session(storage).course.view();
  assert.equal(restored.stage, 'done');
  assert.equal(restored.statuses['place-value'], 'independent');
});

test('transfer distinguishes unreadable input, corrections and requested help through a reload', () => {
  const id = 'fraction-add', key = 'mathExamFoundations.grade56.v1';
  for (const [actions, mark] of [
    [[], 'independent'], [['1/3'], 'corrected'], [['7/0'], 'independent'],
    [['hint'], 'hint'], [['hint','1/3'], 'both'], [['1/3','hint'], 'both']
  ]) {
    const storage = new Map(), {course} = session(storage);
    course.act('choose', id);
    course.act('answer', '5/6');
    course.act('next');
    for (const step of actions) step === 'hint' ? course.act('hint') : course.act('answer', step);
    course.act('answer', '7:/10');
    assert.match(course.view().feedback.text, /не считается попыткой/);
    const resumed = session(storage).course;
    resumed.act('answer', '14/20');
    resumed.act('next');
    const result = session(storage).course.view();
    assert.equal(result.attempts[id][0], mark);
    assert.equal(result.statuses[id], mark === 'independent' ? 'independent' : 'supported');
    assert.deepEqual(Object.keys(result.statuses), ids);
    const previous = JSON.parse(storage.get(key));
    delete previous.state.records[id].reasons;
    storage.set(key, JSON.stringify(previous));
    assert.equal(session(storage).course.view().attempts[id][0], result.statuses[id]);
  }
});

test('one unseen repeat after success keeps the first outcome and never recycles a solved task', () => {
  const storage = new Map(), {course} = session(storage), id = 'fraction-add';
  course.act('choose', id);
  course.act('answer', '5/6');
  course.act('next');
  course.act('answer', '7/10');
  course.act('next');
  assert.equal(course.view().canRetry, true);
  course.act('retry');
  assert.equal(course.view().transferIndex, 1);
  assert.equal(course.view().feedback, null);
  assert.equal(course.view().draft, '');
  course.act('hint');
  course.act('answer', '3/8');
  course.act('next');
  const resumed = session(storage).course;
  resumed.act('retry');
  assert.equal(resumed.view().stage, 'done');
  assert.equal(resumed.view().statuses[id], 'independent');
  assert.deepEqual(Array.from(resumed.view().attempts[id]), ['independent','hint']);
});

test('a stale input cannot answer or request help for the next exercise in another tab', () => {
  const storage = new Map();
  const a = session(storage).course, b = session(storage).course;
  a.act('answer','4'); a.act('next');
  const snapshot = Array.from(storage.values());
  assert.equal(b.act('answer','4').refreshed,true);
  assert.equal(b.view().stage,'transfer');
  assert.equal(b.view().draft,'');
  assert.deepEqual(Array.from(storage.values()),snapshot);
  a.act('answer','12,63');a.act('next');a.act('retry');
  assert.equal(b.act('hint').refreshed,true);
  assert.equal(b.view().transferIndex,1);
  assert.equal(b.view().feedback,null);
  a.act('answer','7,08');a.act('next');
  const latest = session(storage).course.view();
  assert.deepEqual(Array.from(latest.attempts['place-value']), ['independent','independent']);
  assert.equal(latest.canRetry,false);
});

test('same-phase edits keep the newer draft, fraction steps and estimate', () => {
  const store = new Map(), a=session(store).course, b=session(store).course;
  a.act('draft','2');
  assert.equal(b.act('draft','8')?.refreshed,true);
  assert.equal(b.view().draft,'2');
  b.act('draft','4');
  assert.equal(session(store).course.view().draft,'4');
  a.act('choose','fraction-add');
  a.act('skipProbe');
  const staleSteps=session(store).course;
  a.act('micro','6');a.act('micro','3');
  assert.equal(staleSteps.act('micro','5').refreshed,true);
  assert.equal(staleSteps.view().scaffold.step,2);
  a.act('micro','2');a.act('next');
  const staleBounds=session(store).course;
  a.act('bounds',{low:'1/3',high:'2/3'});
  assert.equal(staleBounds.act('boundsDraft',{low:'0',high:'1'}).refreshed,true);
  const corridor=session(store).course.view().corridor;
  assert.equal(corridor.step,'answer');
  assert.equal(corridor.low,'1/3');
  assert.equal(corridor.high,'2/3');
});

test('two lessons have independent drafts, storage failure keeps the current in-memory lesson usable',()=>{
  const store=new Map(), a=session(store).course,b=session(store).course;
  a.act('draft','4');
  b.act('choose','ratio'); b.act('draft','5');
  a.act('answer','4');
  assert.equal(a.view().canNext,true);
  const restored=session(store).course;
  restored.act('choose','ratio');
  assert.equal(restored.view().draft,'5');
  const blocked={get(){throw Error('blocked')},set(){throw Error('blocked')}};
  const c=session(blocked).course;
  c.act('answer','4'); c.act('next');c.act('answer','12,63');c.act('next');
  assert.equal(c.view().storageOK,false);
  assert.equal(c.view().statuses['place-value'],'independent');
});

test('first transfer results retain their order even when the second task used help', () => {
  for(const id of ids){
    const storage=new Map(), {course,lessons}=session(storage);
    const lesson=lessons.find(l=>l.id===id);
    course.act('choose',id);course.act('answer',lesson.probe.answer);course.act('next');
    if(id==='decimal-ops') for(const v of ['3','5']){course.act('warmExchange');course.act('warmRemainder',v)}
    assert.equal(course.view().stage,'transfer');
    course.act('answer',lesson.transfer[0].answer);course.act('next');course.act('retry');
    const next=id==='decimal-ops'?2:1;
    assert.equal(course.view().transferIndex,next);
    course.act('hint');course.act('answer',lesson.transfer[next].answer);course.act('next');
    const restored=session(storage).course;
    assert.deepEqual(Array.from(restored.view().attempts[id]).filter(Boolean),['independent','hint']);
    assert.equal(restored.view().canRetry,id==='decimal-ops');
    if(id==='decimal-ops'){
      restored.act('retry');
      assert.equal(restored.view().transferIndex,3);
      restored.act('answer','6,34');restored.act('next');
      assert.equal(restored.view().canRetry,false);
      assert.deepEqual(Array.from(restored.view().attempts[id]),['independent',null,'hint','independent']);
    }
  }
});

test('readable but full storage keeps attempts and drafts in this tab across lesson changes',()=>{
  const disk=new Map();
  let full=false;
  const store={get:k=>disk.get(k),set(k,value){if(full)throw Error('QuotaExceededError');disk.set(k,value)}};
  const c=session(store).course;
  c.act('answer','4');c.act('next');
  const before=Array.from(disk.values());
  full=true;
  c.act('hint');c.act('answer','12,63');c.act('next');
  assert.equal(c.view().storageOK,false);
  assert.deepEqual(Array.from(c.view().attempts['place-value']),['hint',null]);
  c.act('choose','fraction-add');c.act('draft','3/8');
  c.act('choose','place-value');
  assert.equal(c.view().stage,'done');
  assert.deepEqual(Array.from(c.view().attempts['place-value']),['hint',null]);
  assert.deepEqual(Array.from(disk.values()),before);
  assert.equal(session(disk).course.view().stage,'transfer');
  c.act('choose','fraction-add');
  assert.equal(c.view().draft,'3/8');
  full=false;
  c.act('choose','place-value');
  assert.equal(c.view().storageOK,true);
  const again=session(disk).course;
  assert.deepEqual(Array.from(again.view().attempts['place-value']),['hint',null]);
  assert.equal(again.act('choose','fraction-add').draft,'3/8');
});

test('an unsaved tab must not replace another tab’s completed answer',()=>{
  const disk=new Map();
  const a=session(disk).course;
  a.act('answer','4');a.act('next');
  let full=true;
  const b=session({get:k=>disk.get(k),set(k,v){if(full)throw Error('quota');disk.set(k,v)}}).course;
  b.act('hint');b.act('choose','fraction-add');
  a.act('answer','12,63');a.act('next');
  full=false;
  b.act('choose','place-value');
  assert.equal(b.view().stage,'done');
  assert.deepEqual(Array.from(b.view().attempts['place-value']),['independent',null]);
  assert.deepEqual(Array.from(session(disk).course.view().attempts['place-value']),['independent',null]);
});

test('reselecting the same lesson refreshes both estimated bounds before editing either one',()=>{
  const storage=new Map(), a=session(storage).course;
  a.act('choose','fraction-add');a.act('skipProbe');
  for(const answer of ['6','3','2'])a.act('micro',answer);
  a.act('next');
  const b=session(storage).course;
  a.act('boundsDraft',{low:'1/3',high:'2/3'});
  const updated=b.act('choose','fraction-add');
  assert.equal(updated.refreshed,true);
  assert.equal(updated.corridor.low,'1/3');
  assert.equal(updated.corridor.high,'2/3');
  b.act('boundsDraft',{low:'0',high:updated.corridor.high});
  assert.equal(session(storage).course.view().corridor.high,'2/3');
});

test('a persistent read failure does not write an unverified snapshot over another tab',()=>{
  const disk=new Map(), a=session(disk).course;
  a.act('answer','4');a.act('next');
  const b=session({get(){throw Error('denied')},set(k,v){disk.set(k,v)}}).course;
  b.act('draft','3');
  assert.equal(b.view().storageOK,false);
  assert.equal(session(disk).course.view().stage,'transfer');
});

test('a single failed read cannot move a stale answer to the next exercise',()=>{
  const disk=new Map(), a=session(disk).course;
  let failures=0, reads=0;
  const b=session({
    get(k){reads++;if(failures){failures--;throw Error('read blocked')}return disk.get(k)},
    set:(k,v)=>disk.set(k,v)
  }).course;
  a.act('answer','4');a.act('next');
  const snapshot=Array.from(disk.values());
  reads=0;failures=1;
  assert.equal(b.act('answer','4').refreshed,true);
  assert.equal(reads,2);
  assert.equal(b.view().stage,'transfer');
  assert.equal(b.view().feedback,null);
  assert.deepEqual(Array.from(disk.values()),snapshot);
  reads=0;
  b.act('answer','12,63');
  assert.equal(reads,1);
  b.act('next');
  assert.equal(session(disk).course.view().statuses['place-value'],'independent');
});

test('if neither read succeeds, no later read in that action can switch the exercise',()=>{
  const disk=new Map(), a=session(disk).course;
  let failures=0;
  const b=session({
    get(k){if(failures){failures--;throw Error('read blocked')}return disk.get(k)},
    set:(k,v)=>disk.set(k,v)
  }).course;
  a.act('answer','4');a.act('next');
  const saved=Array.from(disk.values());
  failures=2;
  b.act('answer','4');
  assert.equal(b.view().storageOK,false);
  assert.deepEqual(Array.from(disk.values()),saved);
  assert.equal(b.act('next').refreshed,true);
  assert.equal(b.view().stage,'transfer');
  assert.equal(b.view().feedback,null);
});
