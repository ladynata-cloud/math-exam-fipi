// Finite unions. Rational endpoints are exact. Only the named irrational
// boundaries used by the practice sheets are supported, never JS expressions.
const parameterCheck = (() => {
  const neg = -1, pos = 1; // Sentinels for infinities. Finite values are objects.
  const zero = { n:0n, d:1n };
  const fail = message => { throw new Error(message); };
  const separator = 'Раздели границы или числа точкой с запятой. Запятая обозначает десятичную дробь.';
  const numeric = 'Запиши число, десятичную дробь или обыкновенную дробь через /.';
  const clean = raw => {
    if (typeof raw !== 'string' && typeof raw !== 'number') fail('Проверь запись ответа.');
    if (String(raw).length > 512) fail('Сократи запись ответа.');
    let s = String(raw).trim().toLowerCase()
      .replace(/log(?:_?2|_\{2\})(?:\s+(?=\d)|\s*(?=\())/g,'log₂');
    if (!s) fail('Сначала введи ответ.');
    if (/\d\s+\d/.test(s)) fail(separator);
    return s.replace(/[−–—‐‑﹣－]/g, '-').replace(/[⁄∕]/g, '/').replace(/\s+/g, '')
      .replace(/infinity|inf|бесконечность/g, '∞').replace(/а/g, 'a').replace(/х/g, 'x')
      .replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠').replace(/\.$/, '');
  };
  function decimal(s) {
    if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s)) fail(numeric);
    const [whole, frac = ''] = s.replace(/^[+-]/, '').split(/[.,]/);
    return { n: BigInt(whole + frac) * (s[0] === '-' ? -1n : 1n), d: 10n ** BigInt(frac.length) };
  }
  function number(s) {
    // Signed tags are ordered by their exact values: √2 < log₂12 < log₂15.
    const body = s.replace(/^[+-]/,'');
    const sign = s[0] === '-' ? -1 : 1;
    if (/^(?:√|sqrt)(?:2|\(2\))$/.test(body)) return {symbol:sign*2};
    if (/^log₂(?:1[25]|\(1[25]\))$/.test(body)) return {symbol:sign*(body.includes('5')?15:12)};
    if (/log|√|sqrt/.test(body)) fail('Не удалось прочитать эту границу. Для корня и логарифма используй sqrt(…) и log2(…). Поддерживаются только отдельные точные значения из курса.');
    const p = s.split('/');
    if (p.length > 2) fail(numeric);
    const x = decimal(p[0]);
    if (p.length === 1) return x;
    const y = decimal(p[1]);
    if (y.n === 0n) fail('В знаменателе нельзя ставить ноль.');
    return { n: x.n * y.d * (y.n < 0n ? -1n : 1n), d: x.d * (y.n < 0n ? -y.n : y.n) };
  }
  function opposite(x) {
    if (x === neg || x === pos) return -x;
    return x.symbol ? {symbol:-x.symbol} : {n:-x.n,d:x.d};
  }
  // Compare log₂(k) with n/d without rounding either to a JS number.
  // For 3 < n/d < 4, compare d ln(k/8) with (n−3d) ln(2).
  // ln(x) = 2 Σ z^(2j+1)/(2j+1), z=(x−1)/(x+1) ≤ 1/3.
  // At scale 8^m the tail after m terms is <1 unit. Rounding down each
  // power costs <9/8 units by geometric decay, hence <4 units per term.
  function logCompare(k,n,d) {
    if (n <= 3n*d) return 1;
    if (n >= 4n*d) return -1;
    function lower(x,m) {
      const a=x-8n,b=x+8n;
      let p=(8n**m)*a/b, total=0n;
      for (let i=1n;i<2n*m;i+=2n) {
        total+=2n*p/i;
        p=p*a*a/(b*b);
      }
      return total;
    }
    for (let m=16n;m<=2048n;m*=2n) {
      const lo=lower(BigInt(k),m), ln2=lower(16n,m), err=4n*m+1n;
      if (d*lo >= (n-3n*d)*(ln2+err)) return 1;
      if (d*(lo+err) <= (n-3n*d)*ln2) return -1;
    }
    fail('Запиши границу точно через логарифм без округления.');
  }
  function cmp(a,b) {
    if (a === b) return 0;
    if (a === neg || b === pos) return -1;
    if (a === pos || b === neg) return 1;
    if (a.symbol && b.symbol) return Math.sign(a.symbol-b.symbol);
    if (b.symbol) return -cmp(b,a);
    if (a.symbol) {
      if (a.symbol<0) return -cmp(opposite(a),opposite(b));
      if (a.symbol===2) return b.n<0n || b.n*b.n<2n*b.d*b.d ? 1 : -1;
      return logCompare(a.symbol,b.n,b.d);
    }
    const diff = a.n*b.d - b.n*a.d;
    return diff < 0n ? -1 : diff > 0n ? 1 : 0;
  }
  // Take the full inverse image of an interval under a ↦ |a|. Discard
  // the negative part before reflecting and swap endpoint inclusions.
  function reflect(p) {
    if (cmp(p.hi,zero)<0 || (cmp(p.hi,zero)===0 && !p.right)) return [];
    const clipped=cmp(p.lo,zero)<0;
    const lo=clipped?zero:p.lo, left=clipped||p.left;
    return [range(lo,p.hi,left,p.right),range(opposite(p.hi),opposite(lo),p.right,left)];
  }
  const point = x => ({lo:x, hi:x, left:true, right:true});
  const isPoint = p => cmp(p.lo,p.hi) === 0;
  function range(lo,hi,left,right) {
    if ((lo === neg && left) || (hi === pos && right)) fail('Рядом с бесконечностью нужна круглая скобка.');
    if (cmp(lo,hi) > 0) fail('Расположи границы промежутка от меньшей к большей.');
    if (cmp(lo,hi) === 0 && !(left && right)) fail('Промежуток с совпавшими границами и открытым концом пуст. Для одной точки используй фигурные скобки.');
    return {lo,hi,left,right};
  }
  function canonical(parts) {
    parts.sort((a,b) => cmp(a.lo,b.lo) || Number(b.left)-Number(a.left));
    const result = [];
    for (const p of parts) {
      const last = result[result.length-1];
      const gap = last ? cmp(p.lo,last.hi) : 1;
      if (gap > 0 || (gap === 0 && !(p.left || last.right))) {
        result.push(p);
      } else if (cmp(p.hi,last.hi) > 0) {
        last.hi = p.hi;
        last.right = p.right;
      } else if (cmp(p.hi,last.hi) === 0) {
        last.right = last.right || p.right;
      }
    }
    return result;
  }
  function parse(raw, absoluteTarget) {
    let variable;
    const variableName = s => /^(?:[axtybk]|\|a\|)$/.test(s);
    function bind(s) {
      if (!variableName(s) || (variable && variable !== s)) fail('Во всех частях ответа используй одну и ту же переменную.');
      variable = s;
    }
    function relation(s) {
      const bits = s.split(/([<>≤≥≠=])/);
      const reverse = {'<':'>','>':'<','≤':'≥','≥':'≤','=':'=','≠':'≠'};
      if (bits.length === 5 && variableName(bits[2])) {
        bind(bits[2]);
        let [lo,op,,op2,hi] = bits;
        if (/[>≥]/.test(op)) [lo,op,op2,hi] = [hi,reverse[op2],reverse[op],lo];
        if (!/[<≤]/.test(op) || !/[<≤]/.test(op2)) fail('Проверь направление знаков в двойном неравенстве.');
        return [range(number(lo),number(hi),op === '≤',op2 === '≤')];
      }
      if (bits.length !== 3) fail('Проверь знаки неравенства.');
      let [v,op,val] = bits;
      if (variableName(val)) [v,op,val] = [val,reverse[op],v];
      bind(v);
      if (op === '=' && val.startsWith('±')) return pair(val);
      const x = number(val);
      if (op === '=') return [point(x)];
      const lower = range(neg,x,false,op === '≤'), upper = range(x,pos,op === '≥',false);
      return op === '≠' ? [lower,upper] : /[<≤]/.test(op) ? [lower] : [upper];
    }
    function pair(s) {
      const x = number(s.slice(1));
      return [point(x),point(opposite(x))];
    }
    function piece(s) {
      if (!s) fail('После знака объединения нужен ещё один промежуток или точка.');
      if (/[<>≤≥≠=]/.test(s)) return relation(s);
      if (s === '∅' || s === '{}') return [];
      if (s === 'r' || s === 'ℝ') return [range(neg,pos,false,false)];
      if (/^[[(]/.test(s)) {
        if (!/[)\]]$/.test(s)) fail('Проверь закрывающую скобку промежутка.');
        const pair = s.slice(1,-1).split(';');
        if (pair.length !== 2 || !pair[0] || !pair[1]) fail(separator);
        const lo = pair[0] === '-∞' ? neg : number(pair[0]);
        const hi = /^\+?∞$/.test(pair[1]) ? pos : number(pair[1]);
        return [range(lo,hi,s[0] === '[',s.endsWith(']'))];
      }
      if (s[0] === '{') {
        if (!s.endsWith('}')) fail('Закрой множество фигурной скобкой.');
        s = s.slice(1,-1);
      }
      return s.split(';').flatMap(item => item.startsWith('±') ? pair(item) : [point(number(item))]);
    }
    let s = clean(raw);
    const membership = s.match(/^(\|a\||[axtybk])∈/);
    if (membership) {
      bind(membership[1]);
      s = s.slice(membership[0].length);
    }
    const parts = s.split(/∪|u|или/).flatMap(piece);
    // In №53 a bare non-negative answer denotes the requested values
    // of |a|. An answer explicitly in a must include both signs.
    const bareAbsolute=absoluteTarget && !variable && parts.every(p=>cmp(p.lo,zero)>=0);
    return canonical(variable==='|a|' || bareAbsolute ? parts.flatMap(reflect) : parts);
  }
  function check(given,expected) {
    const target = clean(expected).startsWith('|a|');
    const wanted = parse(expected,target), got = parse(given,target);
    const sameEnds = (a,b) => cmp(a.lo,b.lo) === 0 && cmp(a.hi,b.hi) === 0;
    if (got.length === wanted.length && got.every((p,i) => sameEnds(p,wanted[i]))) {
      if (got.every((p,i) => p.left === wanted[i].left && p.right === wanted[i].right)) return '';
      return 'Границы найдены. Подставь их в исходное условие и проверь круглые и квадратные скобки.';
    }
    const points = parts => parts.filter(isPoint).length;
    const have = points(got), need = points(wanted);
    if (have === 1 && need === 1 && got.length === 1 && wanted.length === 1) {
      const a = got[0].lo, b = wanted[0].lo;
      if (cmp(a,opposite(b))===0) return 'Проверь знак числа. Восстанови строку перед последним переносом.';
      if (b.symbol) return 'Нужна точная запись. Не заменяй корень или логарифм приближённым числом.';
      if (b.d > 1n && /[.,]/.test(String(given))) return 'Сравнение точное. Если дробь бесконечная, запиши её через / без округления.';
      return 'Подставь полученное число обратно и проверь вычисления.';
    }
    if (got.length === 1 && !have && need === wanted.length && need > 1) return 'Промежуток включает все числа между границами. Для отдельных значений используй фигурные скобки.';
    if (wanted.some(p=>p.lo.symbol||p.hi.symbol) && /\d[.,]\d/.test(String(given))) return 'Проверь точные границы. Сохрани корни и логарифмы без округления.';
    if (have < need) return 'Проверь особые значения по отдельности. Возможно, пропущена изолированная точка.';
    if (got.length < wanted.length) return 'Проверь каждый случай и точки внутри промежутков. Иногда одну точку нужно исключить.';
    if (got.length > wanted.length) return 'Сверь каждую часть ответа с условием. Проверь, нет ли лишних значений.';
    if (need === wanted.length) return 'Проверь каждое число подстановкой. Перечисляй значения через точку с запятой.';
    return 'Сверь границы, направление неравенств и ограничения исходной задачи.';
  }
  return (given,expected,formatOnly=false) => {
    try {
      if (formatOnly) {
        parse(given,false);
        return '';
      }
      return check(given,expected);
    }
    catch (error) { return error.message || 'Проверь запись ответа.'; }
  };
})();
function sameAnswer(given,expected) { return parameterCheck(given,expected) === ''; }
function formatFeedback(given,expected) { return parameterCheck(given,expected); }
function parameterFormatError(given,expected) { return parameterCheck(given,expected,true); }
function parameterExact(given,expected) { return sameAnswer(given,expected); }
