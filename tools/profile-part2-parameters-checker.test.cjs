'use strict';
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
// Run with a trainer path or from tools/ in the repository.
const candidate = path.join(__dirname,'../ege-profil/trainers/parameters-18');
const baseDir = process.argv[2] || (fs.existsSync(path.join(candidate,'checker.js')) ? candidate : __dirname);
const source = file => fs.readFileSync(path.join(baseDir,file),'utf8');
const ctx = {};
vm.runInNewContext(source('checker.js'),ctx);
const { sameAnswer, formatFeedback, parameterFormatError, parameterExact } = ctx;
let yesCount = 0, noCount = 0, open = 0, finals = 0;
function accept(given,expected) {
  assert.equal(sameAnswer(given,expected),true,JSON.stringify({given,expected,error:formatFeedback(given,expected)}));
  assert.equal(formatFeedback(given,expected),'');
  yesCount++;
}
function reject(given,expected) {
  assert.equal(sameAnswer(given,expected),false,JSON.stringify({given,expected}));
  assert.ok(formatFeedback(given,expected).length > 0);
  noCount++;
}
const groups = [vm.runInNewContext(source("bank.js")+"\nparameterTasks;",{})];
for (const items of groups) {
  for (const q of items) {
    const raw = q.answer;
    const plain = raw.replace(/^(?:a|x|\|a\|)\s*[=∈]\s*/,'').replace(/\.$/,'');
    accept(plain,raw);
    accept(raw,raw);
    reject('',raw);
    finals++;
    for (const s of q.steps.filter(s => s.length === 6)) {
      const [,key,,,wrong] = s;
      accept(key,key);
      accept(key.replace(/−/g,'-').replace(/∪/g,' U ').replace(/∞/g,'inf'),key);
      reject(wrong,key);
      reject('',key);
      reject(key+'abc',key);
      open++;
    }
  }
}
for (const [key,values] of [
  ['-3/2',['-1,5','−1.50','-6 / 4','3/-2','-15/10','-1.5/1','-12/8','a = −3/2']],
  ['1/2',['.5','0,5','1/2','0,25/0,5','1/2 = x','[0,5;0,5]']],
  ['{-1;1}',['1; -1','{1;-1}','±1','{-1} ∪ {1}','a=1 или a=-1','{-1;1;1}']],
  ['(0;2]',['0 < a <= 2','2 ≥ a > 0','(0;1) ∪ [1;2]','(0;2) ∪ {2}','а ∈ (0; 2]']],
  ['(-∞;2)',['a<2','2>x','(-inf; 2)','(-∞;4/2)']],
  ['(-∞;0) ∪ (0;+∞)',['x!=0','a≠0','a>0 или a<0','(0;∞) U (-∞;0)']],
  ['(-∞;0] ∪ {1/8}',['a ≤ 0 или a = 0,125','{1/8} U (-∞; 0]']],
  ['|a| ∈ (5/2;3) ∪ (3;7/2] ∪ {4}',['2,5 < |a| < 3 или 3 < |a| <= 3,5 или |a| = 4','{4}∪(3;3.5]∪(2,5;3)']],
  ['[1;5]',['[3;5] ∪ [1;3)','[1;5] ∪ [2;4]','(1;3)∪(3;5)∪{1;3;5}']],
  ['(-∞;∞)',['ℝ','R','(-∞;0)∪[0;+∞)']]
]) for (const given of values) accept(given,key);
for (const given of [null,undefined,{},[],true,'0/0','1/0','0/-0','//2','1/2/3','1 2','- -2','1+1','(2)','{2','2}','2;','a==2','a∈','Infinity','NaN','Infinity-Infinity','2e0','2x','2 U','U2','2.0.0','2,','2..','2..0','2'.repeat(10000),'(globalThis.pwned=true,2)','2<script>','2;alert(1)','2.00000000000000000001','2.000000000000000000001/1']) reject(given,'2');
for (const [given,key] of [
  ['0,66666666667','2/3'], ['(-∞;0] ∪ [0;∞)','(-∞;0) ∪ (0;∞)'],
  ['[0;2]','(0;2]'],['{0;2}','(0;2)'],['a<2 или x>3','(-∞;2)∪(3;∞)'],
  ['0 < a > 2','(0;2)'],['[−∞;1)','(-∞;1)'],['(0;+∞]','(0;+∞)'],
  ['(0;1]∪{4}','(0;1]'],['(0;1]','(0;1]∪{4}'],['{0;1}','{0;1;2}'],
  ['|a|<2','a<2'],['(3;1)','(1;3)'],['(-∞;−∞)','∅'],['[1;1)','1'],
  ['a=1 или a=2 или','{1;2}'],['1,2','{1;2}'],['(-∞;0)∪(0;∞)','R']
]) reject(given,key);
// Each of these equivalent answers used to be rejected even though
// the alternative solution of №52 uses precisely that notation.
for(const [num,valid,invalid] of [
  [3,'|a| < 2','|a| ≤ 2'],
  [12,'3 < |a| < 13/4','3 < |a| ≤ 13/4'],
  [22,'|a| = 4','|a| = −4'],
  [26,'|a| ≥ 1','|a| > 1'],
  [28,'|a| = 1','a = 1'],
  [29,'|a| > 0','|a| ≥ 0'],
  [36,'|a| < 1','0 < |a| < 1'],
  [40,'0 < |a| < 1','0 ≤ |a| < 1'],
  [52,'|а| < 13/4','|a| ≤ 13/4']
]){
  const expected=groups[0][num-1].answer;
  accept(valid,expected);
  reject(invalid,expected);
  assert.equal(parameterFormatError(invalid,expected),'','A mathematical error is not a syntax error');
}
for(const [given,expected] of [
  ['|a| < 0','∅'],['|a| ≤ 0','0'],['|a| = -2','∅'],['|a| ≥ 0','R'],
  ['|a| ≠ 1','(-∞;-1) ∪ (-1;1) ∪ (1;+∞)'],['|a| ≠ 0','a≠0'],
  ['|a| > -1','R'],['-2 < |a| < 3','(-3;3)'],['1/3 ≥ |a|','[-1/3;1/3]'],
  ['|a| ∈ [0;2) ∪ (2;3] ∪ {5}','{−5;5} ∪ [−3;−2) ∪ (−2;2) ∪ (2;3]'],
  ['3,25 > |a| > 3','(-13/4;-3) ∪ (3;13/4)'],
  ['|a| < √2','(-sqrt(2);√2)'],['±√2','{-√2;√2}']
]) accept(given,expected);
const q53='|a| ∈ '+groups[0][52].answer;
const expanded='{-4} ∪ [-7/2;-3) ∪ (-3;-5/2) ∪ (5/2;3) ∪ (3;7/2] ∪ {4}';
accept(expanded,q53);
accept('a∈'+expanded,q53);
accept(groups[0][52].answer,q53);
reject('a∈'+groups[0][52].answer,q53);
reject(expanded.replace('[-7/2','(-7/2'),q53);
const root='[-1;1) ∪ {√2}', logs='(log₂12;log₂15]';
for(const [k,forms] of [
  [root,[root,'{sqrt(2)} U [−1;1)','−1 ≤ а < 1 или а = √(2)','[-1;0]∪(0;1)∪√2']],
  [logs,[logs,'(log2(12);log_2(15)]','log₂ 15 ≥ a > log₂ 12','log2 12 < a <= log2 15',
    '(log₂12;3.584962500721156181453738944) ∪ [3.584962500721156181453738944;log₂15]',
    '(log₂12;3,8] ∪ (3,8;log₂15]']]
]) for(const given of forms){
  accept(given,k);
  assert.equal(parameterExact(given,k),true);
  assert.equal(parameterFormatError(given,k),'');
}
for(const given of ['[-1;1] ∪ {√2}','[-1;1) ∪ {1.4142135623730951}','[-1;1) ∪ {−√2}','[-1;√2]','√2']) reject(given,root);
for(const given of ['[log₂12;log₂15]','(log₂12;log₂15)','(3.584962500721156;3.9068905956085187]','(log₂12;3.584962500721156181453738943]','log₂15 < a <= log₂12']) reject(given,logs);
for(const given of ['|a < 3','a∈(0,5)','(log₂12;log₂15','sqrt((2)','log2(globalThis.pwned=true)','√(2)+1','1/0','1 2']){
  assert.ok(parameterFormatError(given,logs));
  reject(given,logs);
}
assert.equal(ctx.pwned,undefined);
console.log({open,finals,yesCount,noCount});
