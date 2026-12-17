// A small arithmetic grammar. No expression evaluation by the JS engine.
(function (root) {
 'use strict';
 function read(raw) {
  try {
   if (typeof raw !== 'string' && typeof raw !== 'number') return NaN;
   const source=String(raw).trim().toLowerCase();
   if(!source || source.length>130 || /[0-9.,]\s+[0-9.,]/.test(source))return NaN;
   const s=source.replace(/\s+/g,'').replace(/[,]/g,'.').replace(/[−–—]/gu,'-').replace(/[⋅×·∙]/gu,'*')
    .replace(/[∶:÷⁄]/gu,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/корень|sqrt/g,'√').replace(/pi/g,'π');
   let i=0;
   const fail=()=>{throw Error('expression');};
   const guard=n=>Number.isFinite(n)&&Math.abs(n)<1e14?n:fail();
   const get=ch=>s[i]===ch&&!!++i;
   function atom(){
    if(get('(')){const n=sum();if(!get(')'))fail();return n;}
    if(get('√'))return guard(Math.sqrt(atom()));
    if(get('π'))return Math.PI;
    const m=/^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)/.exec(s.slice(i));
    if(!m)fail();i+=m[0].length;return guard(Number(m[0]));
   }
   function unary(){
    if(get('-'))return -unary();
    if(get('+'))return unary();
    const n=atom();
    if(get('^')){const p=unary(); if(Math.abs(p)>16||(!n&&!p))fail();return guard(n**p);}
    return n;
   }
   function mul(){
    let n=unary();
    while(i<s.length){
     if(get('/'))n=guard(n/unary());
     else if(get('*')||['√','π','('].includes(s[i]))n=guard(n*unary());
     else break;
    }return n;
   }
   function sum(){
    let n=mul();
    while(i<s.length){
     if(get('+'))n=guard(n+mul());else if(get('-'))n=guard(n-mul());else break;
    }return n;
   }
   const n=sum();return i===s.length?guard(n):NaN;
  }catch{return NaN;}
 }
 function eq(a,b){let x=read(a),y=read(b);return Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=1e-8*Math.max(1,Math.abs(y));}
 root.MEMath={read,eq};
})(globalThis);
