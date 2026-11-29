/* Exact, offline versions of the two Fable exercise constructors. */
(function (root, factory) {
  const lab = factory();
  if (typeof module === 'object' && module.exports) module.exports = lab;
  else root.MathExamVisualLab = lab;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';
  function integer(raw) {
    if (typeof raw === 'number') return Number.isSafeInteger(raw) ? raw : null;
    if (typeof raw !== 'string') return null;
    const text = raw.trim().replace(/^−/, '-');
    if (!/^[+-]?\d+$/.test(text)) return null;
    const value = Number(text);
    return Number.isSafeInteger(value) ? value : null;
  }
  function createWitnessProblem(statement, domain, premise, conclusion) {
    const {min,max} = domain;
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || max < min) throw RangeError('Укажите целочисленный диапазон.');
    function checkAnswer(raw) {
      const x = integer(raw);
      if (x === null) return {kind:'integer'};
      if (x < min || x > max) return {kind:'domain'};
      const p = premise.test(x), q = conclusion.test(x);
      return {x,p,q,kind:!p ? 'premise' : q ? 'supports' : 'witness'};
    }
    return {statement,min,max,premise,conclusion,checkAnswer};
  }
  function createGrowthProblem(sequence, description) {
    // Generate the whole mathematical sample once. Only the visible part is
    // displayed. The next term is checked after an explicit learner prediction.
    if (!Array.isArray(sequence) || sequence.length < 3 || !sequence.every(Number.isSafeInteger)) throw RangeError('Нужны как минимум три целых значения.');
    const forecast = sequence[sequence.length - 1];
    const shown = Object.freeze(sequence.slice(0,-1));
    const differences = shown.slice(1).map((value,i) => value - shown[i]);
    if (!differences.every(Number.isSafeInteger)) throw RangeError('Разности выходят за пределы точных целых чисел.');
    function checkDifferences(raw) {
      if (!Array.isArray(raw) || raw.length !== differences.length || !differences.length) return false;
      return differences.every((value,i) => integer(raw[i]) === value);
    }
    function checkPrediction(raw) { return integer(raw) === forecast; }
    return {shown,description,checkDifferences,checkPrediction};
  }
  const display = value => String(value).replace('-','−');
  const witness = [
    createWitnessProblem('Каждое нечётное число в этом диапазоне больше 3.',{min:-5,max:15},
      {label:'Условие: число нечётное',test:x=>x%2!==0,show:x=>display(x)+(x%2===0?' — чётное число':' — нечётное число')},
      {label:'Вывод: число больше 3',test:x=>x>3,show:x=>display(x)+(x>3?' > 3':x===3?' = 3':' < 3')}),
    createWitnessProblem('Если целое число x положительно, то x² больше x.',{min:-2,max:5},
      {label:'Условие: x > 0',test:x=>x>0,show:x=>display(x)+(x>0?' > 0':x===0?' = 0':' < 0')},
      {label:'Вывод: x² > x',test:x=>x*x>x,show:x=>'('+display(x)+')² = '+display(x*x)+(x*x===x?' = ':' > ')+display(x)})
  ];
  const growth = [
    createGrowthProblem([1,2,3,4,5].map(n=>n*n*n),'Куб с ребром n содержит n · n · n единичных кубиков.'),
    createGrowthProblem([1,2,3,4,5].map(n=>n*(n+1)),'В прямоугольнике со сторонами n и n + 1 всего n · (n + 1) единичных клеток.')
  ];
  return {integer,display,createWitnessProblem,createGrowthProblem,witness,growth};
});
