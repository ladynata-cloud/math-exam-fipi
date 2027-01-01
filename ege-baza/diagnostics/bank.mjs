// Identifiers, numeric checks and destinations must not depend on translated labels.
export const bridges = {
  division: ['/trainers/delenie-ugolkom-trainer.html', 'trial-digit'],
  decimals: ['/trainers/delenie-ugolkom-trainer.html', 'decimal-shift'],
  quotient: ['/trainers/delenie-ugolkom-trainer.html', 'decimal-tail'],
  fractions: ['/trainers/obyknovennye-drobi-trainer.html', 'lcm-denom'],
  negatives: ['/trainers/otricatelnye-chisla-trainer.html', 'minus-minus'],
  brackets: ['/trainers/otricatelnye-chisla-trainer.html', 'brackets'],
  powers: ['/trainers/otricatelnye-chisla-trainer.html', 'powers'],
  rentgen: ['/likbez/rentgen-scheta.html']
};

const task = (id, pos, lesson, answer, traps = []) => ({id: 'diag_' + id, pos, lesson, answer, traps});
const calc = (id, values, category, bridge = category) => ({id, values, kind: 'likbez', category, bridge});
const concept = (id, ...values) => ({id, values, kind: 'concept'});

export const modes = {
  base: [
    task('b01_buses', 1, 'practice-transport', 7, [
      concept('roundDown', 6),
      concept('partialBus', 6.1, 6.2, 6.17, 6.18),
      calc('quotient', [5, 8], 'division')
    ]),
    task('b14_dec', 14, 'practice-decimal-division', 41.8, [
      calc('additionFirst', [62.5], 'order_of_ops', 'rentgen'),
      calc('decimalShift', [5.8, 2.2], 'decimals')
    ]),
    task('b04_neg', 4, 'practice-electric', 31, [
      calc('negativeSquare', [-1], 'negatives', 'powers'),
      calc('twoMinuses', [1, -31], 'negatives'),
      calc('doubled', [23], 'order_of_ops', 'powers')
    ]),
    task('b14_frac', 14, 'practice-fraction-expression', 7, [
      calc('subtractDenominators', [24], 'fractions'),
      calc('partialProduct', [9.75], 'order_of_ops', 'fractions'),
      calc('denominatorOnly', [4], 'fractions')
    ]),
    task('b05_prob', 5, 'practice-probability-opposite', 0.72, [
      concept('opposite', 0.28),
      concept('count', 18),
      calc('toDecimal', [0.7, 0.36, 0.18], 'decimals', 'quotient')
    ]),
    task('b15_pct', 15, 'practice-percent-chain', 1980, [concept('sameBase', 2000)]),
    task('b07_slope', 7, 'practice-graph-slope', 0.5, [
      concept('inverseSlope', 2),
      calc('delta', [-0.5, 0], 'negatives')
    ]),
    task('b09_grid', 9, 'grid', 6, [concept('half', 12), concept('span', 9, 18)]),
    task('b17_lin', 17, 'equations-brackets', 6, [
      calc('minusOutside', [0], 'negatives', 'brackets'),
      calc('negativeRatio', [-6], 'negatives'),
      concept('expand', 4.5)
    ]),
    task('b21_cuts', 21, 'practice-whole-count', 11, [concept('sum', 12), concept('cuts', 10)])
  ],
  grade5: [
    task('g12_midline', 12, 'triangle', 9, [concept('linearArea', 18), concept('trapezoid', 27)]),
    task('g11_liquid', 11, 'practice-pour', 12, [concept('linearVolume', 24), concept('direct', 96, 192)]),
    task('g16_powlog', 16, 'practice-log-value', 30, [concept('sumPowers', 11, 35), concept('lostPower', 6)]),
    task('g17_root', 17, 'practice-radical-equation', 5, [
      concept('extraneous', -3),
      calc('quadraticSigns', [-5, 3], 'negatives', 'brackets')
    ]),
    task('g18_axis', 18, 'numberline', 2, [
      calc('oddPower', [3], 'negatives', 'powers'),
      calc('reciprocal', [4], 'negatives'),
      concept('negative', 1)
    ]),
    task('g19_div15', 19, 'practice-digits-delete', null),
    task('g20_avgspeed', 20, 'practice-average-speed', 78, [concept('sameTime', 75), concept('sameLength', 72)]),
    task('g21_mushrooms', 21, 'practice-mushroom-count', 19, [
      concept('otherType', 11), concept('boundary', 18, 20, 12)
    ])
  ]
};

export const completeNumber = raw => /^-?\d+(?:[.,]\d+)?$/.test(raw);
export const inputPattern = /^-?(?:\d+(?:,\d*)?)?$/;

function digitError(raw) {
  if (!/^\d+$/.test(raw)) return 'natural';
  if (raw.length === 3) return 'discarded';
  if (raw.length !== 5) return 'length';
  let cursor = 0;
  for (const digit of raw) {
    cursor = '74513625'.indexOf(digit, cursor) + 1;
    if (cursor === 0) return 'order';
  }
  const n = Number(raw);
  if (n % 5) return n % 3 ? 'neither' : 'onlyThree';
  return n % 3 ? 'onlyFive' : null;
}

export function evaluate(item, raw) {
  if (raw === '') return {kind: 'skipped'};
  if (!completeNumber(raw)) return {kind: 'incomplete'};
  if (item.id === 'diag_g19_div15') {
    const id = digitError(raw);
    return id ? {id, kind: 'concept'} : {kind: 'correct'};
  }
  const n = Number(raw.replace(',', '.'));
  if (item.answer === n) return {kind: 'correct'};
  return item.traps.find(trap => trap.values.includes(n)) || {kind: 'unknown'};
}

export function bridgeUrl(mode, item, trap) {
  const [path, drill] = bridges[trap.bridge];
  // Likbez.back() uses the same-site path in "from". Its "trap" and "mode"
  // select a real arithmetic drill, not our diagnostic error code or variant.
  const back = '/ege-baza/diagnostics/?resume=1&mode=' + mode + '&focus=' + item.id;
  const query = new URLSearchParams({
    from: back, source: 'ege-baza-diag', task: item.pos, cause: trap.id
  });
  if (drill) {
    query.set('trap', drill);
    query.set('count', '5');
    if (path.includes('otricatelnye')) query.set('mode', 'pairs');
  } else query.set('autostart', '1');
  return path + '?' + query;
}
