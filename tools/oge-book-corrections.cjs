'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {restoreBookSchool} = require('./oge-school-preservation.cjs');

// The 2026-10-31 book audit reproduced these two mathematical defects through
// the learner UI. Historical preservation gates retain their original hashes:
// only these exact, independently tested corrections are reversed for hashing.
// This is not a new baseline or permission to normalize arbitrary source edits.
const corrections = Object.freeze({
  negativeComparison: Object.freeze({
    before: 'function makePracticeTask(){const type=Math.floor(Math.random()*4),a=-9+Math.floor(Math.random()*19),b=-9+Math.floor(Math.random()*19);',
    after: 'function makePracticeTask(){const type=Math.floor(Math.random()*4),a=-9+Math.floor(Math.random()*19);let b=-9+Math.floor(Math.random()*19);while(type===0&&b===a)b=-9+Math.floor(Math.random()*19);'
  }),
  percentDecrease: Object.freeze({
    before: "solution:'Старое значение — 100%. Новое — '+p+'%. Разница '+p+' − 100 = <b>'+diff+'%</b>'",
    after: "solution:'Старое значение — 100%. Новое — '+p+'%. Разница '+(up?p+' − 100':'100 − '+p)+' = <b>'+diff+'%</b>'"
  })
});


/* Exact inverse of the reviewed fraction-meaning correction only.
 * The original book audit hashes are still checked after this inverse;
 * no unrelated source change, missing correction or duplicate is allowed. */
const fractionMeaningCorrections = Object.freeze([
  {
    "before": "\"Если умножить числитель и знаменатель на одно и то же число, значение не изменится.\"",
    "after": "\"Если умножить числитель и знаменатель на одно и то же натуральное число, значение дроби не изменится. На ноль умножать нельзя: знаменатель станет нулём.\""
  },
  {
    "before": "\"Сократите дробь <strong>4/10</strong>. Ответ запишите через /.\", \"answer\": {\"n\": 2, \"d\": 5}, \"unit\": \"\"",
    "after": "\"Сократите дробь <strong>4/10</strong> до несократимой. Ответ запишите через /.\", \"answer\": {\"n\": 2, \"d\": 5}, \"strict\": true, \"unit\": \"\""
  },
  {
    "before": "",
    "after": "      if(Number.isSafeInteger(answer)){\n        const s=normalize(raw);\n        if(/^[-+]?\\d+\\/[-+]?\\d+$/.test(s)){\n          const [n,d]=s.split('/').map(BigInt);\n          return d!==0n && n===BigInt(answer)*d;\n        }\n        if(!/^[-+]?\\d+(?:\\.0+)?$/.test(s))return false;\n        return BigInt(s.split('.')[0])===BigInt(answer);\n      }\n"
  }
].map(Object.freeze));

function restoreFractionMeaningBytes(source) {
  const marker = 'definitions["fraction-meaning"]=function(seed){';
  assert.equal(source.split(marker).length, 2, 'exactly one fraction-meaning definition');
  const start = source.indexOf(marker);
  const end = source.indexOf('\ndefinitions[', start + marker.length);
  assert.equal(end > start, true, 'fraction-meaning definition must have its original boundary');
  let definition = source.slice(start, end);
  for (const {before, after} of fractionMeaningCorrections) {
    assert.equal(definition.split(after).length, 2, 'exactly one reviewed fraction correction');
    assert.equal(source.split(after).length, 2, 'fraction correction must not be duplicated in another definition');
    if (before) assert.equal(definition.includes(before), false, 'unfixed fraction fragment must be absent');
    definition = definition.replace(after, before);
  }
  return source.slice(0, start) + definition + source.slice(end);
}

// The source trainer changes three strings in the second units-area lesson.
const areaFields = [
  {
    "before": "\"1 м = 100 см, значит 1 м² = 100 · 100 см².\"",
    "after": "\"Соберите квадрат рядами и проверьте, как единицы длины связаны с единицами площади.\""
  },
  {
    "before": "\"<div class=\\\"formula\\\">1 м² = 10 000 см²</div><div class=\\\"callout\\\">Главная ловушка: нельзя переводить площадь только умножением на 100.</div>\"",
    "after": "\"<section class=\\\"area-rows\\\" data-area-rows aria-label=\\\"Модель перевода квадратных единиц\\\"><p class=\\\"area-model-heading\\\" data-area-heading>Квадрат со стороной 1 дм</p><p data-area-unit>Каждая клетка — квадрат со стороной 1 см. В одном ряду их десять.</p><div class=\\\"area-grid\\\" data-area-grid aria-hidden=\\\"true\\\"></div><div class=\\\"area-model-buttons\\\"><button type=\\\"button\\\" class=\\\"btn small\\\" data-area-action=\\\"row\\\">Добавить ряд</button><button type=\\\"button\\\" class=\\\"btn small\\\" data-area-action=\\\"all\\\">Заполнить квадрат</button><button type=\\\"button\\\" class=\\\"btn small\\\" data-area-action=\\\"reset\\\">Очистить</button></div><p class=\\\"area-model-count\\\" data-area-count role=\\\"status\\\" aria-live=\\\"polite\\\"></p><button type=\\\"button\\\" class=\\\"btn small\\\" data-area-action=\\\"scale\\\" hidden>Рассмотреть квадрат со стороной 1 м</button></section>\""
  },
  {
    "before": "\"Проверьте вычисление и попробуйте ещё раз.\"",
    "after": "\"Сколько рядов квадратов со стороной 1 см поместится по высоте одного метра? В каждом ряду тоже сто квадратов. Учтите оба квадратных метра.\""
  }
];
const areaContracts = [
  {
    "before": " const varied=contentId===ESTIMATE||!!courseStage(contentId);\n",
    "after": " const varied=contentId===ESTIMATE||contentId==='units-area'||!!courseStage(contentId);\n"
  },
  {
    "before": "",
    "after": "   // Version 1 envelopes are stored with their complete original explanation.\n   if(contentId==='units-area' && generatorVersion===1){\n    const lesson=lessons[1];\n    lesson.lead='1 м = 100 см, значит 1 м² = 100 · 100 см².';\n    lesson.html='<div class=\"formula\">1 м² = 10 000 см²</div><div class=\"callout\">Главная ловушка: нельзя переводить площадь только умножением на 100.</div>';\n    lesson.question.bad='Проверьте вычисление и попробуйте ещё раз.';\n   }\n"
  }
];

function inverseFragments(source, fragments) {
  for (const {before, after} of fragments) {
    assert.equal(source.split(after).length, 2, 'exactly one reviewed units-area fragment');
    source = source.replace(after, () => before);
  }
  return source;
}

function restoreAreaBankBytes(source) {
  const marker = 'definitions["units-area"]=function(seed){';
  assert.equal(source.split(marker).length, 2, 'exactly one units-area trainer');
  const start = source.indexOf('const SPEC = ', source.indexOf(marker) + marker.length);
  const end = source.indexOf('\n', start);
  const line = source.slice(start, end);
  assert.equal(createHash('sha256').update(line).digest('hex'),
    '359a7c16e1b2447fa89d36efac80c4d307f18ba5a3637f8cb9c476a663604d2c', 'exact reviewed units-area SPEC line');
  return source.slice(0, start) + inverseFragments(line, areaFields) + source.slice(end);
}

// The diagnostic revision changes one inline script and three CSS rules.
// Reject every unknown byte, restore reviewed line ranges, then apply the older
// entry migration. Both original archive hashes and current hashes remain pinned.
function restoreDiagnosticPercent(source, tag) {
  const receipt = require('node:fs').readFileSync(require.resolve('./fixtures/diagnostic-retry-inverse.json'));
  const hash = data => createHash('sha256').update(data).digest('hex');
  assert.equal(hash(receipt), '0791c184fff11209d4c8c93dd33d9c4ce91632535bad19b2e43a553b228a6510', 'reviewed diagnostic inverse');
  const {before,after,reverseLines} = JSON.parse(receipt)[tag];
  const open = '<' + tag + '>', close = '</' + tag + '>';
  const bare = tag === 'script' && !source.includes(open);
  if (!bare) assert.equal(source.split(open).length, 2, 'one reviewed inline ' + tag);
  const start = bare ? 0 : source.indexOf(open) + open.length;
  const end = bare ? source.length : source.indexOf(close, start);
  assert(end > start);
  const body = source.slice(start, end);
  assert.equal(hash(body), after, 'exact reviewed percentage ' + tag);
  const lines = body.match(/[^\n]*\n|[^\n]+$/g);
  for (const [from,to,old] of reverseLines.reverse()) lines.splice(from,to-from,old);
  const restored = lines.join('');
  assert.equal(hash(restored), before, 'percentage predecessor ' + tag);
  return source.slice(0,start) + restored + source.slice(end);
}

function restorePercentPartScript(source) {
  source = restoreDiagnosticPercent(source, 'script');
  const fragments = [
      ['if(task.partIntro)state.partIntroDone=true;', ''],
      [`  const entryParams=new URLSearchParams(location.search);
  if(entryParams.get('start')==='part'&&entryParams.get('board')!=='1'&&window.self===window.top&&!window.MathExamBookEdition){
    mode='part';
    const intro=window.makePercentPartEntry?.();
    if(intro&&!state.partIntroDone&&!state.streak.part){
      task=intro;
      hint=1; // The initial quarter-strip is a scaffold. Count the following task independently.
    }
    setView('practice');
  }else setView('home')}`, "  setView('home')}"]
  ];
  for (const [current, historical] of fragments) {
    assert.equal(source.split(current).length, 2, 'one exact first-task integration');
    source = source.replace(current, historical);
  }
  return source;
}

// The public input validator also goes into the classroom generator. Only the
// first, shared fragment belongs there. The four UI handlers stay in the page.
function restoreOrderInput(source) {
  const marker = 'definitions["order-of-operations"]=function(seed){';
  const changes = require('../scripts/oge-book-edition/number-input.json')['trainers/oge-basics/order-of-operations.html'].changes;
  const {original,current} = changes[0];
  assert.equal(source.split(marker).length, 2, 'one order of operations generator');
  const start = source.indexOf(marker), end = source.indexOf('definitions[', start+marker.length);
  assert(end>start);
  const definition = source.slice(start,end);
  assert.equal(definition.split(current).length, 2, 'one reviewed number validator');
  assert.equal(source.split(current).length, 2, 'no duplicate validator');
  assert(!definition.includes(original), 'obsolete parser in the active generator');
  return source.replace(current, () => original);
}

function restoreAppendZeroParser(source) {
  const tag = 'definitions["multiplication-division/division-append-zeros"]=';
  assert.equal(source.split(tag).length, 2, 'exactly one append-zero exercise');
  const start = source.indexOf('\nfunction stepNumber(', source.indexOf(tag));
  const end = source.indexOf('\nfunction finalMatches(', start);
  assert(start > 0 && end > start && end < source.indexOf('definitions[', source.indexOf(tag) + tag.length),
    'missing or moved append-zero validator');
  assert.equal(createHash('sha256').update(source.slice(start, end)).digest('hex'),
    '2e6f19e323fba63733f4324480d5fd203c8a986d3a2f942f14df7a4a9a3a0e42',
    'only the exact explicit-zero validator tested on book route 24 is permitted');
  const before = "\nfunction stepMatches(raw,expected){const a=Number(answerNorm(raw).replace(',','.')),b=Number(answerNorm(expected).replace(',','.'));if(Number.isFinite(a)&&Number.isFinite(b))return Math.abs(a-b)<1e-9;return answerNorm(raw)===answerNorm(expected)}";
  return source.slice(0, start) + before + source.slice(end);
}

// Inverse only inside the common-denominator generator. Reject repeated or
// modified fragments. All other code still has to match the historical hash.
function restoreDenominatorParser(source) {
  const marker = 'definitions["fraction-common-denominator"]=function(seed){';
  assert.equal(source.split(marker).length, 2, 'one denominator definition');
  const start = source.indexOf(marker);
  const end = source.indexOf('\ndefinitions[', start);
  assert(end > start);
  let definition = source.slice(start, end);
  for (const {before, after} of [
    {before: "    const s=normalize(raw);\n    if(!s) return null;\n",
     after: "    const s=String(raw??'').trim().replace(/\\s*\\/\\s*/g,'/').replace(',','.').replace('\u2212','-');\n    if(!s||s.length>32) return null;\n"},
    {before: "      let [n,d]=s.split('/').map(Number);if(!d)return null;return {type:'rat',raw:(d<0?{n:-n,d:-d}:{n,d}),...simplify(n,d)};\n",
     after: "      let [n,d]=s.split('/').map(Number);if(!d||!Number.isSafeInteger(n)||!Number.isSafeInteger(d))return null;return {type:'rat',raw:(d<0?{n:-n,d:-d}:{n,d}),...simplify(n,d)};\n"},
    {before: "      const v=p.type==='rat'?p.n/p.d:p.v;return Math.abs(v-answer)<1e-8;\n",
     after: "      return p.type==='rat'?p.d===1&&p.n===answer:p.v===answer;\n"},
  ]) {
    assert.equal(definition.split(after).length, 2, 'one exact denominator parser correction');
    definition = definition.replace(after, () => before);
  }
  return source.slice(0, start) + definition + source.slice(end);
}

function restoreDiagnosticBank(source) {
  const marker = 'definitions["percentages/percent-of-number-and-whole"]';
  const current = marker + '=function(seed){';
  const legacy = marker + '.v1=function(seed){';
  assert.equal(source.split(current).length, 2, 'one current percentage definition');
  assert.equal(source.split(legacy).length, 2, 'one archived percentage definition');
  const start = source.indexOf(current), next = source.indexOf(legacy);
  const end = source.indexOf('\ndefinitions[', next) + 1;
  assert(start < next && next < end);
  const original = source.slice(next,end).replace(legacy,current);
  const hash = value => createHash('sha256').update(value).digest('hex');
  assert.equal(hash(source.slice(start,next)), 'b5d302b324271084d8ab22795dc79ecd3b8984e3f55aa70a159e7fcb37c33a4f');
  assert.equal(hash(original), '3a9a49180b6d192aae31f75c2d98df16484e54a73ed04a0166ad2a4468b945b0');
  return source.slice(0,start) + original + source.slice(end);
}

// learning-remediation-bank.cjs copies the generator portion of each page.
// Only the first change to each division or multiplication generator and
// the first 13 proportion changes fall inside those extraction boundaries.
// Never substitute globally: the same parser occurs in the older route 24.
function litresBankEdits() {
  const receipts = require('./fixtures/oge-litres-native-edits.json');
  const ids = [
    'decimal-division-natural', 'decimal-divisor-shift', 'long-division-from-simple-to-decimals',
    'long-division-mixed-checkpoint', 'long-division-one-digit', 'long-division-quotient-digit',
    'long-division-two-digit', 'long-division-with-remainder', 'long-division-zero-in-quotient',
    'multiplication-meaning'
  ].map(name => 'multiplication-division/' + name).concat('percentages/proportion');
  return ids.map(id => {
    const count = id === 'percentages/proportion' ? 13 : 1;
    const changes = receipts['trainers/oge-basics/' + id + '.html'].changes.slice(0, count);
    assert.equal(changes.length, count, id);
    return {marker: 'definitions["' + id + '"]=function(seed){', changes};
  });
}

function restoreSchoolBank(live) {
  live = restoreBookSchool('trainers/oge-basics/learning-bank.js', live);
  const hash = text => createHash('sha256').update(text).digest('hex');
  const priorHash = 'd93f751bcaa2fd1c21bcb240c2301b4f1a75f1f60327b533fb37c57f174b1846';
  if (hash(live) === priorHash) return live;
  assert.equal(hash(live), '8f259d7385c4a147236e3b591c03146bf1fc114db21fc6d27b08536724559f4d',
    'reviewed live bank: exact live bank of the unified course');
  const prior = restoreDenominatorParser(live);
  assert.equal(hash(prior), priorHash, 'recover the bank on main');
  return prior;
}

// Invert only the reviewed directional feedback for the older content hashes.
const percentFeedback = Object.freeze({
  "trainers/oge-basics/percentages/percent-change.html": [
    {
      "before": "         {v:r2(up?n+p:n-p),msg:'Проценты нельзя прибавлять как рубли. Сначала найдите '+p+'% от '+n+', и уже это число '+(up?'прибавляйте.':'вычитайте.')},",
      "after": "         {v:r2(up?n+p:n-p),msg:'Проценты нельзя '+(up?'прибавлять':'вычитать')+' как рубли. Сначала найдите '+p+'% от '+n+', и уже это число '+(up?'прибавляйте.':'вычитайте.')},"
    }
  ],
  "trainers/oge-basics/percentages/percent-final-checkpoint.html": [
    {
      "before": "         {v:r2(up?n+p:n-p),msg:'Проценты нельзя прибавлять как рубли: '+p+'% от '+n+' — это '+fmt(n*p/100)+'.'}],",
      "after": "         {v:r2(up?n+p:n-p),msg:'Проценты нельзя '+(up?'прибавлять':'вычитать')+' как рубли. Сначала найдите '+p+'% от '+n+', затем '+(up?'прибавьте к':'вычтите из')+' исходной цены найденную сумму.'}],"
    },
    {
      "before": "  hint1:''+p+'% от '+n+' = '+fmt(n*p/100)+'.',hint2:(up?'Прибавьте':'Вычтите')+' найденное к '+n+'.',",
      "after": "  hint1:''+p+'% от '+n+' = '+fmt(n*p/100)+'.',hint2:(up?'Прибавьте найденное к':'Вычтите найденное из')+' '+n+'.',"
    }
  ]
});
function restorePercentFeedback(file, source) {
  const changes = file === 'trainers/oge-basics/learning-bank.js'
    ? Object.values(percentFeedback).flat()
    : percentFeedback[file] || [];
  for (const {before, after} of changes) {
    assert.equal(source.split(after).length, 2, 'one exact directional percent fragment in ' + file);
    assert.equal(source.includes(before), false, 'obsolete percent feedback in ' + file);
    source = source.replace(after, () => before);
  }
  return source;
}

function restoreLitresBank(live) {
  live = restoreSchoolBank(restorePercentFeedback('trainers/oge-basics/learning-bank.js', live));
  let source = live;
  for (const {marker, changes} of litresBankEdits()) {
    assert.equal(source.split(marker).length, 2, 'one ' + marker);
    const start = source.indexOf(marker);
    const end = source.indexOf('\ndefinitions[', start + marker.length);
    assert(end > start, 'missing next definition after ' + marker);
    let definition = source.slice(start, end);
    for (const {before, after} of changes) {
      assert(after && after !== before);
      assert.equal(definition.split(after).length, 2, 'one reviewed fragment in ' + marker);
      definition = definition.replace(after, () => before);
    }
    source = source.slice(0,start) + definition + source.slice(end);
  }
  const hash = text => createHash('sha256').update(text).digest('hex');
  assert.equal(hash(live), 'd93f751bcaa2fd1c21bcb240c2301b4f1a75f1f60327b533fb37c57f174b1846', 'reviewed live bank');
  assert.equal(hash(source), 'd618ee66c4d2fdfc83e13abb81a653177bae3940a4c6cde697c8278691440f49', 'pre-Litres bank');
  return source;
}

function restoreHistoricalBytes(file, source) {
  const permitted = file === 'trainers/oge-basics/learning-bank.js'
    ? ['negativeComparison', 'percentDecrease']
    : file === 'trainers/oge-basics/percentages/percent-change.html'
      ? ['percentDecrease'] : [];
  let restored = restoreBookSchool(file, String(source));
  if (file === 'trainers/oge-basics/learning-bank.js') restored = restoreDiagnosticBank(restored);
  if (file === 'trainers/oge-basics/learning-contracts.js') restored = inverseFragments(restored, [
    {before: ' const varied=contentId===ESTIMATE', after: " const percentPart=contentId==='percentages/percent-of-number-and-whole';\n const varied=percentPart||contentId===ESTIMATE"},
    {before: '  source=bank[contentId](seed);', after: '  const generate=percentPart&&generatorVersion===1?bank[contentId].v1:bank[contentId];\n  source=generate(seed);'}
  ]);
  if (file === 'trainers/oge-basics/percentages/percent-of-number-and-whole.html') {
    restored = restoreDiagnosticPercent(restored, 'style');
    const include = '<script defer src="percent-part-entry.js"></script>';
    assert.equal(restored.split(include).length, 2, 'one exact first-task script include');
    restored = restorePercentPartScript(restored.replace(include, ''));
  }
  if (file === 'trainers/oge-basics/learning-bank.js') restored = restoreAreaBankBytes(restoreFractionMeaningBytes(restoreOrderInput(restoreAppendZeroParser(restored))));
  if (file === 'trainers/oge-basics/learning-contracts.js') restored = inverseFragments(restored, areaContracts);
  for (const key of permitted) {
    const {before, after} = corrections[key];
    assert.equal(restored.split(after).length, 2, file + ': exactly one corrected ' + key + ' fragment');
    assert.equal(restored.includes(before), false, file + ': defective ' + key + ' fragment must be absent');
    restored = restored.replace(after, before);
  }
  return restored;
}

module.exports = {restorePercentFeedback, restoreSchoolBank, litresBankEdits, restoreLitresBank, corrections, fractionMeaningCorrections, restoreFractionMeaningBytes, restoreHistoricalBytes, restorePercentPartScript};
