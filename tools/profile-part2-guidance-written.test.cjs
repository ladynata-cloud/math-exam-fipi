'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const geometry = require('../ege-profil/part-two/content-geometry.js').flatMap(l => l.tasks);
const parameters = require('../ege-profil/part-two/content-models.js')
  .filter(l => l.id.startsWith('param-')).flatMap(l => l.tasks);
const finance = require('../ege-profil/part-two/content-finance.js').flatMap(l => l.tasks);
const bank = [...geometry, ...parameters, ...finance];

test('Every written field of 14, 16, 17 and 18 has a distinct plain-text cue in field order', () => {
  assert.equal(bank.length, 126);
  assert.equal(bank.reduce((count, t) => count + t.finalHints.length, 0), 198);
  for (const t of bank) {
    assert.equal(t.finalHints.length, t.final.length, t.id);
    assert.equal(new Set(t.finalHints).size, t.final.length, t.id);
    for (const s of [...t.steps.map(step => step.hint), ...t.finalHints]) {
      assert.equal(typeof s, 'string', t.id);
      assert.ok(s.length >= 12 && s.length <= 180, t.id + ' ' + s);
      assert.doesNotMatch(s, /<\/?[a-z][^>]*>|undefined|NaN|\$\{|Ответ равен|Введите число \d/i, t.id);
    }
  }
});

test('Parameter hints refer to the displayed constants and leave the number of roots to the learner', () => {
  for (const t of parameters) {
    const [a,b,c] = t.steps.map(s => s.hint);
    const m = t.meta;
    assert.doesNotMatch(a+b+c, /a − r|a \+ r|a \+ b|два противоположных аргумента|пересекает две|Подходит каждый/, t.id);
    if (m.family === 'linear') {
      assert.ok(a.includes('a − ' + m.r));
      assert.ok(b.includes('a + ' + m.r));
      assert.match(t.finalHints[0], /x > 0/);
      assert.match(t.finalHints[1], /делить/);
    } else if (m.family === 'positive-roots') {
      assert.ok(c.includes('a + ' + m.b + ' > 0'));
      assert.equal(t.steps[1].answers[0] ** 2 - t.steps[1].answers[0], m.b);
    } else if (m.family === 'modules') {
      assert.ok(b.includes('y = ' + 2*m.h));
      assert.ok(c.includes('y = ' + (2*m.h + 2)));
      assert.doesNotMatch(b+c, /бесконеч|две|в двух/);
    } else if (m.family === 'system') {
      assert.ok(b.includes(String(m.R * m.R)));
      assert.ok(c.includes('t − ' + m.R));
      assert.match(t.finalHints[0], /x = 0/);
      assert.match(t.finalHints[1], /положительных корней/);
    }
  }
});

test('Repayment help respects the month before interest, the requested quantity and the dates of the inverse case', () => {
  const starts = [1,1,6,5,null,2,1,4,1,3,2,5];
  for (const [i, first] of starts.entries()) {
    const t = finance[i];
    if (first === null) {
      assert.match(t.steps[0].hint, /октября 2028 года по апрель 2029 года/);
      assert.match(t.finalHints[0], /1263,6/);
      assert.doesNotMatch(t.finalHints[0], /7,02|3240/);
      continue;
    }
    assert.ok(t.steps[1].prompt.includes('№' + first + ','));
    assert.doesNotMatch(t.steps[0].explanation, /→/);
    if (first > 1) assert.ok(t.steps[1].hint.includes('платёж №' + (first-1) + '.'));
    const hint = t.finalHints[0];
    if (t.prompt.includes('Найдите месячную ставку')) assert.match(hint, /вычтите снижение/);
    else if (t.prompt.includes('именно в виде процентов')) assert.match(hint, /только проценты/);
    else assert.match(hint, /прибавьте проценты/);
  }
  assert.match(finance[13].finalHints[0], /после первого платежа/);
  assert.match(finance[14].finalHints[0], /двух платежей вычтите/);
  assert.match(finance[15].finalHints[0], /сумме кредита/);
});

test('Geometry prompts distinguish a segment from a square, a length from an area and a small volume from the remainder', () => {
  for (const t of geometry) {
    const [first, second] = t.finalHints;
    switch (t.meta.kind) {
      case 'projection':
        assert.match(first,/длину SK/);
        assert.match(t.steps[1].hint, /BC и высоту AK/);
        break;
      case 'section':
        assert.match(first,/квадрат/);
        assert.match(second,/вычтите.*кубы/);
        break;
      case 'cevians':
        assert.match(t.steps[1].hint,/BGD и CBG.*BD и BC/);
        assert.match(first, /AG к GD/);
        assert.match(second, /S\(ABG\)/);
        break;
      case 'altitude':
        assert.match(first,/катета AB/);
        assert.match(second,/высота AH/);
        break;
    }
  }
});
