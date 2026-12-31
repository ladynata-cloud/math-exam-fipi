'use strict';
// Node 24. Compute the answers from the equations separately from the interactive plots.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');
const degree = require('../../assets/profile-workshops/18-degree.js').lesson;
const domain = require('../../assets/profile-workshops/18-domain.js').lesson;

const location = require('../../assets/profile-workshops/18-roots.js').lesson;
const symmetry = require('../../assets/profile-workshops/18-symmetry.js').lesson;

const cases = [
  [degree, [1,2,0,2,0,1,0], ['−1','-2/2'], ['7; −2','a ∈ {−2; 7}']],
  [domain, [0,2,1,1,0,2,0,2], ['0; −1','{−1; 0}'], ['−3 < a < 1','(-3; 1)']],
  [location, [1,0,2,1,2,0,1,2], ['[5; 9)','5 <= a < 9'], ['[2;4)','4 > a ≥ 2']],
  [symmetry, [2,1,0,2,0,1,1], ['(−2; 2)','-2 < a < 2'], ['5','15/3']],
];
for (const [lesson,keys,first,second] of cases) {
  test(lesson.title + ' — choices, written answers and recovery after errors', () => {
    const questions = [lesson.experiment,...lesson.guided.steps];
    assert.deepEqual(questions.map(q => q.correct),keys);
    for (const q of questions) {
      assert.ok(q.options[q.correct] && q.hint);
      assert.equal(new Set(q.options).size, q.options.length);
      assert.equal(new Set(q.feedback).size, q.options.length);
      assert.ok(q.feedback.every(Boolean));
    }
    assert.ok(lesson.signal && lesson.guided.recall.length >= 3);
    assert.equal(lesson.guided.critique.length,3);
    for (const [task,valid] of [[lesson.independent,first],[lesson.transfer,second]]) {
      assert.equal(task.hints.length,3);
      assert.ok(task.solution.length >= 3 && task.checklist.length >= 3);
      if (task.answer.startsWith('{')) assert.match(task.label,/через точку с запятой/);
      for (const answer of valid) assert.ok(checkAnswer(task,answer)[0],answer);
      for (const answer of ['','1/0','-1;','{-2;7;0}','[-1;0]']) assert.ok(!checkAnswer(task,answer)[0],answer);
      for (const [answer,message] of Object.entries(task.mistakes)) {
        assert.deepEqual(checkAnswer(task,answer),[false,message],answer);
      }
    }
  });
}

test('№18 — all eight routes lead to concrete questions in the course', () => {
  const folder = path.resolve(__dirname,'../../ege-profil/trainers/parameters-18');
  const units = require(path.join(folder,'school-data.js'));
  const bank = fs.readFileSync(path.join(folder,'bank.js'),'utf8');
  const tasks = JSON.parse(bank.split('const parameterTasks = ')[1].trim().slice(0,-1));
  for (const [lesson,...targets] of [[degree,2,'alg2'],[domain,5,'alg6'],[location,4,'alg4'],[symmetry,'geo8','geo10']]) {
    const prefix = '/ege-profil/trainers/parameters-18/';
    assert.equal(lesson.links.length,2);
    for (const [i,id] of targets.entries()) {
      const school = typeof id === 'number';
      const task = school ? units[id-1].generate(0) : tasks.find(t => t.id === id);
      assert.equal(lesson.links[i].href,prefix+(school ? 'school.html#learn/' : 'workshop.html#')+id);
      assert.ok(task.steps.length);
      assert.ok(lesson.links[i].label.includes(school ? units[id-1].title : task.title));
    }
  }
});

// The grid includes every rational boundary. The circle tangencies are checked separately below.
const samples = Array.from({length:65},(_,i) => i/4 - 6);
function roots(A,B,C) {
  if (A === 0) return B === 0 ? [] : [-C/B];
  const D = B*B - 4*A*C;
  if (D < 0) return [];
  return [...new Set([(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)])].sort((a,b) => a-b);
}

test('Degree falls to one or zero. Check both vanished coefficients before using D', () => {
  const unique = [];
  for (const a of samples) {
    const guide = roots(a-1,-2,1);
    assert.equal(guide.length,a === 1 || a === 2 ? 1 : a < 2 ? 2 : 0);
    if (guide.length === 1) assert.equal(guide[0], a/2);
    const xs = roots(a*a-1,2*(a-1),1);
    assert.equal(xs.length, a === -1 ? 1 : a < 1 ? 2 : 0);
    if (xs.length === 1) {
      assert.equal(xs[0],1/4);
      unique.push(a);
    }
  }
  assert.equal(degree.independent.answer,unique.join(';'));
  assert.equal(degree.guided.steps.at(-1).options[degree.guided.steps.at(-1).correct],'1 и 2');
});

test('A zero factor, a double root, and a shared root of two factors are different cases', () => {
  const two = [];
  for (const a of samples) {
    const f = x => (a-3)*(x-1)*(x*x-2*a*x+a+6);
    // Four different zeros of a polynomial of degree at most three force the identity.
    const identity = [-1,0,1,2].every(x => f(x) === 0);
    assert.equal(identity,a === 3);
    if (identity) continue;
    const xs = [...new Set([1,...roots(1,-2*a,a+6)])].sort((p,q) => p-q);
    assert.equal(xs.length, a === -2 || a === 7 ? 2 : a > -2 && a < 3 ? 1 : 3);
    if (xs.length === 2) {
      assert.deepEqual(xs, a === -2 ? [-2,1] : [1,13]);
      assert.ok(xs.every(x => f(x) === 0));
      two.push(a);
    }
  }
  assert.equal(degree.transfer.answer,'{'+two.join(';')+'}');
});

test('Cancellation retains the excluded x. A double zero of the numerator may be forbidden', () => {
  const guided = [], independent = [];
  for (const a of samples) {
    const guide = roots(1,0,-2-a).filter(x => x !== a);
    assert.equal(guide.length, a < -2 ? 0 : [-2,-1,2].includes(a) ? 1 : 2);
    if (guide.length === 1) guided.push([a,guide[0] || 0]);
    const allowed = roots(1,-a-1,a).filter(x => x !== a*a);
    assert.equal(allowed.length,a === 1 ? 0 : a === 0 || a === -1 ? 1 : 2);
    if (allowed.length === 1) independent.push([a,allowed[0]]);
  }
  assert.deepEqual(guided,[[-2,0],[-1,1],[2,-2]]);
  assert.deepEqual(independent,[[-1,-1],[0,1]]);
  assert.equal(domain.independent.answer,'{'+independent.map(([a]) => a).join(';')+'}');
});

test('Check all three log arguments, the common root and both open endpoints', () => {
  const count = a => roots(1,-6,6-a).filter(x => {
    const args = [x-1,6-x,x-a];
    if (!args.every(v => v > 0)) return false;
    const [u,v,w] = args.map(Math.log2);
    assert.ok(Math.abs(u+v-w)<1e-10);
    return true;
  }).length;
  for (const a of samples) {
    assert.equal(count(a),a < -3 || a >= 6 ? 0 : a === -3 || a >= 1 ? 1 : 2, 'a = '+a);
  }
  const both = samples.filter(a => count(a) === 2);
  assert.equal(domain.transfer.answer,'('+(both[0]-0.25)+';'+(both.at(-1)+0.25)+')');
});

test('Two shifted roots, one root on the boundary and one repeated root', () => {
  const {steps} = location.guided;
  assert.equal(steps[5].options[steps[5].correct],'(2; 3)');
  assert.equal(steps[6].options[steps[6].correct],'(2; 3]');
  for (const a of samples) {
    const guide = roots(1,-2*a,a+2);
    assert.equal(guide.length === 2 && guide[0]>1, a>2 && a<3);
    assert.equal(guide.length === 2 && guide[0]>=1, a>2 && a<=3);
    const xs = roots(1,-6,a);
    assert.equal(xs.length >= 1 && xs.every(x => x >= 1), a>=5 && a<=9);
    assert.equal(xs.length === 2 && xs.every(x => x >= 1), a>=5 && a<9);
    const both = roots(1,-a-3,3*a-2);
    assert.equal(both.length,2);
    assert.ok(both[0]<3 && both[1]>3);
    assert.equal(both.every(x => x>=1 && x<5), a>=2 && a<4);
  }
  assert.deepEqual([5,9].map(a => roots(1,-6,a)),[[1,5],[3]]);
  assert.deepEqual([2,4].map(a => roots(1,-a-3,3*a-2)),[[1,4],[2,5]]);
  assert.equal(location.independent.answer,'[5;9)');
  assert.equal(location.transfer.answer,'[2;4)');
});

// Independent of the modules' distance substitution. Solve the left and right rays
// separately in Cartesian coordinates and deduplicate only their shared endpoint.
function intersections(centre,slope,intercept,quadratic) {
  const result = new Map();
  for (const sign of [-1,1]) {
    const m = sign*slope, b = intercept - m*centre;
    for (const x of roots(...quadratic(m,b))) {
      if ((x-centre)*sign >= 0) result.set(x,m*x+b);
    }
  }
  return [...result.entries()].sort(([x],[y]) => x-y);
}

test('A reflected pair has two points except on the axis itself', () => {
  for (const a of samples) {
    const guide = intersections(0,2,a,(m,b) => [1,-m,-b]);
    assert.equal(guide.length,a < -1 ? 0 : a === 0 ? 3 : a > -1 && a < 0 ? 4 : 2);
    const shifted = intersections(1,4,a,(m,b) => [1,-2-m,3-b]);
    assert.equal(shifted.length,a < -2 ? 0 : a === 2 ? 3 : a > -2 && a < 2 ? 4 : 2);
    for (const [x,y] of shifted) assert.ok(Math.abs(y-(x*x-2*x+3)) < 1e-10);
  }
  assert.deepEqual(intersections(1,4,-1,(m,b) => [1,-2-m,3-b]),[[-2,11],[0,3],[2,3],[4,11]]);
  assert.equal(symmetry.independent.answer,'(-2;2)');
});

test('Two circle tangencies, two candidate axis points and one triple', () => {
  const solve = (a,r2 = 25) => intersections(0,1,-a,(m,b) => [1+m*m,2*m*b,b*b-r2]);
  const three = [];
  for (const a of [...samples,-8,-7,7.07,7.08]) {
    const pts = solve(a);
    assert.equal(pts.length === 4,a>5 && a*a<50);
    if (pts.length === 3) three.push(a);
    for (const [x,y] of pts) {
      assert.ok(Math.abs(x*x+y*y-25) < 1e-10);
      assert.equal(y,Math.abs(x)-a);
    }
  }
  // Divide x, y and a by √2 to keep the discriminant exactly zero at a = ±5√2.
  assert.deepEqual(solve(-5,25/2),[]);
  assert.deepEqual(solve(5,25/2),[[-2.5,-2.5],[2.5,-2.5]]);
  assert.equal(solve(-5).length,1);
  assert.deepEqual(solve(5).map(([x,y]) => [x || 0,y || 0]),[[-5,0],[0,-5],[5,0]]);
  assert.deepEqual(three,[5]);
  assert.equal(symmetry.transfer.answer,String(three[0]));
});

test('The eight written questions show no method or diagram until help or the answer key is opened', () => {
  for (const method of ['degree','domain','roots','symmetry']) {
    const data = require('../../assets/profile-workshops/18-'+method+'.js');
    assert.ok(data.lesson.transfer.signal && data.lesson.transfer.signal !== data.lesson.signal);
    for (const stage of ['independent','transfer']) {
      const task = data.lesson[stage];
      assert.doesNotMatch(task.problem.join(' '),/Виет|дискриминант|симметри|замен[ау]|подстав|отражени|сократи|ОДЗ/i);
      assert.equal(data.diagram(stage),'');
      assert.match(data.diagram(stage,true),/^<svg .*role="img".*aria-label="/s);
    }
  }
});
