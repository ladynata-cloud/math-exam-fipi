'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { bank, patterns, assess, generate } = require('../route/fractions/check/check.js');

// Independent readings of the two stories. The rice question asks for the
// initial amount, so the first number in the text is the second operand.
const cases = [
  ['Кувшины', 'л', '5/6', '2/9', 'теперь в кувшине А',
    'Из кувшина Б в кувшин А', 'Из кувшина А в кувшин Б'],
  ['Рис', 'кг', '1/3', '2/7', 'было в банке А сначала',
    'Из банки А в банку Б', 'Из банки Б в банку А'],
  ['Шнуры', 'м', '7/8', '1/6', 'шнур у Лены',
    'У Лены шнур такой же длины, как у Ани и Веры', 'У Ани шнур такой же длины, как у Лены и Веры'],
  ['Сок', 'л', '3/4', '2/5', 'в синей бутылке',
    'В красной и белой бутылках вместе', 'В синей и белой бутылках вместе'],
  ['Чай', 'кг', '3/7', '1/4', 'чая в белом пакете',
    'В зелёном пакете на 1/4 кг меньше', 'В белом пакете на 1/4 кг меньше'],
  ['Прогулка', 'км', '2/5', '1/6', 'Миша прошёл в воскресенье',
    'В воскресенье он прошёл на 1/6 км больше', 'В субботу он прошёл на 1/6 км больше'],
  ['Три пакета', 'кг', '3/8', '1/6', 'в третьем пакете больше, чем в первом',
    'В третьем пакете на 1/6 кг риса больше, чем во втором',
    'Во втором пакете на 1/6 кг риса больше, чем в третьем'],
];

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

for (const [j, [title, unit, left, right, target, plus, minus]] of cases.entries()) {
  test(title + ' — смысл действия, обе дроби и все шаги вычисления', () => {
    assert.equal(bank[j].length, 2);
    const [a, b] = left.split('/').map(Number);
    const [c, d] = right.split('/').map(Number);
    const common = b * d / gcd(b, d);
    const x = a * common / b;
    const y = c * common / d;
    for (const [op, p] of bank[j].entries()) {
      assert.equal(p.title, title);
      assert.equal(p.unit, unit);
      assert.ok(p.question.includes(target), p.question);
      assert.ok(p.story.includes(op ? minus : plus), p.story);
      const fractions = j === 1 ? [right, left] : [left, right];
      assert.deepEqual(p.story.match(/\d+\/\d+ [а-яё]+/gu), fractions.map(f => f + ' ' + unit));
      const sum = op ? x - y : x + y;
      const divisor = gcd(sum, common);
      assert.deepEqual([p.n, p.d], [sum / divisor, common / divisor]);
      const sign = op ? '−' : '+';
      assert.equal(p.formula,
        [left, sign, right, '=', x + '/' + common, sign, y + '/' + common, '=', p.n + '/' + p.d, unit].join(' '));
    }
  });
}

test('Только шесть основных пар сравниваем по набору слов, порядку чисел и длине', () => {
  assert.equal(bank.length, 7);
  const words = text => text.toLowerCase().match(/[а-яё]+/gu).sort();
  for (const [a, b] of bank.slice(0, 6)) {
    assert.notEqual(a.story, b.story);
    assert.equal(a.question, b.question);
    assert.equal(a.story.length, b.story.length);
    assert.deepEqual(words(a.story), words(b.story));
    assert.deepEqual(a.story.match(/\d+\/\d+/g), b.story.match(/\d+\/\d+/g));
  }
});

function* tasks() {
  for (const [j, pair] of bank.entries()) {
    for (const [op, p] of pair.entries()) yield { j, op, p };
  }
}

test('Знак и число проверяются раздельно, принимаются равные дроби', () => {
  for (const t of tasks()) {
    const { op, p: { n, d } } = t;
    const answer = { op, n: String(n), d: String(d), note: '', skip: false };
    const check = (change, sign, ok, state) =>
      assert.deepEqual(assess(t, { ...answer, ...change }), { sign, ok, state }, t.p.story);
    for (const factor of [1, 2, 7, Math.floor(999999 / Math.max(n, d))]) {
      check({ n: String(n * factor), d: String(d * factor) }, true, true, 'Действие и ответ верны');
    }
    check({ n: '00' + n, d: '0' + d }, true, true, 'Действие и ответ верны');
    check({ n: String(n + 1) }, true, false, 'Проверь вычисление');
    const other = bank[t.j][1 - op];
    const opposite = { n: String(other.n), d: String(other.d) };
    check(opposite, true, false, 'Проверь вычисление');
    check({ ...opposite, op: 1 - op }, false, false, 'Проверь действие и ответ');
    check({ op: 1 - op }, false, false, 'Число совпало, проверь действие');
    check({ op: 1 - op, n: '0' }, false, false, 'Проверь действие и ответ');
    check({ skip: true, note: 'Эту задачу оставлю на потом' }, false, false, 'Пропуск');
    check({ op: null, n: '', d: '', skip: true }, false, false, 'Пропуск');
  }
});

test('Некорректный ввод не засчитывается даже при числовом совпадении', () => {
  for (const t of tasks()) {
    const { n, d } = t.p;
    const answer = { op: t.op, n: String(n), d: String(d), note: '', skip: false };
    for (const change of [
      { n: '' }, { d: '' }, { n: '', d: '' }, { n: '0', d: '0' }, { n: '0', d: '000' }, { d: '0' },
      { n: '+' + n }, { d: d + '.0' }, { n: n + 'e0' }, { d: d + 'x' },
      { n: '-' + n, d: '-' + d }, { n: n + '000000', d: d + '000000' }, { op: null },
    ]) {
      assert.deepEqual(assess(t, { ...answer, ...change }),
        { state: 'Проверь запись', sign: false, ok: false }, JSON.stringify(change));
    }
  }
});

test('Все 50 масок уникальны, в каждом сюжете оба знака представлены поровну', () => {
  assert.equal(patterns.length, 50);
  assert.equal(new Set(patterns.map(row => row.join(''))).size, 50);
  for (const mask of patterns) {
    assert.equal(mask.length, 6);
    assert.ok(mask.every(op => op === 0 || op === 1));
    assert.ok([2, 3, 4].includes(mask.filter(Boolean).length));
  }
  for (let j = 0; j < 6; j++) assert.equal(patterns.filter(mask => mask[j]).length, 25);
});

test('Перемешиваются шесть разных сюжетов, седьмой идёт отдельно с любым знаком', t => {
  // Fixed sequence makes coverage reproducible without locking in the shuffle order.
  let seed = 17;
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  const covered = new Set();
  const positions = Array.from({ length: 6 }, () => new Set());
  for (let round = 0; round < 2048; round++) {
    const items = generate();
    assert.equal(items.length, 7);
    assert.equal(items[6].j, 6);
    assert.deepEqual(items.slice(0, 6).map(item => item.j).sort(), [0, 1, 2, 3, 4, 5]);
    const signs = [];
    for (const [i, { j, op, p }] of items.entries()) {
      assert.ok(op === 0 || op === 1);
      assert.equal(p, bank[j][op]);
      if (i < 6) positions[i].add(j);
      signs[j] = op;
    }
    covered.add(signs.join(''));
  }
  assert.deepEqual(covered, new Set(patterns.flatMap(row => [row.join('') + '0', row.join('') + '1'])));
  for (const position of positions) assert.equal(position.size, 6);
});
