// Run from any directory with node tools/ege15-lab.test.cjs. No browser or network.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../ege-profil/trainers/inequalities.html'), 'utf8');
const env = vm.createContext({window:{}, document:{readyState:'loading', addEventListener(){}}});
for (const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script, env);
const groups = vm.runInContext('LOG_EX', env);
const system = groups[1].items[2], [nested, comparison] = groups[3].items;
assert.equal(system.answer, '\\([-2;-1{,}2)\\cup(-1{,}2;-1]\\cup\\{3\\}\\)');
assert.equal(nested.answer, '\\(\\left(-\\tfrac{11}{13};\\,-\\tfrac{23}{43}\\right)\\)');
assert.equal(comparison.answer, '\\((1{,}5;3)\\)');
assert.match(system.steps.join(' '), /x\\ne-1\{,\}2/);
assert.match(comparison.steps.join(' '), /x=1.+не выполняется/);
assert.ok(!html.includes('сужает ОДЗ'));
assert.equal(html.split('x\\\\ne5{,}5').length-1, 2);

// Use the actual generators, supply a deterministic draw and retain option order.
const generators = {};
env.makeMcqTrainer = (box, icon, title, sub, id, gen) => { generators[id] = gen; };
env.shuffle = items => items;
for (const name of ['mountRationalizeTrainer','mountLogVarBaseTrainer','mountLogSystemTrainer','mountMethodTrainer']) env[name]({});
vm.runInContext('Math.random=()=>draw.shift()', env);
function check(id, draw, expected) {
  env.draw = draw;
  const {options,atoms} = generators[id]();
  assert.deepEqual(Array.from(options, o=>o.ok), expected, id);
  assert.equal(new Set(options.map(o=>o.html)).size,4);
  for(const s of [...options.map(o=>o.msg),...atoms.steps]) {
    assert.ok(s && !s.includes('undefined'));
    assert.equal(s.split('\\(').length, s.split('\\)').length);
  }
}
// Variable-base logarithms must not be graded as a method instead of a type.
for(let i=12;i<16;i++){
  env.draw=[(i+.5)/16];
  const {options}=generators['mth-score']();
  assert.equal(options.find(o=>o.ok).html, i<14?'Логарифмическое с постоянным основанием':'Логарифмическое с переменным основанием');
}
const alternatives = [[0],[0],[0],[0,2],[0,2],[0],[0],[0,2],[0,1,2]];
alternatives.forEach((ok,i)=>check('rz-score',[(i+.5)/9],[0,1,2,3].map(j=>ok.includes(j))));

// Compare every option on the original domain, including the argument 1.
// x = max(a,b) + 1/2, 1, 2 covers both intervals and the only possible boundary.
const offsets = [-3,-2,-1,1,2,3];
const tests = [v=>v>0,v=>v<0,v=>v>=0,v=>v<=0];
for (const [i,a] of offsets.entries()) for (const [j,b] of offsets.entries()) {
  if (a===b) continue;
  for(const [k,test] of tests.entries()){
    const candidates = [(u,g)=>(u-1)/(g-1), (u,g)=>(g-1)/(u-1), (u,g)=>u/g, (u,g)=>(u-1)/(1-g)];
    const expected = candidates.map(calc=>[.5,1,2].every(delta=>{
      const x=Math.max(a,b)+delta, u=x-b, g=x-a;
      if(g===1) return true;
      const value=calc(u,g);
      return (Number.isFinite(value)&&test(value)) === test(Math.log(u)/Math.log(g));
    }));
    check('lvb-score',[(i+.5)/6,(j+.5)/6,(k+.5)/4],expected);
  }
}
for(const small of [true,false]) for(let i=0;i<(small?3:4);i++) for(let j=0;j<6;j++)
  for(let n=0;n<3;n++) for(let k=0;k<4;k++){
    // The lower bound, but not the upper bound, already implies positivity.
    check('lsys-score',[small ? .25 : .75,(i+.5)/(small?3:4),(j+.5)/6,(n+.5)/3,(k+.5)/4],
          [true,false,small?k%2===1:k%2===0,false]);
  }
console.log('OK: 3 worked answers, 4 log types, 9 sign replacements, 120 variable bases, 504 log systems.');
