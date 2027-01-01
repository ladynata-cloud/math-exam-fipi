// Automatic grading, input formats and anti-guessing checks, including an
// independent scan of both intervals in all three trigonometric templates.
import assert from 'node:assert/strict';
import bank from '../ege-profil/exam/2027/bank.js';
import math from '../ege-profil/shared/math-parser.js';
import map from '../ege-profil/exam-map.js';

function checkAngles(t,raw) {
  const shift = math.parseAngleSet(t.text.match(/x − (.+?)\./)[1]);
  const numeric = s=>s.split('/').map(Number).reduce((a,b)=>a/b);
  const offset = numeric(shift.key);
  const ranges = {warmup:[0,18,true],exam:[12,36,true],hard:[-36,-12,false]};
  const close = x=>Math.abs(x)<1e-8;
  for (const [field,[l,r,closed]] of Object.entries({base:[0,24,false],selected:ranges[t.difficulty]})) {
    const expected=[], forbidden=[];
    for(let n=l;n < r+Number(closed);n++) {
      const x=Math.PI*(n/12-offset),s=Math.sin(x),c=Math.cos(x);
      if (t.difficulty==='warmup') {
        if (close(s*(2*c-1))) expected.push(n);
      } else if (close(s)) {
        // Include exactly the root of cos(t) = -1 lost after cancelling.
        if (close(c+1)) forbidden.push(n+'π/12');
      } else if (t.difficulty==='exam'
        ? close(Math.sin(2*x)*c/s+c-1) : close((2**(2*c)-2)*(2**(2*c)-.25)/s)) expected.push(n);
    }
    assert.deepEqual(math.parseAngleSet(raw[field]).coefficients.map(x=>Math.round(numeric(x)*12)),expected);
    if (t.difficulty!=='warmup') {
      assert(forbidden.length);
      const wrong=bank.check(t,{...raw,[field]:[raw[field],...forbidden].join(';')});
      assert.equal(wrong.isCorrect,false);
      assert.equal(wrong.errorTag,'odz_lost');
    }
  }
}

let total=0;
for (const {number:no,points} of map.entries) {
  const families = new Set();
  for (const level of bank.levels) {
    const answers=new Set(), templates=new Set();
    for (let seed=0;seed<500;seed++) {
      const t=bank.generate(no,level,seed);
      assert.equal(t.max,points);
      assert(t.hint && t.explain && t.text);
      assert(!/NaN|Infinity|undefined/.test(JSON.stringify(t)));
      const raw=t.fields ? Object.fromEntries(t.fields.map(f=>[f.id,f.answer])) : t.answer;
      const result=bank.check(t,raw);
      assert.equal(result.score,points,'№'+no+' '+level+' '+seed);
      assert(result.isCorrect);
      if (no<=12) {
        assert.match(t.answer,/^-?\d+(?:[.,]\d{1,6})?$/);
        assert.equal(bank.check(t,'1/4').formatOnly,true);
        assert(!bank.check(t,'9999999999').isCorrect);
      } else {
        assert.equal(bank.check(t,{}).score,0);
        for (const f of t.fields) assert(!bank.check(t,{...raw,[f.id]:''}).isCorrect);
      }
      if (no===13) checkAngles(t,raw);
      if (no===15) assert.equal(bank.check(t,{set:t.near}).score,1);
      if (no===19) {
        assert.equal(bank.check(t,{...raw,a:'1;1;1'}).score,3);
        assert.equal(bank.check(t,{...raw,c:'1;1;1'}).score,2);
      }
      answers.add(raw.final || raw.max || raw.selected || raw.set || t.answer);
      templates.add(t.kind);
      total++;
    }
    assert(answers.size>=(no===14?10:8),'Недостаточно ответов для №'+no+' '+level);
    families.add([...templates].sort().join(' '));
  }
  assert.equal(families.size,3,'Уровни не различаются для №'+no);
}
assert.equal(total,28500);
console.log('Банк ЕГЭ. Проверены '+total+' заданий, ключи, баллы, уровни и отбор корней.');
