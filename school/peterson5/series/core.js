(function () {
'use strict';
const bank = new Map(), soloBank = new Map();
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
function addSolo(id, factory) {
  if (soloBank.has(id)) throw Error('Duplicate independent topic ' + id);
  soloBank.set(id, factory);
}
function solo(id, seed) {
  if (!soloBank.has(id) || !Number.isInteger(seed) || seed<1 || seed>2147483647)
    throw Error('Invalid independent task parameters');
  const t = soloBank.get(id)(seed);
  if (t.steps.length !== 1) throw Error('Expected one whole task');
  return prepare(t,seed);
}
function generate(id, level, seed, saved) {
  if (!bank.has(id) || ![1,2,3,4].includes(level) || !Number.isInteger(seed) || seed < 1 || seed > 2147483647)
    throw Error('Invalid practice parameters');
  return prepare(bank.get(id)(level, seed, saved),seed);
}
function prepare(task,seed) {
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
// A typographical slip is recoverable even in a chapter test.
// Never give hints about a mathematical answer during that test.
const setPattern = /^\d+(?:(?:\s*[,;]\s*|\s+)\d+)*$/;
const members = v => v.trim().split(/[\s,;]+/).map(Number);
function syntax(s,value) {
  if (s.kind === 'order') {
    if (!Array.isArray(value) || value.length!==s.answer.length ||
      new Set(value).size!==value.length || !value.every(v=>s.answer.includes(v)))
      return 'Выбери все фрагменты по порядку.';
    return '';
  }
  const v=typeof value==='string' ? value.trim() : '';
  if (!v) return s.kind==='choice'?'Сначала выбери ответ.':'Сначала запиши ответ.';
  if (s.kind==='choice') return s.choices.includes(v) ? '' : 'Выбери один из вариантов.';
  if (s.kind==='set') {
    return setPattern.test(v) && members(v).every(Number.isSafeInteger) ? '' :
      'Запиши целые неотрицательные числа через пробел, например 2 7 13.';
  }
  if (s.kind==='number' && !globalThis.PetersonMath.parse(v)) {
    if (/\/\s*0+$/.test(v)) return 'Знаменатель не может быть равен нулю. Проверь запись после черты.';
    return 'Проверь запись. Введи число без единиц измерения, например 3,5 или 7/2.';
  }
  return '';
}
function sameSetFeedback(errors,values) {
  const sorted = [...values].sort((a,b)=>a-b).join(' ');
  for (const [key,msg] of Object.entries(errors)) {
    if (setPattern.test(key.trim()) && members(key).sort((a,b)=>a-b).join(' ')===sorted) return msg;
  }
  return '';
}
function diagnose(step, value) {
  const {kind, answer, errors={}, hint} = step;
  const v = Array.isArray(value) ? value : String(value).trim();
  const invalid=syntax(step,v);
  if (invalid) return invalid;
  if (kind === 'order') {
    let best=0;
    for (const ref of [answer,...(step.alternatives||[])]) {
      const first=ref.findIndex((x,i)=>v[i]!==x);
      if (first<0) return '';
      best=Math.max(best,first);
    }
    return 'Проверь фрагмент № '+(best+1)+'. '+hint;
  }
  const feedback = Object.hasOwn(errors, v) ? errors[v] : '';
  if (step.accept) return step.accept(v) ? '' : step.diagnose?.(v) || feedback || hint;
  if (kind === 'choice') return v === answer ? '' : feedback || hint;
  if (kind === 'set') {
    const values=members(v);
    const duplicate=values.find((n,i)=>values.indexOf(n)!==i);
    if (duplicate!==undefined) return 'Число '+duplicate+' записано дважды. Оставь его один раз.';
    const extra=values.find(n=>!answer.includes(n));
    if (extra===undefined && values.length===answer.length) return '';
    const tip = feedback || sameSetFeedback(errors,values);
    if (extra!==undefined) return tip || 'Проверь число '+extra+'. '+hint;
    return tip || 'Все эти числа подходят. Найди остальные. '+hint;
  }
  const math = globalThis.PetersonMath;
  if (math.equal(v, answer)) return '';
  return feedback || Object.entries(errors).find(([n]) => math.equal(v,n))?.[1] || hint;
}
globalThis.P5Lab = {add,addSolo,rng,choice,num,set,order,generate,solo,syntax,diagnose,shuffle,bank,soloBank};
})();
