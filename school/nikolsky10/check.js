/* Safe answer checking: exact rational numbers, unordered root sets, explicit symbolic forms. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('../peterson6/math.js'):root.PetersonMath);if(typeof module==='object'&&module.exports)module.exports=api;else root.NikolskyCheck=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M){
'use strict';
function normalize(value){return String(value??'').trim().toLowerCase()
 .replace(/[−–—]/g,'-').replace(/[×·⋅]/g,'*').replace(/\s+/g,'')
 .replace(/²/g,'^2').replace(/³/g,'^3').replace(/⁴/g,'^4')
 .replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/≠/g,'!=')
 .replace(/pi/g,'π').replace(/([0-9a-zа-яπ)])\*(?=[a-zа-яπ(])/g,'$1').replace(/∈/g,'in')
 .replace(/([0-9]),(?=[0-9])/g,'$1.').replace(/[х]/g,'x');}

// Keep token boundaries until the numeric or symbolic grammar is known.
// In particular [1 3;+∞) must not silently become [13;+∞).
function notation(value){
 const s=String(value??'').trim().toLowerCase();
 if(/\d\s+\d/.test(s)||/p\s+i/.test(s))return '';
 return s.replace(/[−–—]/g,'-').replace(/[×·⋅]/g,'*').replace(/pi/g,'π')
  .replace(/\s+/g,'').replace(/(\d),(?=\d)/g,'$1.');
}

// Exact multiples of π, represented as a signed numerator over a positive
// denominator. A bare 1/2π is ambiguous; use π/2, (1/2)π or 1/2*π.
function piRatio(value){
 const s=notation(value);
 if(/^[+-]?0(?:\.0+)?$/.test(s))return [0n,1n];
 const ordinary=/^([+-])?(?:(\d+(?:\.\d+)?|\.\d+)\*?)?π(?:\/([+-]?\d+))?$/.exec(s);
 if(ordinary){
  const a=M.parse(ordinary[2]||'1'),d=BigInt(ordinary[3]||'1');
  if(!a||!d)return null;
  const n=BigInt(a.n)*(ordinary[1]==='-'?-1n:1n);
  return [d<0n?-n:n,BigInt(a.d)*(d<0n?-d:d)];
 }
 const explicit=/^([+-])?(?:\((\d+\/\d+)\)\*?π|(\d+\/\d+)\*π|π\*(\d+(?:\/\d+)?))$/.exec(s);
 if(!explicit)return null;
 const a=M.parse(explicit[2]||explicit[3]||explicit[4]);
 return a?[BigInt(a.n)*(explicit[1]==='-'?-1n:1n),BigInt(a.d)]:null;
}
function piCoefficient(value){
 const x=piRatio(value);
 return x?x[0]===0n?'0':x.join('/'):null;
}
const sameRatio=(x,y)=>!!x&&!!y&&x[0]*y[1]===y[0]*x[1];
function scalarEqual(a,b){
 const numeric=s=>String(s).trim().replace(/[−–—]/g,'-').replace(/^([+-])\s+/,'$1');
 return M.equal(numeric(a),numeric(b))||sameRatio(piRatio(a),piRatio(b));
}

// One integer parameter. A complete family is invariant under a shift by
// whole periods or n → -n. An isolated angle / finite root set is not.
function family(value){
 const s=notation(value);
 if(!/^[+-]?[^+-]+(?:[+-][^+-]+)?$/.test(s))return null;
 let variable,period,offset=[0n,1n];
 for(const term of s.match(/[+-]?[^+-]+/g)){
  const symbol=/[nk]/.exec(term);
  if(symbol){
   if(variable)return null;
   variable=symbol[0];
   period=piRatio(term.replace(/π\*?[nk]|[nk]\*?π/,'π'));
   if(!period||!period[0])return null;
  }else{
   offset=piRatio(term);
   if(!offset)return null;
  }
 }
 return period?{variable,period,offset}:null;
}
function sameFamily(a,b){
 if(!a||!b)return false;
 const [p,d]=b.period,[q,e]=a.period;
 if(q*d!==p*e&&q*d!==-p*e)return false;
 const [x,m]=a.offset,[y,n]=b.offset;
 return ((x*n-y*m)*d)%(p*m*n)===0n;
}
function sameRange(a,b){
 // Both ends must use the SAME translation and parameter, not two
 // individually equivalent families. Otherwise the width can change.
 const [lo,hi]=a, [left,right]=b;
 if(!lo||!hi||!left||!right||lo.variable!==hi.variable||
    !sameRatio(lo.period,hi.period)||!sameFamily(lo,left))return false;
 const width=(l,h)=>[h[0]*l[1]-l[0]*h[1],h[1]*l[1]];
 return sameRatio(width(lo.offset,hi.offset),width(left.offset,right.offset));
}
function endpointEqual(a,b){
 const infinity=s=>String(s).trim().toLowerCase().replace(/[−–—]/g,'-')
   .replace(/^([+-]?)\s*inf$/,'$1∞').replace(/^\+?\s*∞$/,'∞').replace(/^-\s*∞$/,'-∞');
 const y=infinity(b);
 if(y==='∞'||y==='-∞')return infinity(a)===y;
 return scalarEqual(a,b);
}
function rangeEqual(a,b){
 const shape=/^([[(])([^;]+);([^;]+)([)\]])$/;
 const x=shape.exec(a.trim()),y=shape.exec(b.trim());
 if(!x||!y||x[1]!==y[1]||x[4]!==y[4])return false;
 if(family(y[2]))return sameRange([family(x[2]),family(x[3])],[family(y[2]),family(y[3])]);
 return endpointEqual(x[2],y[2])&&endpointEqual(x[3],y[3]);
}
function unordered(a,b,match){
 if(!a.length||a.length!==b.length)return false;
 const used=new Set();
 return a.every(x=>{
  const i=b.findIndex((y,j)=>!used.has(j)&&match(x,y));
  if(i<0)return false;
  used.add(i);return true;
 });
}
function textEqual(a,b){
 // Match union components in any order, never swap the endpoints
 // of an interval or the two entries of a coordinate pair.
 if(/^[[(].*;.*[)\]]$/.test(b)){
  return unordered(a.split(/[uU∪]/),b.split(/[uU∪]/),rangeEqual);
 }
 if(notation(b).includes('π')){
  const target=family(b);
  return target?sameFamily(family(a),target):scalarEqual(a,b);
 }
 if(M.equal(a,b))return true;
 return !!notation(a)&&normalize(a)===normalize(b);
}
function setEqual(user,expected){
 const empty=s=>/^(нет|неткорней|корнейнет|пусто|∅|\{\})$/.test(normalize(s));
 if(empty(user)||empty(expected))return empty(user)&&empty(expected);
 function split(value){
  const s=String(value).trim().replace(/^\{([^{}]*)\}$/,'$1');
  if(/[{}]/.test(s))return [];
  const parts=s.split(';').map(x=>x.trim());
  return parts.every(Boolean)?parts:[];
 }
 return unordered(split(user),split(expected),scalarEqual);
}
function check(user,target){
 if(typeof user!=='string'||user.length>1000||!user.trim()||!target)return false;
 const answers=[target.answer,...(target.accepts||[])].map(String);
 if(target.kind==='choice')return user===String(target.answer);
 if(target.kind==='set')return answers.some(a=>setEqual(user,a));
 if(target.kind==='text')return answers.some(a=>textEqual(user,a));
 return answers.some(a=>M.check(user,a,target.answerFormat));
}
return {check,normalize,setEqual,piCoefficient};
});
