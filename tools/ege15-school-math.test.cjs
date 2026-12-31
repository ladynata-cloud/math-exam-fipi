// Run with node tools/ege15-school-math.test.cjs (no browser or packages).
'use strict';
const assert = require('node:assert/strict');
const {lessons, get} = require('../ege-profil/school-15/bank.js');

// Read the actual formula shown to the learner. Copying the generator's
// coefficient calculations here would miss typos in the HTML itself.
function inequality(html) {
  const tokens = html
    .replace(/<span class="frac"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, '(($1)/($2))')
    .replace(/log<sub>(.*?)<\/sub>/g, 'log($1)')
    .replaceAll('<sup>', '^(').replaceAll('</sup>', ')').replaceAll('²', '^(2)')
    .replace(/\|([^|]+)\|/g, 'abs($1)').replaceAll('−', '-')
    .replace(/\s/g, '').match(/\d+|log|abs|./gu);
  let i = 0;
  function group() {
    assert.equal(tokens[i++], '(', html);
    const value = sum();
    assert.equal(tokens[i++], ')', html);
    return value;
  }
  function factor() {
    let value;
    const token = tokens[i];
    if (token === '(') value = group();
    else {
      ++i;
      if (token === 'x') value = x => x;
      else if (token === 'log') {
        const base = group(), arg = group();
        value = x => {
          const b = base(x), u = arg(x);
          return b > 0 && b !== 1 && u > 0 ? Math.log(u) / Math.log(b) : NaN;
        };
      } else if (token === '-' || token === 'abs' || token === '√') {
        const arg = token === '-' ? factor() : group();
        const op = token === '-' ? n => -n : token === '√' ? Math.sqrt : Math.abs;
        value = x => op(arg(x));
      } else {
        assert.match(token, /^\d+$/, html);
        value = () => Number(token);
      }
    }
    if (tokens[i] !== '^') return value;
    ++i;
    const power = group();
    return x => value(x) ** power(x);
  }
  function product() {
    let value = factor();
    while (['·', '/', '(', 'x'].includes(tokens[i])) {
      const op = tokens[i];
      if (op === '·' || op === '/') ++i;
      const left = value, right = factor();
      // At thirds in the three-fraction problem floating point arithmetic
      // can leave a residual of about 10^-12 in a zero denominator.
      value = op !== '/' ? x => left(x) * right(x) : x => {
        const d = right(x);
        return Math.abs(d) < 1e-9 ? NaN : left(x) / d;
      };
    }
    return value;
  }
  function sum() {
    let value = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const left = value, sign = tokens[i++] === '+' ? 1 : -1, right = product();
      value = x => left(x) + sign * right(x);
    }
    return value;
  }
  const left = sum(), sign = tokens[i++], right = sum();
  assert.ok(['≤', '≥'].includes(sign), html);
  assert.equal(i, tokens.length, html);
  return x => {
    const delta = left(x) - right(x);
    if (!Number.isFinite(delta)) return undefined;
    return sign === '≤' ? delta <= 1e-8 : delta >= -1e-8;
  };
}

function number(text) {
  const s = String(text).replaceAll('−', '-');
  if (s === '-∞' || s === '+∞') return s === '-∞' ? -Infinity : Infinity;
  assert.match(s, /^-?\d+(?:\.\d+|\/[1-9]\d*)?$/);
  const [a, b = 1] = s.split('/');
  return a / b;
}

function readAnswer(answer) {
  const ends = new Set();
  const contains = answer.replace(/\s/g, '').split('∪').map(chunk => {
    if (/^\{[^{}]+\}$/.test(chunk)) {
      const x0 = number(chunk.slice(1, -1));
      assert.ok(Number.isFinite(x0), answer);
      ends.add(x0);
      return x => x === x0;
    }
    assert.match(chunk, /^[([][^;]+;[^;]+[)\]]$/);
    const [a, b] = chunk.slice(1, -1).split(';').map(number);
    assert.ok(a < b, answer);
    if (Number.isFinite(a)) ends.add(a); else assert.equal(chunk[0], '(');
    if (Number.isFinite(b)) ends.add(b); else assert.equal(chunk.at(-1), ')');
    return x => (x > a || x === a && chunk[0] === '[') &&
                (x < b || x === b && chunk.at(-1) === ']');
  });
  return {ends, has: x => contains.some(test => test(x))};
}

// Domain, including restrictions that disappear from the final answer.
// The graph is checked against the formula, never used to evaluate it.
function inDomain(kind, [a,b,c,d], x) {
  switch (kind) {
    case 'square': case 'audit2': return x !== c;
    case 'hole': case 'audit': case 'mix': return x !== a;
    case 'fix': case 'nested': case 'audit3': return x > a;
    case 'base': return x > a && x < d && x !== b;
    case 'rat': return x > b;
    case 'sum': return x !== a && x !== c;
    case 'root': return x >= b - 2;
    case 'line': case 'exp': case 'mono': case 'bound': case 'abs': return true;
    default: assert.fail('Specify the domain for ' + kind);
  }
}

const seen = new Set();
let total = 0, borders = 0;
for (const kind of Object.keys(lessons)) for (let i = 0; i < 14; ++i) {
  const task = get(kind, i);
  const label = kind + '[' + i + '] ' + task.formula + ' → ' + task.answer;
  assert.ok(!seen.has(task.formula), 'Repeated task ' + label);
  seen.add(task.formula);
  const original = inequality(task.formula);
  const answer = readAnswer(task.answer);
  const axis = task.axis.map(number);
  assert.deepEqual(axis, [...new Set(axis)].sort((a,b) => a - b), label);
  for (const x of answer.ends) assert.ok(axis.includes(x), 'Missing boundary ' + x + ' ' + label);
  borders += answer.ends.size;
  const points = new Set(task.probes.map(p => number(p.x)));
  for (let n = -96; n <= 320; ++n) points.add(n / 8);
  for (const [j,x] of axis.entries()) {
    // At a double zero, an offset of 0.001 keeps the residual above tolerance.
    for (const h of [-1, -0.001, 0, 0.001, 1]) points.add(x + h);
    if (j) points.add((axis[j-1] + x) / 2);
  }
  for (const x of points) {
    const actual = original(x);
    const where = label + ', x = ' + x;
    assert.equal(actual !== undefined, inDomain(kind, axis, x), 'Domain: ' + where);
    assert.equal(answer.has(x), actual === true, 'Answer: ' + where);
    ++total;
  }
  // In the writing workshop the first step asks for a counterexample.
  if (kind.startsWith('audit')) {
    assert.ok(task.claim, label);
    const witness = number(task.steps[0].key);
    assert.equal(witness, axis[kind === 'audit2' ? 1 : 0], label);
    assert.equal(original(witness), kind === 'audit2' ? true : undefined, label);
  }
}
console.log('OK: %d families, %d distinct tasks, %d finite boundaries, %d substitutions.',
            Object.keys(lessons).length, seen.size, borders, total);
