'use strict';
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const doc=new JSDOM('').window.document;
const superscripts=/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁱⁿᵃᵇᵈᵉᵏᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻ]+/gu;
const subscripts=/[₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ]+/gu;
const normalizeExponent=s=>s.normalize('NFKC').replace(/(^|[\s(])-\s*(?=[\dа-яa-z])/giu,'$1−');
function unicode(s){
 return s.replace(superscripts,v=>'^('+normalizeExponent(v)+')').replace(subscripts,v=>'_('+normalizeExponent(v)+')')
  .replace(/[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/gu,v=>{const [a,b]=v.normalize('NFKC').split('⁄');return '('+a+')/('+b+')';});
}
function render(el){
 if(el.nodeType===3)return unicode(el.nodeValue);
 if(el.nodeType!==1)return '';
 const tag=el.localName.toLowerCase(), children=[...el.childNodes].map(render).join('');
 const items=()=>[...el.children].map(render);
 switch(tag){
  case 'script':case 'style':case 'svg':case 'annotation':case 'annotation-xml':return '';
  case 'sup':return '^('+normalizeExponent(children.trim())+')';
  case 'sub':return '_('+normalizeExponent(children.trim())+')';
  case 'mfrac':{const [a,b]=items();return '('+a+')/('+b+')';}
  case 'msup':{const [a,b]=items();return '('+a+')^('+b+')';}
  case 'msub':{const [a,b]=items();return '('+a+')_('+b+')';}
  case 'msubsup':{const [a,b,c]=items();return '('+a+')_('+b+')^('+c+')';}
  case 'msqrt':return '√('+children.trim()+')';
  case 'mroot':{const [a,b]=items();return 'root('+b+', '+a+')';}
  case 'mfenced':return (el.getAttribute('open')??'(')+items().join(el.getAttribute('separators')||', ')+(el.getAttribute('close')??')');
  case 'br':return '\n';
  case 'p':case 'div':case 'li':return children+'\n';
  case 'tr':case 'mtr':return items().join(' | ')+'\n';
  case 'semantics':return el.firstElementChild?render(el.firstElementChild):children;
  default: {
   if(el.classList.contains('frac')||el.classList.contains('fraction')){
    const a=el.querySelector('.numerator,.num,.top'),b=el.querySelector('.denominator,.den,.bottom');
    if(a&&b)return '('+render(a).trim()+')/('+render(b).trim()+')';
   }
   return children;
  }
 }
}
function strip(markup){
 if(typeof markup!=='string')return markup;
 if(!/<(?:[a-zA-Z][\w:-]*)(?:\s[^<>]*)?\s*\/?\s*>|&(?:[a-z]+|#\d+|#x[0-9a-f]+);/i.test(markup))return unicode(markup);
 const div=doc.createElement('div');div.innerHTML=markup;
 return [...div.childNodes].map(render).join('').replace(/[^\S\n]+/g,' ').replace(/ *\n+ */g,'\n').trim();
}
assert.equal(strip('<b>4<sup>x</sup>+2<sup>x</sup>=2</b>'),'4^(x)+2^(x)=2');
assert.equal(strip('log<sub>x − 2</sub>(x − 1) ≥ 1'),'log_(x − 2)(x − 1) ≥ 1');
assert.equal(strip('t₁ · 4ˣ − x⁻² + ½'),'t_(1) · 4^(x) − x^(−2) + (1)/(2)');
assert.equal(strip('<math><msup><mi>x</mi><mn>2</mn></msup><mo>−</mo><mfrac><mi>a</mi><msqrt><mi>b</mi></msqrt></mfrac><mo>≤</mo><msub><mi>q</mi><mn>1</mn></msub></math>'),'(x)^(2)−(a)/(√(b))≤(q)_(1)');
assert.equal(strip('<table><tr><td>до</td><td>после</td></tr><tr><td>10</td><td>8</td></tr></table>'),'до | после\n10 | 8');
module.exports={strip,unicode};
