'use strict';
const lessons = Object.create(null);
function frac(top, bottom) {
  return '<span class="frac"><span>' + top + '</span><span>' + bottom + '</span></span>';
}

// Не склеиваем разряды, не округляем близкие ответы до машинного числа.
function stepNumber(raw) {
  const s = String(raw).trim().replace(/[−–—]/g,'-').replace(',','.')
    .replace(/\s*[⁄÷/]\s*/g,'/').replace(/^([+-]?)\./,(_,sign)=>sign+'0.');
  const m = /^([+-]?)(\d{1,20})(?:\.(\d{1,20})|\/(\d{1,20}))?$/.exec(s);
  if (!m) return null;
  const den = m[4] ? BigInt(m[4]) : 10n**BigInt((m[3]||'').length);
  if (!den) return null;
  return [(m[1]==='-' ? -1n : 1n)*BigInt(m[2]+(m[3]||'')), den];
}
function equalStepNumbers(a,b) {
  const x=stepNumber(a), y=stepNumber(b);
  return !!(x && y && x[0]*y[1]===x[1]*y[0]);
}

// Замкнутые концы и изолированные точки учитываются при объединении.
// Конечные границы остаются точными дробями, даже если десятичные записи близки.
function compareNumberSets(input, expected, variable) {
  const cmp = (a,b) => {
    if (!a[1] && !b[1]) return Number(a[0]-b[0]);
    const v = a[0]*b[1] - b[0]*a[1];
    return v < 0n ? -1 : v > 0n ? 1 : 0;
  };
  function number(s) {
    if (/^[+]?∞$/.test(s)) return [1n,0n];
    if (s==='-∞') return [-1n,0n];
    const match = s.match(/^([+-]?)(\d{1,20})(?:\.(\d{1,20}))?(?:\/(\d{1,20}))?$/);
    if (!match) return null;
    const [,sign,whole,frac='',den='1'] = match;
    if (BigInt(den)===0n) return null;
    return [BigInt(whole+frac)*(sign==='-'?-1n:1n),10n**BigInt(frac.length)*BigInt(den)];
  }
  function read(value) {
    let s=String(value).trim().toLowerCase();
    if(!s || s.length>600 || /\d\s+\d/.test(s)) return null;
    s=s.replace(/\s/g,'').replace(/[−–—]/g,'-').replace(/,/g,'.')
       .replace(/infinity|inf|oo|беск(?:онечность)?/g,'∞');
    if (s.startsWith(variable+'∈')) s=s.slice(2);
    const parts=[];
    for (const t of s.split(/[∪u⋃]/)) {
      if (/^\{[^{}]+\}$/.test(t)) {
        for (const x of t.slice(1,-1).split(';')) {
          const a=number(x);
          if(!a || !a[1]) return null;
          parts.push({a,b:a,lc:true,rc:true});
        }
        continue;
      }
      const m=t.match(/^([[(])([^;]+);([^;]+)([)\]])$/);
      if (!m) return null;
      const a=number(m[2]), b=number(m[3]), lc=m[1]==='[', rc=m[4]===']';
      if (!a || !b || (!a[1]&&lc) || (!b[1]&&rc) || cmp(a,b)>0) return null;
      if (cmp(a,b)===0 && !(lc&&rc)) continue;
      parts.push({a,b,lc,rc});
    }
    parts.sort((x,y)=>cmp(x.a,y.a)||Number(y.lc)-Number(x.lc));
    const out=[];
    for (const next of parts) {
      const last=out[out.length-1];
      if (!last || cmp(last.b,next.a)<0 ||
          (cmp(last.b,next.a)===0 && !last.rc && !next.lc)) {
        out.push(next);
      } else if (cmp(last.b,next.b)<0) {
        last.b=next.b;
        last.rc=next.rc;
      } else if (cmp(last.b,next.b)===0) last.rc=last.rc||next.rc;
    }
    return out;
  }
  const left=read(input),right=read(expected);
  return Boolean(left && right && left.length===right.length && left.every((item,i)=>{
    const ref=right[i];
    return item.lc===ref.lc && item.rc===ref.rc && !cmp(item.a,ref.a) && !cmp(item.b,ref.b);
  }));
}
if(typeof module!=='undefined' && module.exports) module.exports = {compareNumberSets,stepNumber,equalStepNumbers};
