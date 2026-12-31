// Match exact rational values and the bounded intervals used in these exercises.
function intervalNotation(value) {
  // Accept exact square-root notation, without evaluating user expressions.
  return value.replaceAll('а','a').replace(/^(?:a∈|a=)(?=[[(])/,'')
    .replaceAll('<=','≤').replaceAll('>=','≥')
    .replace(/(?:sqrt|√)\s*\((\d+)\)/gi,'√$1')
    .replace(/√\s+(\d+)/g,'√$1').replace(/\s*\+\s*/g,'+')
    .replace(/√(\d+)\+(\d+)/g,'$2+√$1');
}

// Match exact rational values, fixed radical endpoints and finite sets.
function interval(value) {
  const s = intervalNotation(value);
  function endpoint(raw) {
    if (/^-?\d+\+√\d+$/.test(raw)) return raw;
    const x = rational(raw);
    return x && x[0]%x[1] === 0n ? String(x[0]/x[1]) : null;
  }
  function bounds(left,lo,hi,right) {
    const a = endpoint(lo), b = endpoint(hi);
    return a && b ? left+a+';'+b+right : null;
  }
  // A prefix is allowed for interval notation only. "a = 2 ≤ a < 4" isn't a range.
  let m = /^([[(])(.+)([)\]])$/.exec(s);
  if (m) {
    const parts = m[2].split(m[2].includes(';') ? ';' : ',');
    return parts.length === 2 ? bounds(m[1],parts[0],parts[1],m[3]) : null;
  }
  m = /^(.+)([<≤])a([<≤])(.+)$/.exec(s);
  if (m) return bounds(m[2]==='≤'?'[':'(',m[1],m[4],m[3]==='≤'?']':')');
  m = /^(.+)([>≥])a([>≥])(.+)$/.exec(s);
  if (m) return bounds(m[3]==='≥'?'[':'(',m[4],m[1],m[2]==='≥'?']':')');
  return null;
}

function rational(value) {
  const signed = value.replace(/^([+-])\s+/,'$1').replace(/\/([+-])\s+/,'/$1');
  const m = /^([+-]?\d+)(?:\/([+-]?\d+)|[.,](\d+))?$/.exec(signed);
  if (!m || (m[2] && BigInt(m[2]) === 0n)) return null;
  return [BigInt(m[1]+(m[3] || '')), BigInt(m[2] || 1) * 10n**BigInt(m[3]?.length || 0)];
}

function equalNumbers(x,y) {
  return x && y && x[0]*y[1] === y[0]*x[1];
}

function finiteSet(value) {
  let s = value.replace(/^[aа][∈=]/,'').trim();
  if (s.startsWith('{') && s.endsWith('}')) s = s.slice(1,-1);
  const pieces = s.split(';').flatMap(item => {
    const term = item.trim();
    const both = /^±\s*(\d+(?:[.,/]\d+)?)$/.exec(term);
    return both ? [rational('-'+both[1]),rational(both[1])] : [rational(term)];
  });
  if (pieces.some(x => !x)) return null;
  return pieces.filter((x,i) => pieces.findIndex(y => equalNumbers(x,y)) === i);
}

export function checkAnswer(task, raw) {
  const value = raw.trim().replace(/[−–]/g,'-').replaceAll('⁄','/').replace(/\s*([;,()\[\]<>≥≤=∈/])\s*/g,'$1');
  if (!value) return [false, 'Впиши свой ответ. Можно сначала решить задачу в тетради.'];
  const collection = task.answer.startsWith('{');
  const range = !!interval(task.answer);
  function scalar() {
    if (task.variable !== 'a') return rational(value);
    if (value.endsWith('}')) {
      const numbers = finiteSet(value);
      return numbers?.length === 1 ? numbers[0] : null;
    }
    return rational(value.replace(/^[aа]=/,''));
  }
  const x = collection ? finiteSet(value) : range ? interval(value) : scalar();
  function matches(key) {
    if (collection || key.startsWith('{')) {
      const y = finiteSet(key);
      const items = collection ? x : finiteSet(value);
      return items && y && items.length === y.length && items.every(a => y.some(b => equalNumbers(a,b)));
    }
    if (range) return x && x === interval(key);
    return equalNumbers(x,rational(key));
  }
  if (matches(task.answer)) return [true, 'Ответ совпал. Проверь по образцу, все ли переходы в твоём решении обоснованы.'];
  for (const [key,help] of Object.entries(task.mistakes)) {
    if (key === (range ? intervalNotation(value) : value) || matches(key)) return [false, help];
  }
  if (collection) return [false, !x ?
    'Перечисли отдельные значения через точку с запятой. Фигурные скобки можно опустить.' :
    'Подставь каждое значение в исходное уравнение и проверь, учтены ли все особые случаи. Значения разделяй точкой с запятой.'];
  if (!x && range && task.answer.includes('√')) return [false,
    'Введи точные границы промежутка или двойное неравенство. Корень можно записать как √5 или sqrt(5).'];
  if (!x) return [false, range ?
    'Запиши один промежуток, например [0; 3), или неравенство вида 0 ≤ a < 3.' :
    'Введи одно число или дробь со знаком / и ненулевым знаменателем.'];
  if (task.guidance) return [false, task.guidance];
  if (task.hint) return [false,task.hint];
  return [false, range ? 'Проверь обе границы по отдельности. Сколько решений получается на каждой из них?' :
    'Ответ пока не совпал. Проверь, какую величину нужно найти. Ниже можно открыть подсказку.'];
}
