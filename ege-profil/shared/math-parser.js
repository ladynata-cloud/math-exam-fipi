// Exact keys for checking answers. Decimal approximations are for display only.
(function (root) {
  'use strict';
  const fail = message => ({ok: false, message});
  function check(condition) { if (!condition) throw new RangeError('format'); }
  function text(input) {
    const s = String(input ?? '').trim().replace(/[−–—]/g, '-').replace(/[·×⋅]/g, '*');
    check(s.length && s.length <= 1024);
    return s;
  }
  const abs = x => x < 0n ? -x : x;
  function gcd(a,b) {
    a = abs(a); b = abs(b);
    while (b) [a,b] = [b,a%b];
    return a;
  }
  // (p + q√r) / m, with m positive, r square-free and the common factor removed.
  function form(p,q=0n,r=0n,m=1n) {
    check(m !== 0n);
    if (!r || !q) q = r = 0n;
    if (m < 0n) { m=-m; p=-p; q=-q; }
    const d = gcd(gcd(p,q),m);
    const a = [p/d,q/d,r,m/d];
    check(a.every(x=>abs(x)<=9007199254740991n));
    return a;
  }
  function decimal(s) {
    check(/^[+-]?\d+(?:[.,]\d+)?$/.test(s) && s.length<=24);
    const [whole,part=''] = s.split(/[.,]/);
    return form(BigInt(whole+part),0n,0n,10n**BigInt(part.length));
  }
  function squareRoot([a,b,,d]) {
    check(!b && a>=0n && a*d<=100000000n);
    let rad=a*d, q=1n;
    if (!rad) return form(0n);
    for (let k=2n;k*k<=rad;k++) while (rad%(k*k)===0n) { q*=k; rad/=k*k; }
    return rad===1n ? form(q,0n,0n,d) : form(0n,q,rad,d);
  }
  function combine([p,q,r,m],op,[a,b,c,d]) {
    if (op==='/') return combine([p,q,r,m],'*',form(d*a,-d*b,c,a*a-b*b*c));
    if (r && c && r!==c) {
      check(op==='*' && !p && !a);
      const g=gcd(r,c), rad=(r/g)*(c/g);
      return form(0n,q*b*g,rad,m*d);
    }
    const t=r||c;
    if (op==='*') return form(p*a+q*b*t,p*b+q*a,t,m*d);
    const sign=op==='+'?1n:-1n;
    return form(p*d+sign*a*m,q*d+sign*b*m,t,m*d);
  }
  function algebra(raw) {
    const s=raw.replace(/sqrt/gi,'√').replace(/,/g,'.');
    const tokens=s.match(/\d+(?:\.\d+)?|[()+*/√-]/g)||[];
    check(tokens.length<=100 && tokens.join('')===s.replace(/\s+/g,''));
    let i=0;
    function atom() {
      const t=tokens[i++];
      if (t==='-') return combine(form(-1n),'*',atom());
      if (t==='+') return atom();
      if (t==='√') return squareRoot(atom());
      if (t==='(') {
        const inner=sum();
        check(tokens[i++]===')');
        return inner;
      }
      return decimal(t);
    }
    function product() {
      let a=atom();
      while (['*','/','√','('].includes(tokens[i])) {
        const op=['*','/'].includes(tokens[i]) ? tokens[i++] : '*';
        a=combine(a,op,atom());
      }
      return a;
    }
    function sum() {
      let a=product();
      while (['+','-'].includes(tokens[i])) a=combine(a,tokens[i++],product());
      return a;
    }
    const result=sum(); check(i===tokens.length);
    return result;
  }
  function result(a) {
    const tuple=a.map(Number);
    const [p,q,r,m]=tuple;
    return {ok:true, key:a.join(':'), tuple, value:(p+q*Math.sqrt(r))/m};
  }
  function parseRadicalExpr(raw) {
    try {
      const s=text(raw);
      const trig=/^(arcsin|arccos|arctg|arctan)\s*(.*)$/i.exec(s);
      if(!trig) return result(algebra(s));
      const fn=trig[1].toLowerCase().replace('arctan','arctg');
      const arg=trig[2];
      // Do not silently move a term outside the parentheses into the argument.
      if(arg.startsWith('(')) {
        let depth=0;
        for(let i=0;i<arg.length;i++) {
          if(arg[i]==='(')depth++;
          if(arg[i]===')')depth--;
          check(depth>0 || i===arg.length-1);
        }
      } else check(!/[+-]/.test(arg.slice(1)));
      const a=result(algebra(arg));
      if (fn!=='arctg') {
        const [p,q,r,m]=a.tuple.map(BigInt);
        check(signOf(p-m,q,r)<=0 && signOf(p+m,q,r)>=0);
      }
      const value=({arcsin:Math.asin,arccos:Math.acos,arctg:Math.atan})[fn](a.value);
      check(Number.isFinite(value));
      return {ok:true,key:fn+'('+a.key+')',value};
    } catch { return fail('Проверьте скобки, знак корня и знаменатель. Пример записи — (3 − √5)/2.'); }
  }
  function parseBlank1(raw) {
    try {
      const s=text(raw);
      if (s.includes('/')) return {...fail('В бланк №1 нельзя записать обыкновенную дробь. Переведите её в десятичную.'),formatOnly:true};
      check(/^-?\d+(?:[.,]\d+)?$/.test(s));
      return result(decimal(s));
    } catch {return {...fail('Введите целое число или конечную десятичную дробь.'),formatOnly:true};}
  }
  function parseAngleSet(raw) {
    try {
      const s=text(raw).replace(/pi|п[иi]/gi,'π').replace(/^\{([^{}]+)\}$/,'$1')
        .replace(/\s*([*/])\s*/g,'$1').replace(/([+-])\s+/g,'$1')
        .replace(/\s*;\s*|,\s+|(?<=π),(?=\S)|(?<=\d),(?=[π+-])/g,';');
      // A decimal comma belongs to the coefficient before π, not to a preceding denominator.
      const chunks=s.replace(/(π\/\d+),(?=\d)/g,'$1;')
        .replace(/(^|[;\s])([+-]?\d+(?:[.,]\d+)?(?:\/\d+)?)\s+π/g,
          (all,sep,k)=>/^[+-]?0+(?:[.,]0+)?$/.test(k)?all:sep+k+'π')
        .split(/;|\s+/);
      const values=chunks.map(x=>{
        if (/^[+-]?0(?:[.,]0+)?$/.test(x)) return form(0n);
        const m=/^([+-]?)((?:\d+(?:[.,]\d+)?(?:\/\d+)?)\*?)?π(?:\/(\d+))?$/.exec(x);
        check(m);
        const base=algebra(m[1]+(m[2]||'1').replace(/\*$/,''));
        return m[3] ? combine(base,'/',decimal(m[3])) : base;
      });
      values.sort(([p,,,m],[a,,,d])=>Number(p*d-a*m));
      const coefficients=values.map(([p,,,m])=>String(p)+(m===1n?'':'/'+m));
      if (new Set(coefficients).size!==values.length) return fail('В списке есть повтор. Запишите каждый угол один раз.');
      return {ok:true,key:coefficients.join(';'),coefficients};
    } catch { return fail('Введите сами углы через точку с запятой. Например, −π/2; 0; 1,5pi.'); }
  }
  function boundary(s) {
    s=s.trim();
    if (/^[+-]?(?:inf(?:inity)?|∞)$/i.test(s)) return {key:s.startsWith('-')?'-inf':'+inf', value:s.startsWith('-')?-Infinity:Infinity};
    const v=parseRadicalExpr(s); check(v.ok); return v;
  }
  const sign = x => x>0n ? 1 : x<0n ? -1 : 0;
  function signOf(p,q,r) {
    if (!q || !r) return sign(p);
    if (!p || sign(p) === sign(q)) return sign(q);
    return sign(p)*sign(p*p-q*q*r);
  }
  function compare(a,b) {
    if (a.key === b.key) return 0;
    if (!a.tuple || !b.tuple) {
      if (a.value === b.value) check(false);
      return a.value < b.value ? -1 : 1;
    }
    // Sign of P + Q√r - V√s. Square only when both terms have the same sign.
    const [p,q,r,m] = a.tuple.map(BigInt), [u,v,s,n] = b.tuple.map(BigInt);
    const P=p*n-u*m, Q=q*n, V=v*m;
    const left=signOf(P,Q,r), right=sign(V);
    if (left !== right) return left < right ? -1 : 1;
    return left*signOf(P*P+Q*Q*r-V*V*s,2n*P*Q,r);
  }
  function parseIntervalSet(raw) {
    try {
      const s=text(raw);
      if (s==='∅'||s==='{}') return {ok:true,key:'∅',intervals:[]};
      const parts=s.split(/\s*(?:[∪Uu]|объединение)\s*/);
      const segments=parts.flatMap(t=>{
        const first=t[0], last=t.at(-1), body=t.slice(1,-1).split(';');
        if(first==='{'&&last==='}') return body.map(v=>{
          const l=boundary(v); check(Number.isFinite(l.value));
          return {l,r:l,lc:true,rc:true};
        });
        check(['[','('].includes(first) && [']',')'].includes(last) && body.length===2);
        const [l,r]=body.map(boundary),lc=first==='[',rc=last===']';
        check(compare(l,r)<0 && (!lc||Number.isFinite(l.value)) && (!rc||Number.isFinite(r.value)));
        return [{l,r,lc,rc}];
      }).sort((a,b)=>compare(a.l,b.l)||Number(b.lc)-Number(a.lc));
      const intervals=[];
      for (const x of segments) {
        const prev=intervals.at(-1);
        const order=prev?compare(prev.r,x.l):-1;
        if(order<0 || (order===0&&!prev.rc&&!x.lc)) {intervals.push(x);continue;}
        const end=compare(prev.r,x.r);
        if(end<0){prev.r=x.r;prev.rc=x.rc;}
        if(end===0) prev.rc=prev.rc||x.rc;
      }
      const key=intervals.map(x=>(x.lc?'[':'(')+x.l.key+';'+x.r.key+(x.rc?']':')')).join('U');
      return {ok:true,key,intervals};
    } catch {return fail('Проверьте порядок границ и скобки. Разделяйте границы точкой с запятой, промежутки — знаком ∪.');}
  }
  const modes={blank1:parseBlank1,radical:parseRadicalExpr,angles:parseAngleSet,intervals:parseIntervalSet};
  function equal(mode,raw,expected) {
    if(!Object.hasOwn(modes,mode)) return false;
    const a=modes[mode](raw),b=modes[mode](expected);
    return a.ok&&b.ok&&a.key===b.key;
  }
  const api=Object.freeze({parseBlank1,parseAngleSet,parseRadicalExpr,parseIntervalSet,equal});
  if (typeof module==='object' && module.exports) module.exports=api;
  if (typeof window!=='undefined') root.ProfileMath=api;
})(typeof window==='undefined'?globalThis:window);
