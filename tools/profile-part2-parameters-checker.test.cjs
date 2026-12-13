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
const { sameAnswer, formatFeedback } = ctx;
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
assert.equal(ctx.pwned,undefined);
console.log({open,finals,yesCount,noCount});
