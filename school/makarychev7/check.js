/* Safe answer checking: exact rational numbers, unordered root sets, explicit symbolic forms. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('../peterson6/math.js'):root.PetersonMath);if(typeof module==='object'&&module.exports)module.exports=api;else root.MakarychevCheck=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M){
'use strict';
function normalize(value){return String(value??'').trim().toLowerCase()
 .replace(/[−–—]/g,'-').replace(/[×·⋅]/g,'*').replace(/\s+/g,'')
 .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,m=>'^'+Array.from(m,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''))
 .replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/≠/g,'!=')
 .replace(/([0-9a-zа-я)])\*(?=[a-zа-я(])/g,'$1').replace(/∈/g,'in').replace(/\bpi\b/g,'π')
 .replace(/([0-9]),(?=[0-9])/g,'$1.').replace(/[х]/g,'x');}
function numericInput(value){
 // A space after a written sign is harmless. A space between digits can denote a mixed number.
 return String(value).trim().replace(/^[−–—-]\s*/, '-');
}
// Read a list before normalizing spaces. "1 2" does not mean twelve.
function setEntries(value){
 const s=String(value).trim();
 if(/^(нет|неткорней|корнейнет|пусто|∅|\{\})$/.test(normalize(s)))return [];
 const result=[];
 const body=s.startsWith('{')&&s.endsWith('}')?s.slice(1,-1):s;
 for(const item of body.split(';')){
  const pair=/^(?:±|\+\/-)\s*(.+)$/.exec(item.trim());
  const n=M.parse(numericInput(pair?pair[1]:item));
  if(!n)return null;
  result.push(M.answer(n));
  if(pair&&n.n)result.push(M.answer({n:-n.n,d:n.d}));
 }
 return result;
}
function setEqual(user,expected){
 const a=setEntries(user),b=setEntries(expected);
 if(!a||!b||a.length!==b.length)return false;
 a.sort();b.sort();return a.every((v,i)=>v===b[i]);
}
function orderedPair(value){
 let s=String(value).trim();
 if(s.startsWith('(')&&s.endsWith(')'))s=s.slice(1,-1);
 const parts=s.split(';');
 if(parts.length!==2)return null;
 const pair=parts.map(t=>M.parse(numericInput(t)));
 return pair.every(Boolean)?pair:null;
}
function pairTarget(target){
 if(target.kind!=='text'||!target.accepts||!String(target.answer).includes(';'))return null;
 return orderedPair(target.answer);
}
function check(user,target){
 if(typeof user!=='string'||user.length>1000||!user.trim()||!target)return false;
 const answers=[target.answer,...(target.accepts||[])].map(String);
 if(target.kind==='choice')return user===String(target.answer);
 if(target.kind==='set')return answers.some(a=>setEqual(user,a));
 if(target.kind==='text'){
  // Only cards with explicit ordered-pair aliases. Never read an interval as a point.
  const expected=pairTarget(target);
  if(expected){
   const pair=orderedPair(user);
   if(pair)return pair.every((x,i)=>M.equal(x,expected[i]));
   if(/\d\s+\d/.test(user))return false;
  }
  return answers.some(a=>normalize(user)===normalize(a));
 }
 return answers.some(a=>M.check(numericInput(user),a,target.answerFormat));
}
return {check,normalize,numericInput,setEqual,setEntries,orderedPair,pairTarget};
});
