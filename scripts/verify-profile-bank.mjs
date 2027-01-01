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
  const interval=t.text.match(/Отберите корни на \[(.+?); (.+?)(\]|\))\./);
  const bound=i=>Math.round(12*numeric(math.parseAngleSet(interval[i]).key));
  const bounds=[bound(1),bound(2),interval[3]===']'];
  assert.equal(bounds[2],t.difficulty!=='hard');
  assert(t.difficulty==='hard' ? bounds[1]<0 : bounds[0]>=24);
  if (t.difficulty==='warmup') assert.equal(bounds[1]-bounds[0],18);
  assert.notEqual(raw.base,raw.selected);
  const equation=t.text.match(/уравнение (.+?)\. Отберите/)[1];
  const sine=equation.includes(' / cos t')||equation.startsWith('cos t ·');
  const positive=equation.includes(' − 1) = 0')||equation.includes(' + ')&&equation.endsWith('= 1')||equation.includes(' − 1/4)');
  const sign=positive ? 1 : -1;
  const close = x=>Math.abs(x)<1e-8;
  for (const [field,[l,r,closed]] of Object.entries({base:[0,24,false],selected:bounds})) {
    const expected=[], forbidden=[];
    for(let n=l;n < r+Number(closed);n++) {
      const x=Math.PI*(n/12-offset);
      const fn=sine?Math.sin(x):Math.cos(x),den=sine?Math.cos(x):Math.sin(x);
      if (t.difficulty==='warmup') {
        if (close(den*(2*fn-sign))) expected.push(n);
      } else if (close(den)) {
        if (close(fn+sign)) forbidden.push(n+'π/12');
      } else if (t.difficulty==='exam'
        ? close(Math.sin(2*x)*fn/den+sign*fn-1)
        : close((2**(2*fn)-2**sign)*(2**(2*fn)-2**(-2*sign))/den)) expected.push(n);
    }
    assert(expected.length>0);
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
    const answers=new Set(), templates=new Set(), models=new Set(), equations=new Set();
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
        for (const [value,tag] of Object.entries(t.trap)) {
          const wrong=bank.check(t,value);
          assert(!wrong.isCorrect && wrong.errorTag===tag && wrong.message!==t.hint,t.kind+' '+value);
        }
        assert(!/NaN|Infinity|undefined/.test(t.visual));
      } else {
        assert.equal(bank.check(t,{}).score,0);
        for (const f of t.fields) assert(!bank.check(t,{...raw,[f.id]:''}).isCorrect);
      }
      if (no===13) {
        checkAngles(t,raw);
        equations.add(t.text.match(/уравнение (.+?)\. Отберите/)[1]);
      }
      if (raw.model) models.add(math.parseRadicalExpr(raw.model).key);
      if (no===14 || no===17) {
        assert.equal(new Set(Object.values(t.fields[0].options)).size,6);
        const reversed=bank.check(t,{...raw,step0:raw.step1,step1:raw.step0});
        assert.equal(reversed.score,['trapezoid','secant'].includes(t.kind)?3:2);
        assert.equal(bank.check(t,{...raw,step1:raw.step0}).score,2);
      }
      if (no===15) assert.equal(bank.check(t,{set:t.near}).score,1);
      if (no===19) {
        assert.equal(bank.check(t,{...raw,a:'1;1;1'}).score,3);
        assert.equal(bank.check(t,{...raw,c:'1;1;1'}).score,2);
        assert.equal(bank.check(t,{...raw,a:raw.c,c:raw.a}).score,1);
        assert.equal(bank.check(t,{...raw,a:raw.a.split('; ').reverse().join('; ')}).score,4);
        assert.equal(Object.keys(t.fields.find(f=>f.id==='mod').options).length,5);
      }
      answers.add(raw.final || raw.max || raw.selected || raw.set || t.answer);
      templates.add(t.kind);
      total++;
    }
    assert(answers.size>=(no===14?10:8),'Недостаточно ответов для №'+no+' '+level);
    if (level==='exam' && [1,3,4,5,8,10,11,12].includes(no) ||
        level==='warmup' && [1,6,11,12,15].includes(no) ||
        level==='hard' && [1,8].includes(no)) {
      const minimum=level==='exam' && [1,11].includes(no)?3:2;
      assert(templates.size>=minimum,'Повторяется один сюжет №'+no+' '+level);
    }
    if (no===13) assert.equal(equations.size,4);
    if ([14,16,17].includes(no)) assert(models.size>=10,'Недостаточно разных моделей №'+no);
    families.add([...templates].sort().join(' '));
  }
  assert.equal(families.size,3,'Уровни не различаются для №'+no);
}
assert.equal(total,28500);
console.log('Банк ЕГЭ. Проверены '+total+' заданий, ключи, баллы, уровни и отбор корней.');
