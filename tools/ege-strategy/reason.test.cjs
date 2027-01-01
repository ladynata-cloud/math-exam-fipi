'use strict';
// node --test tools/ege-strategy/reason.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const scope = {};
for (const file of ['reason-core.js','reason-ru.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../ege-profil/trainers',file),'utf8'),scope);
}
const { scenes, numbers, grade, keys, result, attempt } = scope.profileReasonCore();
const { problems } = scope.profileReasonRu();
const ok = (n, scene, answer) => assert.equal(grade(n,scene,String(answer)),'ok', [n,scene,answer].join(' '));

test('Seven pairs and twenty-one unique tasks with specific traps, two hints and proof checks', () => {
  const all = new Set();
  assert.equal(numbers.join(),'13,14,15,16,17,18,19');
  for (const n of numbers) {
    const problem = problems[n];
    assert.ok(problem.a && problem.b && problem.gap && problem.answer);
    assert.equal(problem.options.length,3);
    assert.ok(problem.options.every(([choice,feedback]) => choice && feedback));
    all.add(problem.q);
    for (const id of scenes.slice(1)) {
      const task = problem[id], [answer,trap] = keys[n][scenes.indexOf(id)+2];
      all.add(task.q);
      assert.equal(task.hints.length,2);
      assert.ok(task.trap && task.proof.length >= 2 && task.audit.length >= 2);
      ok(n,id,answer);
      assert.equal(grade(n,id,trap),'trap');
      assert.equal(grade(n,id,'  '),'empty');
      for (const value of ['1/0','2 2','1e2','2+2','Infinity','NaN','<img>','1'.repeat(200)]) {
        assert.equal(grade(n,id,value),'format');
      }
    }
  }
  assert.equal(all.size,28);
});

test('13 · zeros over endpoints and all sixth-turn candidates', () => {
  // Factorization leaves only sin x = 0 and cos x = ±1/2 in these ranges,
  // or cos x = -1 and cos x = 1/2 in the last exercise.
  for (const [id,first,last,fn] of [
    ['own',0,12,x=>Math.sin(x)*(2*Math.cos(x)-1)],
    ['change',-5,6,x=>Math.sin(2*x)+Math.sin(x)],
    ['later',6,18,x=>2*Math.sin(x)**2-1-Math.cos(x)]
  ]) {
    const roots=[];
    for(let k=first;k<=last;k++) if(Math.abs(fn(k*Math.PI/6))<1e-10) roots.push(k+'/6');
    ok(13,id,roots.reverse().join(' ; '));
    assert.equal(grade(13,id,roots.join(';')+';'+roots[0]),'duplicate');
    assert.equal(grade(13,id,roots[0]),'missingRoot');
  }
  assert.equal(grade(13,'own','0;1/3;1;5/3;3'),'outside');
  assert.equal(grade(13,'own','0;1/3;1;5/3;2;'),'format');
});

test('14 and 17 · projections, Pythagoras, altitude and intersections', () => {
  ok(14,'own',10/2*12/5);
  ok(14,'change',6**2/(4**2+4**2));
  ok(14,'later',3**2+'/'+(6**2-3**2));
  ok(17,'own',(8+18)*Math.sqrt(8*18)/((4+9)*Math.sqrt(4*9)));
  assert.equal(4**2+6**2+9**2+6**2,13**2);
  ok(17,'change',(4+9)*6/2);
  ok(17,'later',3+4*9/3);
  ok(14,'change','1,125');
  assert.equal(grade(14,'later','0,333333333333333333333333333333333333'),'wrong');
  assert.equal(grade(17,'own','4.0000000000000001'),'wrong');
});

test('15 · decreasing bases, domain holes, exact rational endpoints', () => {
  ok(15,'own','( 2 ; 2,50 ]');
  ok(15,'own','{5/2} ∪ (2; 2.5)');
  ok(15,'change','(−1 ; 0)');
  ok(15,'later','(-2;2)');
  assert.equal(grade(15,'own','(2;5/2)'),'brackets');
  assert.equal(grade(15,'later','[-2;2)'),'brackets');
  for(let k=-16;k<=24;k++){
    const x=k/4;
    const log=(b,a)=>b>0 && b!==1 && a>0 ? Math.log(a)/Math.log(b) : NaN;
    assert.equal(log(x-1,4-x)>=1,x>2 && x<=2.5);
    assert.equal(log(x+1,2*x+3)<=1,x>-1 && x<0);
    assert.equal(x!==2 && log(.5,(x*x-4)/(x-2))>=-2,x>-2 && x<2);
  }
});

test('16 · reverse payments and terminal balance in thousandths of a thousand rubles', () => {
  assert.equal((1254000*109/100-712860)*109/100-712860,0);
  const principal=(144000*5/6+144000)*5/6;
  ok(16,'own',principal/1000);
  const payment=180000*11/10*5/9;
  assert.equal((180000*11/10-payment)*5/4-payment,0);
  ok(16,'change',(2*payment-180000)/1000);
  ok(16,'later',[360,240,120].reduce((total,d)=>total+d/10+120,0));
});

test('18 · holes, coincident roots, endpoints and equivalent unions', () => {
  ok(18,'own','(6; +∞) ∪ [4;5] U (5;6)');
  ok(18,'change','[2; inf) U [0;0]');
  ok(18,'later','{−1} ∪ (1;+∞) ∪ (−∞;−2)');
  for (const bad of ['(6;inf]U[4;6)','{0}U[2;inf]','(-inf;0)U(1;0)','[3;3)','{0}U','[0;0]U(0;inf)U{1/0}']) {
    assert.equal(grade(18,'change',bad),'format');
  }
  for(let i=-32;i<=48;i++){
    const a=i/4;
    assert.equal(a-3>=1 && a-3!==3,a>=4 && a!==6);
    const roots=a<0?[]:[...new Set([2-a,2+a])];
    assert.equal(roots.filter(x=>x>0).length===1,a===0 || a>=2);
    assert.equal([...new Set([-1,a])].filter(x=>x>=-2 && x<=1).length===1,a===-1 || a< -2 || a>1);
  }
});

test('19 · independent finite search for all extrema', () => {
  const a=[], b=[], c=[];
  for(let x=1;x<=30;x++) for(let y=1;y<=30;y++){
    if(x+y===24 && x!==y) a.push(x*y);
    if(x+y===29 && x%4===0 && y%3===0) b.push(x*y);
    if(x%2===0 && y%2===0 && x!==y && x*y>=100) c.push(x+y);
  }
  ok(19,'own',Math.max(...a));
  ok(19,'change',Math.max(...b));
  ok(19,'later',Math.min(...c));
});

test('First attempt, self-correction, hint and revealed solution stay separate', () => {
  const s = { input:'', hint:0, tries:0 };
  const check = input => { s.input=input; attempt(19,'own',s,Date.now()); return result(s); };
  check('1/0');
  assert.equal(s.tries,0);
  assert.equal(check('143'),'first');
  s.read = true;
  assert.equal(result(s),'first');
  assert.equal(check('143'),'seen');
  const second = { input:'144', tries:0 };
  attempt(19,'own',second,100);
  second.input='143';
  attempt(19,'own',second,200);
  assert.equal(second.first,'trap');
  assert.equal(second.started,100);
  assert.equal(result(second),'corrected');
  second.hint=1;
  attempt(19,'own',second,300);
  assert.equal(result(second),'assisted');
});

test('All 21 automatic explanations are recorded only if shown, separately from neutral feedback', () => {
  const { feedbackCode } = scope.profileReasonCore();
  for (const n of numbers) for (const [i,scene] of scenes.slice(1).entries()) {
    const [answer,trap] = keys[n][3+i];
    for (const allow of [true,false]) {
      const s = { input:trap, tries:0 };
      attempt(n,scene,s,10);
      assert.equal(feedbackCode(s,allow),allow ? 'trap' : 'wrong');
      assert.equal(result(s),allow ? 'cueTaken' : 'pending');
      s.input = answer;
      attempt(n,scene,s,20);
      assert.equal(result(s),allow ? 'guided' : 'corrected');
    }
  }
  for (const code of ['brackets','missingRoot','outside','duplicate']) {
    assert.equal(feedbackCode({code},false),'wrong');
    const entry = { code };
    assert.equal(feedbackCode(entry,true),code);
    assert.ok(entry.cue);
  }
  for (const code of ['wrong','empty','format','ok']) {
    const entry = { code };
    assert.equal(feedbackCode(entry,true),code);
    assert.ok(!entry.cue);
  }
});
