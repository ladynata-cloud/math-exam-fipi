// Имена величин по порядку шагов. «-» — выбор варианта, «_» — число без
// обозначения. Для количества допускаем n, для длины l. Ответ без буквы
// принимается на любом вычислительном шаге. У задач P итог идёт отдельно.
const parameterStepNames = {
  start:'n n n n n a', fold:'n n n n n a', cubic:'x a a n a', alg1:'n a - _ a',
  alg2:'a x - a a', alg3:'- - k t x a', alg4:'a - b c a a', alg5:'- a n x a',
  alg6:'b - k x n a', alg7:'- a - a t a', alg8:'- a n - a a', alg9:'c - - b a a',
  alg10:'- t t a a a', alg11:'f(1) a x - a x a', abs1:'x l - _ a', abs2:'t t n a a',
  abs3:'k g(0) - - a a', abs4:'t t a n a', abs5:'a - - - a a', abs6:'x _ _ f(16) a',
  abs7:'n - h h a', abs8:'l _ |x| a a a', abs9:'x - a a a', abs10:'- a x a a',
  abs11:'t y n n a a', geo1:'y a a a', geo2:'r k |2a+5| a', geo3:'_ a _ _ a',
  geo4:'a x y n a', geo5:'x a a n a', geo6:'a x a _ a', geo10:'c - u a a',
  geo7:'- t a n s d a', geo8:'n a y y n a', geo9:'y l x - a a', geo11:'t n t _ n a',
  fun1:'x x _ a a', fun2:'t t n a a', fun3:'a _ _ a a a', fun4:'t n n n a',
  fun5:'t - a a a', fun6:'x a n n a', fun7:'x _ a - a', fun8:'- _ - a a a',
  fun9:'t - a a n a', fun10:'- l n x x a', fun11:'- x _ n a a', q1:'x y a a',
  q2:'- a a a', q3:'x _ c x x', q4:'l x a a a', q5:'- _ - a a a',
  q6:'- n n n |a|', q7:'a x a a a', q8:'- x a m(3) a a', q9:'_ x a a a',
  q10:'- a a a a a', length:'- a |a-2| a', sides:'a - _ a a', cross:'- a a a a',
  P01:'a s x', P02:'n _ a a', P03:'x a a a', P04:'x n x x',
  P05:'a a n', P06:'n _ _', P07:'_ a a', P08:'x a a',
  P09:'t n n', P10:'n n a', P11:'x a x a x', P12:'x a x x _',
  P13:'n a a a n', P14:'u t p a a', P15:'|y| d a y a', P16:'a a n a n',
  P17:'n u u a', P18:'n s a a', P19:'x x a a', P20:'t t a a',
  P21:'f(0) _ n a', P22:'t t f(3/2) n', P23:'l a k a', P24:'k b a a',
  P25:'p s a s n', P26:'p n a n a', P27:'a a a a', P28:'x a b b',
  P29:'_ t a a', P30:'t n a _ a', P31:'a t a a', P32:'a t a a a',
  P33:'x k a a r', P34:'a k a a a', P35:'a a a d', P36:'a a a n',
  P37:'c t t t a', P38:'x z a a a', P39:'x a a a', P40:'a a a n'
};
function parameterVariable(task,index) {
  if (index == null) return task.id === 'q3' ? 'x' : task.id === 'q6' ? '|a|' : 'a';
  return parameterStepNames[task.id]?.split(' ')[index] || '_';
}
function parameterVariableHint(name) {
  if (name === '_') return 'Здесь запиши число без буквы.';
  if (name === '|a|') return 'Для b = |a| запиши неотрицательные значения без буквы, с b или с |a|. Для a укажи оба знака.';
  if (name === 'a') return 'Можно записать ответ без буквы или с a. Запись через |a| задаёт симметричные значения a.';
  return 'Можно записать ответ без буквы или с ' + name + '.';
}
// Вторая попытка. Уточняем действие, не показывая эталон шага.
function parameterRetry(task,index) {
  if (index == null) return 'Выбери одно значение из своего ответа и одно за его пределами. Для каждого проверь исходное условие. Отдельно подставь граничные значения.';
  const k = task.id === 'start' ? 4 : task.id === 'fold' ? 2 : 0;
  if (k) return [
    'Возьми a = −1. Может ли расстояние от x² до ' + k + ' быть таким?',
    'Реши x² = ' + k + '. Выпиши полученные x и зачеркни повторы.',
    'Возьми a = 1. Реши отдельно x² = ' + (k+1) + ' и x² = ' + (k-1) + '. Объедини два списка x.',
    'Запиши корни уравнений x² = ' + (2*k) + ' и x² = 0 в один ряд. Какие записи означают одно число?',
    'Возьми a = ' + (k+1) + '. Какая из величин ' + k + ' + a и ' + k + ' − a может быть квадратом?',
    'Составь таблицу из пяти случаев выше. Оставь только строки, где число разных корней совпало с требуемым.'
  ][index];
  if (task.id === 'q6') return [
    'Сначала возьми a = −2. Отметь −4 и −2, проверь знак между ними и отрази точки относительно нуля.',
    'Сосчитай целые по формуле «последнее − первое + 1». Приравняй (2n − 1) − (n + 1) + 1 к трём.',
    'При t = 1/2 правый конец равен 2n + 1. Выпиши последнее целое строго левее него и начни счёт с n + 1.',
    'Проверь t = 3/4. Между какими целыми теперь лежит 2n + 2t? Сосчитай целые, начиная с n + 1.',
    'Подставь каждое найденное n в b = n + t со своим диапазоном t. Перенеси три результата на одну прямую.'
  ][index];
  if (task.id === 'P25') return [
    'Запиши 0² = x² + y² + 2p и замени сумму квадратов числом из второго уравнения.',
    'Получи из s² = 2 + 2p формулу для p. Раскрой скобки в s² − 4p ≥ 0 и отметь, где возможно равенство.',
    'Для каждого конца отдельно найди p, затем сложи его с s. Не перепутай знак в линейном слагаемом.',
    'Вынеси s за скобку. Какой корень теряется при делении обеих частей на s?',
    'Для каждого s сначала проверь допустимость. При нулевом дискриминанте поменяй x и y местами и проверь, изменилась ли пара.'
  ][index];
  const row = task.steps[index];
  const name = parameterVariable(task,index);
  if (name === '-') return 'Сравни условия выбранного варианта с исходным. Найди один пример, на котором этот переход нужно проверить.';
  if (name === 'n') return 'Выпиши все варианты по одному, вычеркни недопустимые и повторы. Сверь число оставшихся с тем, что ввёл.';
  if (/^[[(]/.test(row[1])) return 'Отметь свои границы на прямой. Для каждой проверь саму точку и по одному значению слева и справа.';
  if (row[1].includes(';')) return 'Подставь каждое найденное значение отдельно. Проверь, все ли случаи из условия ты рассмотрел.';
  return index ? 'Сверь вычисление с предыдущим шагом. Подставь свой результат в последнее равенство и сравни обе части.' : 'Запиши равенство, из которого ты получил число. Подставь его обратно и проверь знак каждого слагаемого.';
}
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
  function parse(raw, absoluteTarget, name) {
    let variable;
    const variableName = s => /^(?:[a-z]|\|[axy]\|)$/.test(s) || (name && name !== '_' && s === name);
    function bind(s) {
      if (!variableName(s) || (variable && variable !== s)) fail('Во всех частях ответа используй одну и ту же переменную.');
      const allowed = name === '|a|' ? ['b','|a|','a'] : name === 'a' ? ['a','|a|'] : [name];
      if (name && !allowed.includes(s)) fail('Проверь, какую величину нужно найти. ' + parameterVariableHint(name));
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
      const membership = s.match(/^([^<>≤≥≠=∈∪]+?)(?:∈|=(?=[{[(]))/);
      if (membership) {
        bind(membership[1]);
        s = s.slice(membership[0].length);
      }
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
    if (absoluteTarget) s = s.replace(/^(?:b=\|a\||\|a\|=b)(?=∈)/,'b');
    // A lower-case u between sets denotes union. In 0 < u ≤ 1 and
    // u ∈ [0;1] it denotes the substitution from the question.
    const parts = s.split(/∪|u(?!или|[<>≤≥=≠∈]|$)|или/).flatMap(piece);
    // In №53 a bare non-negative answer denotes the requested values
    // of |a|. An answer explicitly in a must include both signs.
    const nonnegative = parts.every(p => cmp(p.lo,zero)>=0);
    if (absoluteTarget && variable === 'b' && !nonnegative) fail('Здесь b = |a|. Для b оставь только неотрицательные значения. Для обоих знаков используй a.');
    const magnitude = absoluteTarget && (variable === 'b' || (!variable && nonnegative));
    return canonical(variable==='|a|' || magnitude ? parts.flatMap(reflect) : parts);
  }
  function check(given,expected,target,name) {
    const wanted = parse(expected,target), got = parse(given,target,name);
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
  return (given,expected,formatOnly=false,name='') => {
    try {
      const target = name === '|a|' || expected != null && clean(expected).startsWith('|a|');
      if (target && !name) name = '|a|';
      if (formatOnly) {
        parse(given,target,name);
        return '';
      }
      return check(given,expected,target,name);
    }
    catch (error) { return error.message || 'Проверь запись ответа.'; }
  };
})();
function sameAnswer(given,expected,name) { return parameterCheck(given,expected,false,name) === ''; }
function formatFeedback(given,expected,name) { return parameterCheck(given,expected,false,name); }
function parameterFormatError(given,expected,name) { return parameterCheck(given,expected,true,name); }
function parameterExact(given,expected,name) { return sameAnswer(given,expected,name); }
