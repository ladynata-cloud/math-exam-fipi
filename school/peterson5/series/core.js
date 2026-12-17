(function () {
'use strict';
const bank = new Map();
function add(id, generate) {
  if (bank.has(id)) throw Error('Duplicate topic ' + id);
  bank.set(id, generate);
}
function rng(seed) {
  let x = seed >>> 0;
  return (min, max) => {
    x = (x + 0x6d2b79f5) >>> 0;
    let z = Math.imul(x ^ (x >>> 15), x | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
    return min + Math.floor(((z ^ (z >>> 14)) >>> 0) / 4294967296 * (max - min + 1));
  };
}
function shuffle(list, seed) {
  const a = list.slice(), r = rng(seed);
  for (let i = a.length - 1; i; i--) {
    const j = r(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const make = kind => (question, answer, hint, explanation, errors = {}) =>
  ({kind, question, answer: Array.isArray(answer) ? answer.slice() : String(answer), hint, explanation, errors});
const num = make('number'), set = make('set'), order = make('order');
function choice(question, correct, others, hint, explanation, errors) {
  return {...make('choice')(question, correct, hint, explanation, errors), choices: [correct,...others].map(String)};
}
function generate(id, level, seed) {
  if (!bank.has(id) || ![1,2,3,4].includes(level) || !Number.isInteger(seed) || seed < 1 || seed > 2147483647)
    throw Error('Invalid practice parameters');
  const task = bank.get(id)(level, seed);
  task.steps.forEach((step, i) => {
    if (step.kind === 'order') step.choices = step.answer;
    if (step.choices) {
      step.choices = shuffle(step.choices, seed ^ (i + 1) * 91771);
      if (step.kind === 'order' && step.choices.every((v,k) => v === step.answer[k]))
        step.choices.push(step.choices.shift());
    }
  });
  return task;
}
function diagnose(step, value) {
  const {kind, answer, errors, hint} = step;
  const v = Array.isArray(value) ? value : String(value).trim();
  if (kind === 'order') {
    if (!Array.isArray(v) || v.length !== answer.length) return 'Выбери все фрагменты по порядку.';
    const first = answer.findIndex((s, i) => s !== v[i]);
    return first < 0 ? '' : 'Проверь фрагмент № ' + (first + 1) + '. ' + hint;
  }
  if (!v || typeof v !== 'string') return 'Сначала запиши ответ.';
  const feedback = Object.hasOwn(errors, v) ? errors[v] : '';
  if (step.accept) return step.accept(v) ? '' : step.diagnose?.(v) || feedback || hint;
  if (kind === 'choice') return v === answer ? '' : feedback || hint;
  if (kind === 'set') {
    if (!/^\d+(?:(?:\s*[,;]\s*|\s+)\d+)*$/.test(v)) return 'Запиши целые числа через пробел.';
    const values = v.split(/[\s,;]+/).map(Number);
    if (new Set(values).size !== values.length) return 'Есть повтор. Запиши каждое число один раз.';
    const extra = values.find(n => !answer.includes(n));
    if (extra !== undefined) return feedback || 'Проверь число ' + extra + '. ' + hint;
    return values.length === answer.length ? '' : feedback || 'Все эти числа подходят. Найди остальные. ' + hint;
  }
  const math = globalThis.PetersonMath;
  if (math.equal(v, answer)) return '';
  if (!math.parse(v)) return 'Запиши число, десятичную дробь или дробь через / без единиц измерения.';
  return feedback || Object.entries(errors).find(([n]) => math.equal(v,n))?.[1] || hint;
}
globalThis.P5Lab = {add, rng, choice, num, set, order, generate, diagnose, shuffle, bank};
})();
