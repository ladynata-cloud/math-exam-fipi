// Exact parsing for the three explicitly requested forms. No expression evaluation.
function profileReasonCore() {
  const scenes = ['pair', 'own', 'change', 'later'];
  const keys = {
    13: ['a', 1, 'roots', ['0;1/3;1;5/3;2', '1/3;5/3'], ['-2/3;0;2/3;1', '-1;-2/3;0;2/3;1'], ['1;5/3;7/3;3', '5/3;7/3']],
    14: ['b', 2, 'number', ['12', '24'], ['9/8', '9/4'], ['1/3', '1/4']],
    15: ['b', 0, 'set', ['(2;5/2]', '[2;5/2]'], ['(-1;0)', '(-1;0]'], ['(-2;2)', '(-2;2]']],
    16: ['a', 2, 'number', ['220', '288'], ['40', '110'], ['432', '72']],
    17: ['b', 0, 'number', ['4', '2'], ['39', '78'], ['15', '12']],
    18: ['a', 1, 'set', ['[4;6)U(6;inf)', '[4;inf)'], ['{0}U[2;inf)', '[2;inf)'], ['(-inf;-2)U{-1}U(1;inf)', '(-inf;-2)U(1;inf)']],
    19: ['b', 0, 'number', ['143', '144'], ['180', '210'], ['22', '20']]
  };
  const numbers = Object.keys(keys);
  function clean(s) {
    return s.trim().replace(/[−–]/g, '-').replace(/[⁄∕]/g, '/').replace(/,/g, '.')
      .replace(/∞/g, 'inf').replace(/∪/g, 'U').replace(/\s*([;/U])\s*/g, '$1');
  }
  function rational(s) {
    const m = /^([+-]?)(?:(\d+)(?:\.(\d+))?|\.(\d+)|(\d+)\/([+-]?\d+))$/.exec(s.trim());
    if (!m) return null;
    const fraction = m[3] || m[4] || '';
    let n = BigInt(m[5] || (m[2] || '0') + fraction) * (m[1] === '-' ? -1n : 1n);
    let d = m[6] ? BigInt(m[6]) : 10n ** BigInt(fraction.length);
    if (!d) return null;
    if (d < 0n) { d = -d; n = -n; }
    let a = n < 0n ? -n : n, b = d;
    while (b) [a, b] = [b, a % b];
    return { n: n / a, d: d / a };
  }
  function end(s) {
    if (/^[+-]?inf$/i.test(s.trim())) return { n: s.trim()[0] === '-' ? -1n : 1n, d: 0n };
    return rational(s);
  }
  function compare(a, b) {
    if (!a.d && !b.d) return Number(a.n - b.n);
    return Math.sign(Number(a.n * b.d - b.n * a.d));
  }
  const label = x => x.n + '/' + x.d;
  function interval(s) {
    const point = /^\{([^{}]+)\}$/.exec(s);
    if (point) {
      const x = rational(point[1]);
      return x && { a:x, b:x, left:true, right:true };
    }
    const sides = s.slice(1, -1).split(';');
    if (!/^[[(].*[\])]$/.test(s) || sides.length !== 2) return null;
    const a = end(sides[0]), b = end(sides[1]), left = s[0] === '[', right = s.endsWith(']');
    if (!a || !b || (!a.d && left) || (!b.d && right) || compare(a,b) > 0 ||
        (compare(a,b) === 0 && !(left && right))) return null;
    return { a, b, left, right };
  }
  // Accept equivalent unions, including a separate endpoint and permuted pieces.
  function union(s) {
    const parts = s.split(/[uU]/).map(interval);
    if (parts.some(x => !x)) return null;
    const result = [];
    for (const x of parts.sort((p,q) => compare(p.a,q.a) || Number(q.left) - Number(p.left))) {
      const last = result.at(-1);
      if (!last || compare(last.b,x.a) < 0 || (compare(last.b,x.a) === 0 && !last.right && !x.left)) {
        result.push(x);
      } else if (compare(last.b,x.b) < 0) {
        last.b = x.b;
        last.right = x.right;
      } else if (compare(last.b,x.b) === 0) last.right ||= x.right;
    }
    const ends = result.map(x => [label(x.a), label(x.b)].join(';'));
    return { ends: ends.join('|'), value: result.map((x,i) =>
      (x.left ? '[' : '(') + ends[i] + (x.right ? ']' : ')')).join('|') };
  }
  function parse(kind, s) {
    if (s.length > 180) return null;
    const v = clean(s);
    if (kind === 'set') return union(v);
    const list = (kind === 'roots' ? v.split(';') : [v]).map(rational);
    if (list.some(x => !x)) return null;
    const values = list.sort(compare).map(label);
    return { values, value: values.join(';') };
  }
  function grade(n, stage, input) {
    const kind = keys[n][2], [answer, trap] = keys[n][2 + scenes.indexOf(stage)];
    if (!input.trim()) return 'empty';
    const got = parse(kind, input), want = parse(kind, answer);
    if (!got) return 'format';
    if (got.value === want.value) return 'ok';
    if (got.value === parse(kind, trap).value) return 'trap';
    if (kind === 'roots') {
      if (new Set(got.values).size !== got.values.length) return 'duplicate';
      return got.values.every(x => want.values.includes(x)) ? 'missingRoot' : 'outside';
    }
    if (kind === 'set' && got.ends === want.ends) return 'brackets';
    return 'wrong';
  }

  const week = 7 * 24 * 60 * 60 * 1000;
  // A diagnostic identifying the missing step counts as help without a button click.
  function feedbackCode(s, allow) {
    if (!['trap', 'brackets', 'duplicate', 'outside', 'missingRoot'].includes(s.code)) return s.code;
    if (!allow) return 'wrong';
    s.cue = true;
    return s.code;
  }
  function result(s) {
    if (s.code === 'ok') return s.before ? 'seen' : s.helped ? 'assisted' : s.cue ? 'guided' : s.tries === 1 ? 'first' : 'corrected';
    if (s.read) return 'opened';
    if (s.hint) return 'tipTaken';
    if (s.cue) return 'cueTaken';
    return s.tries ? 'pending' : 'none';
  }
  function attempt(n, stage, s, now) {
    s.code = grade(n, stage, s.input);
    if (['empty', 'format'].includes(s.code)) return;
    if (!s.tries) {
      s.started = now;
      s.first = s.code;
    }
    if (s.code === 'ok') {
      s.before = !!s.read;
      s.helped = !!s.hint;
    }
    s.tries = (s.tries || 0) + 1;
  }
  return { scenes, keys, numbers, grade, week, result, attempt, feedbackCode };
}
