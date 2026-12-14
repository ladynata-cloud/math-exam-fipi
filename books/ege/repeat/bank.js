(function (root) {
  'use strict';
  const sets = typeof module !== 'undefined' && module.exports
    ? require('../../../ege-profil/visual-steps/common.js').compareNumberSets
    : root.compareNumberSets;
  const bank={base:[],profile:[]};
  function add(level,n,topic,task) {
    const row = bank[level][n] ||= [];
    if (row.length>=3) throw new Error('Duplicate practice item');
    row.push({...task,n,topic});
  }
  const get = (level,n,index=0) => bank[level]?.[n]?.[index];
  const norm = x => String(x).trim().replace(/[−–—]/g,'-').replace(/,/g,'.');
  function number(value) {
    const s=norm(value).replace(/\s*\/\s*/g,'/').replace(/^([+-]?)\./,'$10.');
    const m=s.match(/^([+-]?)(\d{1,30})(?:\.(\d{1,30})|\/([+-]?\d{1,30}))?$/);
    if (!m) return null;
    const [,sign,whole,part='',den]=m;
    let a=BigInt(whole+part)*(sign==='-'?-1n:1n);
    let b=den ? BigInt(den) : 10n**BigInt(part.length);
    if (b===0n) return null;
    if (b<0n) { a=-a; b=-b; }
    let x=a<0n?-a:a,y=b;
    while (y!==0n) [x,y]=[y,x%y];
    return String(a/x)+'/'+String(b/x);
  }
  function list(value) {
    const s=norm(value).replace(/^\{([^{}]+)\}$/,'$1').replace(/\s*\/\s*/g,'/');
    const parts=(s.includes(';') ? s.split(';') : s.split(/\s+/)).map(number);
    if (!parts.length || parts.includes(null) || new Set(parts).size!==parts.length) return null;
    return parts.sort().join(';');
  }
  function same(value,expected,kind) {
    const s=String(value).trim();
    if (!s || s.length>600) return false;
    if (kind==='set') {
      const input=s.replace(/^[aаxхt]\s*∈\s*/i,'');
      return sets(input,expected,'x');
    }
    if (kind==='digits') return /^\d+$/.test(String(expected)) && s.replace(/\s/g,'')===expected;
    const parse=kind==='list'?list:number;
    const a=parse(s);
    return a!==null && a===parse(expected);
  }
  function check(value,step) {
    if (same(value,step.a,step.kind)) return {ok:true};
    const options=Object.entries(step.errors||{});
    const diagnostic=options.findIndex(([key])=>
      same(value,key,step.kind) || norm(value)===norm(key));
    if (diagnostic>=0) return {ok:false,message:options[diagnostic][1],specific:true,diagnostic};
    const s=String(value).trim();
    const invalid=step.kind==='digits' ? !/^\d+$/.test(s.replace(/\s/g,'')) :
      step.kind==='set' ? !same(s,s.replace(/^[aаxхt]\s*∈\s*/i,''),'set') :
      step.kind==='list' ? list(s)===null : number(s)===null;
    const message=invalid ? ({
      digits:'Запиши цифры подряд в нужном порядке.',
      set:'Проверь скобки и границы. Между границами поставь точку с запятой, между промежутками — знак ∪.',
      list:'Раздели числа точкой с запятой. Каждое число запиши один раз.',
    }[step.kind]||'Запиши число без единиц измерения. Дробь можно ввести через косую черту, например 3/5.') :
      'Ответ пока не совпал. Проверь, что именно нужно найти, и попробуй ещё раз.';
    return {ok:false,message,invalid};
  }
  // Only canonical answers from authored exercise data go through this formatter.
  function format(value) {
    return value.replace(/-/g,'−').replace(/\./g,',').replace(/U/g,' ∪ ').replace(/;/g,'; ')
      .replace(/(\d+)\/(\d+)/g,'<span class="frac"><span>$1</span><span>$2</span></span>');
  }
  const api=Object.freeze({add,get,same,check,format});
  root.MERepeat=api;
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
})(globalThis);
