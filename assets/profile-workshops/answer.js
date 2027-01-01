import {quick} from './quick-data.js';
import * as sharedMath from '../../ege-profil/shared/math-parser.js';

// Native ES modules expose the browser API. Node and the single-file build use CommonJS.
const math = globalThis.ProfileMath || sharedMath.default;

// Match exact rational values and the bounded intervals used in these exercises.
function intervalNotation(value) {
  return value.replaceAll('а','a').replace(/^a∈(?=[[(])/,'')
    .replaceAll('<=','≤').replaceAll('>=','≥');
}

// Normalize a complete numeric token, never a suffix after a parenthesis.
function integerToken(value) {
  const m = /^([+-]?)\s*(\d+)(?:[.,]0+)?$/.exec(value);
  return m && String(BigInt(m[1]+m[2]));
}

function endpoint(value) {
  const integer = integerToken(value);
  if (integer !== null) return integer;
  // These exercises ask for a simplified expression. Reject repeated signs
  // and trailing summands without restricting the sign or coefficient of a radical.
  if (/[+-]\s*[+-]/.test(value) || /[+-]\s*0$/.test(value)) return null;
  const x = math.parseRadicalExpr(value);
  if (!x.ok || !x.tuple) return null;
  const [p,q,,m] = x.tuple;
  return q === '0' ? (m === '1' ? p : p+'/'+m) : x.key;
}

function bracketed(text, parseBound=endpoint) {
  if (!/^[[(]/.test(text) || !/[)\]]$/.test(text)) return null;
  const body = text.slice(1,-1);
  // Without a semicolon, only one comma is unambiguous and it separates the ends.
  const bounds = body.split(body.includes(';') ? ';' : ',');
  if (bounds.length !== 2) return null;
  const [lo,hi] = bounds.map(v => parseBound(v));
  if (lo === null || hi === null) return null;
  return {left:text[0],lo,hi,right:text.at(-1)};
}

// The two transfer cards allow a second interval. Compare the actual union,
// including overlaps and singletons, without rounding a fractional split point.
function rationalBound(value) {
  const pair = rational(value);
  if (!pair) return null;
  const [p,q] = pair;
  return q < 0n ? [-p,-q] : pair;
}
const cmp = ([a,b],[c,d]) => a*d-c*b;
const spell = ([p,q]) => p%q === 0n ? String(p/q) : p+'/'+q;
function intervalUnion(text) {
  const pieces = text.split('∪');
  if (pieces.length !== 2) return null;
  let [a,b] = pieces.map(s => bracketed(s,rationalBound));
  for (const p of [a,b]) {
    if (!p || cmp(p.lo,p.hi)>0n) return null;
    if (cmp(p.lo,p.hi)===0n && (p.left!=='[' || p.right!==']')) return null;
  }
  if (cmp(a.lo,b.lo)>0n || (cmp(a.lo,b.lo)===0n && b.left==='[')) [a,b] = [b,a];
  const gap = cmp(b.lo,a.hi);
  if (gap>0n || (gap===0n && a.right===')' && b.left==='(')) return null;
  const end = cmp(a.hi,b.hi);
  const last = end>0n || (end===0n && a.right===']') ? a : b;
  return a.left+spell(a.lo)+';'+spell(last.hi)+last.right;
}

function interval(value,allowUnion=false) {
  const s = intervalNotation(value);
  if (allowUnion && s.includes('∪')) return intervalUnion(s);
  const parseBound = allowUnion ? value => {
    const fraction = rationalBound(value);
    return fraction ? spell(fraction) : endpoint(value);
  } : endpoint;
  const p = bracketed(s,parseBound);
  if (p) return p.left+p.lo+';'+p.hi+p.right;
  const m = /^([^<>≤≥]+)([<≤>≥])a([<≤>≥])([^<>≤≥]+)$/.exec(s);
  if (!m) return null;
  const a = parseBound(m[1]), b = parseBound(m[4]);
  if (a === null || b === null) return null;
  if ('<≤'.includes(m[2]) && '<≤'.includes(m[3]))
    return (m[2]==='≤'?'[':'(')+a+';'+b+(m[3]==='≤'?']':')');
  if ('>≥'.includes(m[2]) && '>≥'.includes(m[3]))
    return (m[3]==='≥'?'[':'(')+b+';'+a+(m[2]==='≥'?']':')');
  return null;
}

export function wrongBrackets(raw, expected) {
  const normalize = value => value.trim().replace(/[−–]/g,'-').replaceAll('⩽','≤').replaceAll('⩾','≥')
    .replace(/\s*([;,()\[\]<>≥≤=∈/])\s*/g,'$1');
  const a = interval(normalize(raw)), b = interval(normalize(expected));
  return !!(a && b && a !== b && a.slice(1,-1) === b.slice(1,-1));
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
  const value = raw.trim().replaceAll('⩽','≤').replaceAll('⩾','≥').replace(/[−–]/g,'-').replaceAll('⁄','/').replace(/\s*([;,()\[\]<>≥≤=∈/])\s*/g,'$1');
  if (!value) return [false, 'Впиши свой ответ. Можно сначала решить задачу в тетради.'];
  if (task.code === 'К-72' && /^(?:нет|невозможно|нельзя|не существует)[.!]?$/iu.test(value)) return [false, task.mistakes['нет']];
  const range = !!interval(task.answer);
  if (range && /^[aа]=(?=[[(])/.test(value)) return [false,
    'Параметр a — число, а промежуток — множество. Напиши a ∈ перед промежутком или оставь только промежуток. Затем проверь границы.'];
  const allowUnion = task.code === 'К-71' || task.code === 'К-39';
  const collection = task.answer.startsWith('{');
  function scalar() {
    if (task === quick[17].step) {
      // Only this ratio allows a colon and integer-valued decimals on both sides.
      const parts = value.split(/\s*[:∶/]\s*/);
      if (parts.length === 2) {
        const [p,q] = parts.map(integerToken);
        return p === null || q === null || q === '0' ? null : [BigInt(p),BigInt(q)];
      }
    }
    if (task.variable !== 'a') return rational(value);
    if (value.endsWith('}')) {
      const numbers = finiteSet(value);
      return numbers?.length === 1 ? numbers[0] : null;
    }
    return rational(value.replace(/^[aа]=/,''));
  }
  const x = collection ? finiteSet(value) : range ? interval(value,allowUnion) : scalar();
  function matches(key) {
    if (collection || key.startsWith('{')) {
      const y = finiteSet(key);
      const items = collection ? x : finiteSet(value);
      return items && y && items.length === y.length && items.every(a => y.some(b => equalNumbers(a,b)));
    }
    if (range) return x && x === interval(key);
    return equalNumbers(x,rational(key));
  }
  if (!range && !collection && /√|sqrt/i.test(task.answer+value)) {
    const y = math.parseRadicalExpr(value), z = math.parseRadicalExpr(task.answer);
    if (y.ok && z.ok && y.key === z.key) return [true,'Ответ совпал. Обоснуй преобразования с корнем.'];
  }
  if (matches(task.answer)) return [true, 'Ответ совпал. Проверь по образцу, все ли переходы в твоём решении обоснованы.'];
  for (const [key,help] of Object.entries(task.mistakes)) {
    if (key === (range ? intervalNotation(value) : value) || matches(key)) return [false, help];
  }
  if (!x && allowUnion && value.includes('∪')) return [false,
    'Проверь запись обоих промежутков. Не потерялась ли точка или целый промежуток между ними?'];
  if (collection) return [false, !x ?
    'Перечисли отдельные значения через точку с запятой. Фигурные скобки можно опустить.' :
    'Подставь каждое значение в исходное уравнение и проверь, учтены ли все особые случаи. Значения разделяй точкой с запятой.'];
  if (!x && range && task.answer.includes('√')) return [false,
    'Введи точные границы промежутка или двойное неравенство. Корень можно записать как √5 или sqrt(5).'];
  if (!x && task.code === 'К-72') return [false, 'Если построение возможно, введи площадь основания. Если невозможно, напиши «нет».'];
  if (!x) return [false, range ?
    'Запиши один промежуток, например [0; 3), или неравенство вида 0 ≤ a < 3.' :
    'Введи одно число или дробь со знаком / и ненулевым знаменателем.'];
  if (task.guidance) return [false, task.guidance];
  if (task.hint) return [false,task.hint];
  return [false, range ? 'Проверь обе границы по отдельности. Сколько решений получается на каждой из них?' :
    'Ответ пока не совпал. Проверь, какую величину нужно найти. Ниже можно открыть подсказку.'];
}
