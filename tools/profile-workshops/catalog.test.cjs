'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {catalog, stages, lessonStages, sheets, practiceCards, getLesson, getProblem, readRoute} =
  require('../../assets/profile-workshops/catalog.js');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');

const fromURL = (n, query) => readRoute(n,new URLSearchParams(query));
const nonempty = item => typeof item === 'string' && !!item.trim();

test('Direct links open a known topic, a fixed practice card or a pupil sheet', async () => {
  assert.deepEqual(Object.keys(catalog),['14','17','18','19']);
  assert.deepEqual(stages.map(([id]) => id),['try','steps','solve','again']);
  assert.deepEqual(sheets.map(s => s.stage),['solve','again','challenge']);
  for (const number of Object.keys(catalog)) {
    const n = Number(number), topics = {n,kind:'topics'};
    assert.deepEqual(fromURL(n,'proof=topics'),topics);
    for (const stage of ['pair-a','pair-b']) {
      const pair = {kind:'pair',n,stage};
      assert.deepEqual(fromURL(n,'proof='+stage),pair);
      assert.deepEqual(fromURL(n,'proof='+stage+'&method=section&card=3'),pair);
    }
    assert.equal(fromURL(n,'proof=pair-c'),null);
    for (const stage of stages.map(([id]) => id)) {
      for (const [method] of catalog[n].topics) {
        const query = 'proof='+stage+(method ? '&method='+method : '');
        assert.deepEqual(fromURL(n,query),{kind:'lesson',n,method,stage});
      }
      assert.deepEqual(fromURL(n,'proof='+stage+'&method=unknown'),topics);
    }
    assert.deepEqual(fromURL(n,'proof=quick'),{kind:'lesson',n,stage:'quick',method:''});
    assert.deepEqual(fromURL(n,'proof=quick&method=section'),fromURL(n,'proof=quick'));
    const first = {kind:'sheet',n,sheet:1};
    assert.deepEqual(fromURL(n,'proof=sheet'),first);
    assert.deepEqual(fromURL(n,'proof=sheet&sheet=4'),first);
    for (const {sheet} of sheets)
      assert.deepEqual(fromURL(n,'proof=sheet&sheet='+sheet),{kind:'sheet',n,sheet});
    for (const card of ['',0,-1,'01','1.5',16]) assert.deepEqual(fromURL(n,'proof=mix&card='+card),topics);
    assert.equal(fromURL(n,'proof=challenge'),null);
    assert.equal(fromURL(n,''),null);
    assert.throws(() => getLesson(n,'unknown'),/Unknown topic/);
    await assert.rejects(getProblem(n,'unknown'),/Unknown problem/);
  }
  for (const other of [0,1,13,16,20,'']) {
    assert.equal(fromURL(other,'proof=topics'),null);
    assert.throws(() => getLesson(other,''),/Unknown topic/);
    await assert.rejects(getProblem(other,''),/Unknown problem/);
  }
});

test('20 lessons and 60 distinct practice cards, each with written proof and targeted feedback', async () => {
  const unique = new Set();
  function register(task) {
    const condition = task.problem.join(' ').replace(/\s+/g,' ');
    assert.ok(!unique.has(condition),'Repeated condition: '+condition);
    unique.add(condition);
    assert.ok(task.problem.every(nonempty) && task.solution.length >= 2 && task.solution.every(nonempty));
  }
  for (const [number,{topics}] of Object.entries(catalog)) {
    const n = Number(number), cards = practiceCards(n);
    assert.equal(topics.length,5);
    assert.equal(topics[0][0],'');
    assert.deepEqual(cards.map(c => c.card),Array.from({length:15},(_,i) => i+1));
    for (const {stage} of sheets) {
      assert.deepEqual(cards.filter(c => c.stage===stage).map(c => c.method).sort(),topics.map(t => t[0]).sort());
    }
    for (const [method,title,focus,firstSignal] of topics) {
      const {lesson,mountExperiment} = await getLesson(n,method);
      assert.ok([title,focus,lesson.signal || firstSignal,lesson.goal].every(nonempty));
      assert.equal(typeof mountExperiment,'function');
      const {guided} = lesson;
      register(guided);
      const bridge = !method && (n === 18 || n === 19);
      assert.equal(lessonStages(n,method).length,bridge ? 5 : 4);
      assert.equal(!!lesson.bridge,bridge);
      assert.deepEqual(fromURL(n,'proof=bridge&method='+method),
        bridge ? {kind:'lesson',n,stage:'bridge',method} : null);
      if (bridge) register(lesson.bridge);
      assert.ok(guided.recall.length > 1 && guided.recall.every(nonempty));
      assert.ok(guided.critique.length === 3 && guided.critique.every(nonempty));
      assert.ok(guided.steps.length >= 5);
      for (const step of [lesson.experiment,...guided.steps]) {
        assert.ok([step.ask,step.hint].every(nonempty));
        assert.ok(step.options.length >= 2 && new Set(step.options).size === step.options.length);
        assert.ok(step.options.every(nonempty) && step.feedback.every(nonempty));
        assert.equal(step.feedback.length,step.options.length);
        assert.ok(Number.isInteger(step.correct) && nonempty(step.options[step.correct]));
      }
    }
    for (const card of cards) {
      const {stage,method} = card;
      assert.equal(stage === 'challenge',card.card > 10);
      assert.deepEqual(fromURL(n,'proof=mix&card='+card.card),{kind:'mix',n,...card});
      const {lesson} = await getLesson(n,method);
      const task = stage === 'challenge' ? await getProblem(n,method)
        : stage === 'solve' ? lesson.independent : lesson.transfer;
      register(task);
      assert.ok(task.hints.length === (n===17 && !method && stage==='again' ? 4 : 3) && task.hints.every(nonempty));
      assert.ok(task.checklist.length >= 3 && task.checklist.every(nonempty));
      assert.ok(task.label && task.answer.length <= 40);
      assert.ok(checkAnswer(task,task.answer)[0]);
      if (stage === 'solve') {
        const step = task.calculation;
        assert.ok(step && [step.ask,step.label,step.answer,step.hint,step.explanation].every(nonempty));
        assert.ok(checkAnswer(step,step.answer)[0]);
        assert.equal(checkAnswer(task,step.answer)[0],false,'Intermediate number leaked the final answer');
        assert.equal(checkAnswer(step,task.answer)[0],false);
        assert.ok(Object.keys(step.mistakes).length>=2);
        for (const [input,message] of Object.entries(step.mistakes))
          assert.deepEqual(checkAnswer(step,input),[false,message]);
        assert.deepEqual(checkAnswer(step,'314159'),[false,step.hint]);
      } else assert.equal(task.calculation,undefined);
      for (const input of ['', ' ', '1/0', '...', '1 2', '1/2/3', '1e0']) {
        assert.equal(checkAnswer(task,input)[0],false);
      }
      assert.ok(Object.keys(task.mistakes).length >= 3);
      for (const [wrong,help] of Object.entries(task.mistakes)) {
        assert.ok(nonempty(help));
        assert.deepEqual(checkAnswer(task,wrong),[false,help]);
      }
    }
  }
  assert.equal(unique.size,82);
});

test('Exact values and a Russian decimal comma, with no rounding or accidental concatenation', () => {
  const task = {answer:'3/4', mistakes:{'2/3':'Сравни катеты.'}};
  for (const input of ['3 / 4', '+6/8', '0,75', '0.7500', '03⁄04', ' 0,75 '])
    assert.ok(checkAnswer(task,input)[0],input);
  for (const input of ['3/04,0','3:4','3 / 4 0','3 0/40','0,7500000000000000001','-3/4'])
    assert.equal(checkAnswer(task,input)[0],false,input);
  assert.deepEqual(checkAnswer(task,'4/6'),[false,task.mistakes['2/3']]);
  const angle = {answer:'-9/41',mistakes:{}};
  for (const input of ['− 9/41','9/−41','+9 / − 41','-18/+82'])
    assert.ok(checkAnswer(angle,input)[0],input);
  for (const input of ['9/−0','9 / 0','9/−4 1','− 9/−41'])
    assert.equal(checkAnswer(angle,input)[0],false,input);
});

test('Equivalent forms of a parameter interval respect both boundaries', async () => {
  const {lesson:{transfer:task}} = await getLesson(18,'roots');
  assert.equal(task.answer,'[2;4)');
  for (const input of ['4 > а >= 2','2,0 ≤ a < 4,0','[02;04)','[4/2;8/2)','a ∈ [2; 4)','[2,4)'])
    assert.ok(checkAnswer(task,input)[0],input);
  for (const input of ['a = 2 ≤ a < 4','a ∈ 2 ≤ a < 4','(2;4)','[2;4]','[2,01;4)','[2;4,1)','4 ≥ a ≥ 2','[1/0;4)'])
    assert.equal(checkAnswer(task,input)[0],false,input);
});

test('Sets, singleton parameters and invalid extra candidates', async () => {
  const log = await getProblem(18,'domain'), system = await getProblem(18,'symmetry');
  for (const input of ['9;5;-5;-9','а ∈ {−9;−5;5;9}', '9;9;10/2;-9;-5,0',
    '±5; ±9','a ∈ {±5; ±9}','±10/2;±9,00','±5;9;−9'])
    assert.ok(checkAnswer(log,input)[0],input);
  for (const input of ['{5;9}','-9;-5;5;9;','-9;-5;5;9;0','±5;9','±5;±-9','±5;±9/0','±5;±9;±1'])
    assert.equal(checkAnswer(log,input)[0],false,input);
  for (const input of ['1','а = 1','a=3/3'])
    assert.ok(checkAnswer(system,input)[0]);
  for (const input of ['1;7','{7;1}','a = 7; 1','а ∈ {2/2; 7}'])
    assert.deepEqual(checkAnswer(system,input),[false,system.mistakes['{1;7}']]);
  const {lesson:{independent}} = await getLesson(18,'degree');
  assert.ok(checkAnswer(independent,'а = −1')[0]);
  const {lesson:{transfer}} = await getLesson(18,'symmetry');
  assert.ok(checkAnswer(transfer,'а = 5')[0]);
  for (const input of ['а ∈ {5}','{5}','{10/2;5}']) assert.ok(checkAnswer(transfer,input)[0],input);
  for (const input of ['{5;6}','а ∈ 5','{5;±5}']) assert.equal(checkAnswer(transfer,input)[0],false,input);
  assert.deepEqual(checkAnswer(transfer,'a = ±5'),checkAnswer(transfer,'5;−5'));
  assert.equal(checkAnswer(transfer,'±5')[0],false);
});
test('№18 — the input label never tells which kind of set to find', async () => {
  const labels = new Set();
  for(const {stage,method} of practiceCards(18)) {
    const {lesson}=await getLesson(18,method);
    const task=stage==='challenge' ? await getProblem(18,method) :
      stage==='solve' ? lesson.independent : lesson.transfer;
    labels.add(task.label);
    assert.match(task.problem.at(-1),/^б\)/);
    assert.match(task.label,/число.*через точку с запятой.*промежуток.*неравенство/);
  }
  assert.equal(labels.size,1);
});
test('62 written prompts and one missing justification for each topic', async () => {
  const seen = new Set();
  const expectLine = {
    14:[2,3,5,4,3], 17:[3,2,2,4,4], 18:[2,4,3,2,3], 19:[3,2,3,3,3]
  };
  for (const n of [14,17,18,19]) {
    for (const [index,[method]] of catalog[n].topics.entries()) {
      const {lesson} = await getLesson(n,method);
      const fresh = await getProblem(n,method);
      const tasks = [lesson.independent,lesson.transfer,lesson.bridge,fresh].filter(Boolean);
      for (const task of tasks) {
        assert.ok(task.prompt && task.prompt.endsWith('?'));
        assert.ok(!task.hints.includes(task.prompt));
        assert.ok(!seen.has(task.prompt));
        seen.add(task.prompt);
      }
      const diagnoses = tasks.flatMap(task => task.diagnosis || []);
      assert.equal(diagnoses.length,1);
      const [{line,sample,ask,explanation}] = diagnoses;
      assert.equal(line,expectLine[n][index]);
      assert.ok(line<=sample.length && sample.length<=5);
      assert.ok(sample.every(nonempty) && ask.endsWith('?'));
      assert.equal(explanation.length,n===18 && !method ? 4 : 3);
      assert.ok(explanation.every(nonempty));
    }
  }
  assert.equal(seen.size,62);
});
