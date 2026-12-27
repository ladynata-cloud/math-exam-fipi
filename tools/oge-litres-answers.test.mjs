// Node regression checks against the actual inline code in the four book trainers.
import assert from 'node:assert/strict';
import test from 'node:test';
import {loadTrainer, readTrainer} from './oge-geometry-contract.lib.mjs';

function answers(name, exported) {
  const path = 'trainers/oge-task' + name + '.html';
  // Retain the trainer's lexical scope. No production global or duplicate parser.
  const html = readTrainer(path).replace('function parseAns(', 'window.bookProbe = {' + exported + '}; function parseAns(');
  return loadTrainer(path, {html}).run('window.bookProbe');
}

test('10. Explicit fractions, including spaced slash, never joined whole parts', () => {
  const {parseAns} = answers('10-probability', 'parseAns');
  for (const s of ['1 6/20', '1 6 / 20', '16/00', '1, 6', '']) assert.equal(parseAns(s), null);
  assert.deepEqual(parseAns('16 / 20'), parseAns('0,8'));
});

test('12. Unit feedback does not reveal correctness or confuse force and temperature', () => {
  const {parseAns, unitFeedback} = answers('12-formulas-trainer', 'parseAns,unitFeedback');
  for (const s of ['2 136,4','2e3','3/4','12,','1 1/2']) assert.equal(parseAns(s).value, null);
  for (const target of ['F','P']) {
    const task = {target, story:'Найдите ' + target + ' в ньютонах.', answer:2136.4};
    const wrong = unitFeedback(parseAns('2136,4 кг'),task);
    assert.match(wrong, /массу/);
    assert.equal(wrong,unitFeedback(parseAns('800 кг'),task));
    assert.equal(unitFeedback(parseAns('2136,4 Н'),task),'');
    assert.equal(unitFeedback(parseAns('2136,4'),task),'');
  }
  assert.ok(unitFeedback(parseAns('23 Н'),{target:'F',story:'Температура в °F.'}));
});

test('17. A pair of sides is a string of digits, not a signed number', () => {
  const {parseAns,isRight}=answers('17-quadrilaterals','parseAns,isRight');
  assert.equal(parseAns('1 7/17'),null);
  assert.equal(parseAns('17 / 17'),1);
  const task = {ansFmt:'concat',ans:'1717'};
  assert.equal(isRight(task,'1717'),true);
  for (const s of ['17/17','1,717','-1717','17 17']) assert.equal(isRight(task,s),false);
});

test('18. A mixed number cannot stand for a fraction with a larger numerator', () => {
  const {parseAns}=answers('18-grid','parseAns');
  assert.ok(Number.isNaN(parseAns('8 1/9')));
  assert.equal(parseAns('81 / 9'),9);
});

for (const name of ['percent-change','percent-choose-question','percent-final-checkpoint','percent-meaning','percent-of-number-and-whole','proportion']) {
  test('Percentages. Reject misplaced units and numbers split mid-group in '+name, () => {
    const html=readTrainer('trainers/oge-basics/percentages/'+name+'.html');
    const parser=html.slice(html.indexOf('const parseNum='),html.indexOf('const eq='));
    const parse=new Function(parser+'\nreturn parseNum;')();
    for (const s of ['','3 кг','3%','1 50','4руб60','0, 3','4%60','0.3.0','4 6 0']) assert.ok(Number.isNaN(parse(s)),s);
    assert.equal(parse('3'),3);
    assert.equal(parse('460 руб.','₽'),460);
    assert.equal(parse('1 500,5 ₽','₽'),1500.5);
    assert.equal(parse('15 %','%'),15);
    assert.ok(Number.isNaN(parse('15 ₽','%')));
    assert.ok(Number.isNaN(parse('15%','₽')));
  });
}

test('Book 34. Every multiplication choice is unambiguous, including the former 2 + 2 case', () => {
  const source = readTrainer('trainers/oge-basics/multiplication-division/multiplication-meaning.html');
  const plural = source.split('\n').find(line => line.includes('const plural='));
  const generator = source.slice(source.indexOf('function makePracticeTask()'), source.indexOf('function makeCheckSet()'));
  const make = new Function('Math', plural + '\n' + generator + '\nreturn makePracticeTask();');
  let count = 0;
  for (let a = 2; a <= 8; a++) for (let raw = 2; raw <= 9; raw++) for (let kind = 0; kind < 4; kind++) {
    const draws = [(a - 1.5) / 7, (raw - 1.5) / 8, (kind + 0.5) / 4];
    const task = make({floor: Math.floor, abs: Math.abs, random: () => draws.shift()});
    assert.equal(draws.length, 0);
    const b = (kind === 1 || kind === 3) && raw === a ? a + 1 : raw;
    if (kind !== 1) {
      assert.equal(task.answer, a * b);
      if (kind === 3) assert.notEqual(a, b);
      continue;
    }
    assert.equal(task.answer, 'g');
    assert.ok(task.prompt.includes(a + ' группах по ' + b + '?'));
    assert.notEqual(a, b);
    assert.deepEqual(task.options.map(o => o.html), [a+' · '+b+' и '+b+' · '+a, a+' + '+b, a*b+' : '+a]);
    assert.notEqual(a + b, a * b);
    assert.notEqual((a * b) / a, a * b);
    count++;
  }
  assert.equal(count, 56);
});

for (const name of ['decimal-divisor-shift','long-division-mixed-checkpoint']) {
  test('Division. A decimal point stays at the original boundary in '+name, () => {
    const html=readTrainer('trainers/oge-basics/multiplication-division/'+name+'.html');
    const start=html.indexOf('function builtQuotient()');
    const display=new Function('state',html.slice(start,html.indexOf('function renderDigits(',start))+'\nreturn builtQuotient();');
    const state={task:{commaBefore:1},quotient:'2',commaPlaced:false};
    assert.equal(display(state),'2');
    state.commaPlaced=true;
    assert.equal(display(state),'2,');
    state.quotient='23';
    assert.equal(display(state),'2,3');
    state.quotient='2,3';
    assert.equal(display(state),'2,3');
    state.quotient='2036';
    state.task.commaBefore=2;
    assert.equal(display(state),'20,36');
    state.task.commaBefore=-1;
    assert.equal(display(state),'2036');
  });
}
