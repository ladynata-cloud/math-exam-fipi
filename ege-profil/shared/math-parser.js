// Answer keys are exact. Numeric values are for drawing, never for equality.
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ProfileMath = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const invalid = (message = 'Проверьте знаки, числа и скобки.') => { throw new SyntaxError(message); };
  const parse = read => raw => {
    try {
      const s = String(raw ?? '').trim().toLowerCase().replace(/[−–—]/g, '-').replace(/[×·⋅]/g, '*');
      if (!s || s.length > 500) invalid('Введите ответ длиной до 500 знаков.');
      return {ok:true, message:'', ...read(s)};
    } catch (e) {
      return {ok:false, formatError:true, countsAttempt:false,
        message:e instanceof SyntaxError ? e.message : 'Проверьте запись ответа.'};
    }
  };
  const abs = n => n < 0n ? -n : n;
  function gcd(a,b) {
    a = abs(a); b = abs(b);
    while (b) [a,b] = [b,a%b];
    return a;
  }
  // (p + q sqrt(r)) / m. Keep a positive denominator and a square-free r.
  function form(p,q=0n,r=0n,m=1n) {
    if (!m) invalid('Знаменатель не может быть равен нулю.');
    if (!q || !r) q = r = 0n;
    if (r === 1n) { p += q; q = r = 0n; }
    const d = gcd(gcd(p,q),m) * (m < 0n ? -1n : 1n);
    p /= d; q /= d; m /= d;
    if ([p,q,m].some(n => abs(n) > 10n**80n)) invalid('Сократите выражение.');
    return {p,q,r,m};
  }
  const decimal = s => {
    const [n,f=''] = s.split(/[.,]/);
    return form(BigInt(n+f),0n,0n,10n**BigInt(f.length));
  };
  function result({p,q,r,m}) {
    const tuple = [p,q,r,m].map(String);
    return {key:tuple.join(':'), tuple, value:(Number(p)+Number(q)*Math.sqrt(Number(r)))/Number(m)};
  }
  const parseBlank1 = parse(s => {
    if (s.includes('/')) invalid('В бланк №1 нельзя записать обыкновенную дробь. Переведите её в десятичную. Попытка сохранена.');
    if (!/^[+-]?\d+(?:[.,]\d+)?$/.test(s)) invalid('Введите целое число или десятичную дробь через запятую или точку.');
    return result(decimal(s));
  });
  function rootOf({p,q,m}) {
    if (q || p<0n || p*m>100000000n) invalid('Под корнем укажите небольшое неотрицательное рациональное число.');
    let r = p*m, k = 1n;
    if (!r) return form(0n);
    for (let d=2n; d*d<=r; d++) {
      while (r%(d*d)===0n) { k*=d; r/=d*d; }
    }
    return form(0n,k,r,m);
  }
  function combine(a,b,op) {
    if (op === '/') {
      // Multiply by the conjugate, including the rational case.
      b = form(b.m*b.p,-b.m*b.q,b.r,b.p*b.p-b.q*b.q*b.r);
      op = '*';
    }
    if (a.r && b.r && a.r !== b.r) {
      if (op === '*' && !a.p && !b.p) {
        const d = gcd(a.r,b.r);
        return form(0n,a.q*b.q*d,(a.r/d)*(b.r/d),a.m*b.m);
      }
      invalid('Приведите ответ к выражению с одним квадратным корнем.');
    }
    const r = a.r || b.r;
    if (op === '*') return form(a.p*b.p+a.q*b.q*r,a.p*b.q+a.q*b.p,r,a.m*b.m);
    const sign = op === '+' ? 1n : -1n;
    return form(a.p*b.m+sign*b.p*a.m,a.q*b.m+sign*b.q*a.m,r,a.m*b.m);
  }
  function expression(s) {
    const tokens = s.replace(/sqrt/g,'√').match(/\d+(?:[.,]\d+)?|[^\s]/g) || [];
    let i=0;
    function atom() {
      const t = tokens[i++];
      if (t === '(') {
        const x = sum();
        if (tokens[i++] !== ')') invalid();
        return x;
      }
      if (t === '√') return rootOf(atom());
      if (t === '-') return combine(form(-1n),atom(),'*');
      if (t === '+') return atom();
      if (!t || !/^\d/.test(t)) invalid();
      return decimal(t);
    }
    function product() {
      let x = atom();
      while (i < tokens.length) {
        const t = tokens[i];
        if (t === '*' || t === '/') i++;
        else if (t !== '(' && t !== '√') break;
        x = combine(x,atom(),t === '/' ? '/' : '*');
      }
      return x;
    }
    function sum() {
      let x = product();
      while (tokens[i] === '+' || tokens[i] === '-') {
        const op = tokens[i++];
        x = combine(x,product(),op);
      }
      return x;
    }
    const x = sum();
    if (i !== tokens.length) invalid();
    return x;
  }
  function radical(s) {
    const match = s.trim().match(/^(arcsin|arccos|arctg|arctan)\s*(.+)$/);
    if (!match) return result(expression(s));
    const name = match[1] === 'arctan' ? 'arctg' : match[1];
    // Without parentheses only an unambiguous numeric argument is accepted.
    const raw = match[2].trim();
    if (raw.startsWith('(')) {
      let depth=0;
      for (let i=0;i<raw.length;i++) {
        if (raw[i]==='(') depth++;
        if (raw[i]===')' && --depth===0 && i!==raw.length-1) invalid();
      }
    } else if (!/^[+-]?\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?$/.test(raw)) invalid();
    const arg = expression(raw);
    const fn = {arcsin:Math.asin,arccos:Math.acos,arctg:Math.atan}[name];
    if (arg.q || (name !== 'arctg' && abs(arg.p)>arg.m)) invalid('Проверьте аргумент обратной тригонометрической функции.');
    const x = result(arg);
    return {key:name+'('+x.key+')',value:fn(x.value)};
  }
  const parseRadicalExpr = parse(radical);

  const parseAngleSet = parse(s => {
    // A decimal comma belongs to the coefficient before π. Other commas separate roots.
    s = s.replace(/pi|пи/g,'π').replace(/(^|[;,\s])([+-]?\d+),(\d+)(?=\s*\*?\s*π)/g,'$1$2.$3')
      .replace(/\s*\/\s*/g,'/').replace(/\s*\*\s*/g,'*').replace(/(^|[;,\s])([+-]?\d+(?:\.\d+)?(?:\/\d+)?)\s+π/g,'$1$2π')
      .replace(/([+-])\s+/g,'$1').replace(/\s*[,;]\s*/g,';');
    const angles = s.split(/[;]|\s+/).map(item => {
      if (/^[+-]?0(?:\.0+)?$/.test(item)) return form(0n);
      const m = /^([+-]?)(?:(\d+(?:\.\d+)?)(?:\/(\d+))?\*?)?π(?:\/(\d+))?$/.exec(item);
      if (!m || (m[3] && m[4])) invalid('Введите сами углы в радианах через точку с запятой. Можно писать π или pi.');
      const t = decimal(m[2] || '1');
      return form(m[1] === '-' ? -t.p : t.p,0n,0n,t.m*BigInt(m[3] || m[4] || '1'));
    });
    angles.sort((a,b) => sign(a.p*b.m-b.p*a.m));
    const keys = angles.map(a=>a.p+'/'+a.m);
    if (new Set(keys).size !== keys.length) invalid('Один и тот же корень указан дважды.');
    return {key:keys.join(';'),value:angles.map(x=>result(x).value),fractions:keys};
  });
  const sign = x => x>0n ? 1 : x<0n ? -1 : 0;
  function signOf(p,q,r) {
    if (!q || !r) return sign(p);
    if (!p || sign(p) === sign(q)) return sign(q);
    return sign(p)*sign(p*p-q*q*r);
  }
  function compare(a,b) {
    if (a.key === b.key) return 0;
    if (!a.tuple || !b.tuple) {
      if (a.value === b.value) invalid('Запишите совпадающие границы в одной форме.');
      return a.value < b.value ? -1 : 1;
    }
    // Sign of P + Q√r - V√s. Square only when both terms have the same sign.
    const [p,q,r,m] = a.tuple.map(BigInt), [u,v,s,n] = b.tuple.map(BigInt);
    const P=p*n-u*m, Q=q*n, V=v*m;
    const left=signOf(P,Q,r), right=sign(V);
    if (left !== right) return left < right ? -1 : 1;
    return left*signOf(P*P+Q*Q*r-V*V*s,2n*P*Q,r);
  }
  function endpoint(s) {
    s = s.trim();
    if (/^[+-]?(?:∞|inf|infinity)$/.test(s)) return s[0]==='-' ?
      {key:'-inf',value:-Infinity} : {key:'+inf',value:Infinity};
    return radical(s);
  }
  const parseIntervalSet = parse(s => {
    if (/^(?:∅|\{\s*\})$/.test(s)) return {key:'∅',value:[]};
    const pieces = s.split(/∪|u/).flatMap(part => {
      const t = part.trim();
      if (t.startsWith('{') && t.endsWith('}')) {
        return t.slice(1,-1).split(';').map(x => {
          const point = radical(x);
          return {l:point,r:point,lc:true,rc:true};
        });
      }
      if (!/^[[(].*[\])]$/.test(t)) invalid('Запишите промежутки через ∪, а отдельные точки в фигурных скобках.');
      const bounds = t.slice(1,-1).split(';');
      if (bounds.length !== 2) invalid('Разделите границы точкой с запятой.');
      const [l,r] = bounds.map(endpoint), lc=t[0]==='[', rc=t.endsWith(']');
      if (compare(l,r)>=0) invalid('Левая граница должна быть меньше правой. Отдельную точку запишите в фигурных скобках.');
      if ((lc && !Number.isFinite(l.value)) || (rc && !Number.isFinite(r.value))) invalid('У бесконечности ставится круглая скобка.');
      return [{l,r,lc,rc}];
    });
    pieces.sort((a,b)=>compare(a.l,b.l) || Number(b.lc)-Number(a.lc));
    const value = [];
    for (const x of pieces) {
      const prev = value.at(-1);
      const gap = prev && compare(x.l,prev.r);
      if (!prev || gap>0 || (gap===0 && !prev.rc && !x.lc)) value.push(x);
      else {
        const cmp = compare(x.r,prev.r);
        if (cmp>0) { prev.r=x.r; prev.rc=x.rc; }
        else if (cmp===0) prev.rc ||= x.rc;
      }
    }
    return {value,key:value.map(x=>(x.lc?'[':'(')+x.l.key+';'+x.r.key+(x.rc?']':')')).join('∪')};
  });
  return Object.freeze({parseBlank1,parseAngleSet,parseRadicalExpr,parseIntervalSet});
});
