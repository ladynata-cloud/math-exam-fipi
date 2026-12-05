/* Each answer is stored as an integer number of twelfths of π. */
(() => {
  'use strict';
  function twelfths(raw) {
    const term = raw.trim().toLowerCase().replace(/пи|pi/g, 'π').replace(/−/g, '-');
    if (/^[+-]?\s*0$/.test(term)) return 0;
    const after = /^([+-]?)\s*(?:(\d+)\s*\*?\s*)?π(?:\s*\/\s*(\d+))?$/.exec(term);
    const before = /^([+-]?)\s*(\d+)\s*\/\s*(\d+)\s*\*?\s*π$/.exec(term);
    const m = after || before;
    if (!m) return null;
    const numerator = BigInt(m[2] || '1') * 12n * (m[1] === '-' ? -1n : 1n);
    const denominator = BigInt(m[3] || '1');
    if (denominator === 0n || numerator % denominator !== 0n) return null;
    const n = Number(numerator / denominator);
    return Number.isSafeInteger(n) ? n : null;
  }
  function parse(text) {
    if (typeof text !== 'string' || text.length > 4096) return null;
    const s = text.trim();
    if (/^(?:∅|\{\s*\}|нет(?:\s+корней)?)$/iu.test(s)) return [];
    if (!s) return null;
    const values = s.split(/[;,]|\r?\n/).map(twelfths);
    if (values.includes(null)) return null;
    return Array.from(new Set(values)).sort((a, b) => a - b);
  }
  function format(n) {
    if (!Number.isSafeInteger(n)) throw new RangeError('Требуется целое число двенадцатых π');
    if (n === 0) return '0';
    const a = Math.abs(n);
    const d = [12, 6, 4, 3, 2, 1].find(k => a % k === 0);
    const p = a / d, q = 12 / d;
    return (n < 0 ? '−' : '') + (p === 1 ? '' : p) + 'π' + (q === 1 ? '' : '/' + q);
  }
  const api = {parse, format};
  globalThis.Ege13Input = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
