'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const course = require('../stereo-course/sections/data/course.json');
const source = fs.readFileSync(require.resolve('../stereo-course/sections/assets/app.js'), 'utf8');
const end = source.indexOf('/* Pure data and exact-coordinate activities.');
const closure = source.lastIndexOf('})();', end);
assert(closure > 0 && closure < end);

function fixture(t, inspect = false) {
  const dom = new JSDOM('<div id="sections-app"></div>', {
    url: 'https://example.test/stereo-course/sections/#bridge-03', runScripts: 'outside-only', pretendToBeVisual: true
  });
  t.after(() => dom.window.close());
  const w = dom.window;
  w.TextEncoder = TextEncoder;
  w.scrollTo = w.HTMLElement.prototype.scrollIntoView = () => {};
  w.SVGElement.prototype.getBBox = function () {
    return { x: 0, y: -16, width: Math.max(12, this.textContent.length * 12), height: 20 };
  };
  w.COURSE = w.JSON.parse(JSON.stringify(course));
  // Capture the actual private text selector for the exhaustive content check.
  // The UI journey below boots the untouched source.
  w.eval(inspect ? source.slice(0, closure) + 'window.readHint = stepHint; window.beforePlane = (l,s,i) => stepPrompt(l,s,planesFor(l).get(s.plane),i).text; })();' : source);
  return w;
}

const label = name => name.replace(/1$/, '₁');

test('hints at all 967 steps refer only to available points, with a specific action instead of a stock fallback', t => {
  const w = fixture(t, true);
  const hints = new Map();
  let parallels=0;
  const det=([x,y,z],[a,b,c],[d,e,f])=>x*(b*f-c*e)-y*(a*f-c*d)+z*(a*e-b*d);
  for (const lesson of w.COURSE.lessons) {
    const known = new Set([...lesson.model.edges.flat(), ...lesson.model.given].map(label));
    for (const [index, step] of lesson.steps.entries()) {
      const at = lesson.id + '#' + (index + 1);
      const hint = w.readHint(step, lesson, index);
      assert(hint?.trim(), at);
      assert.doesNotMatch(hint, /undefined|NaN|Найди две точки, которые уже|Найди заданное направление и точку|Сначала выдели плоскую фигуру|Используй данные условия и свойства/, at);
      for (const name of hint.match(/[A-Z]₁?/g) || []) assert(known.has(name), at + ': unknown ' + name + ' in ' + hint);
      hints.set(at, hint);
      const task=w.beforePlane(lesson,step,index);
      if (lesson.id==='prep-19' && index===7)assert.match(task,/какой грани лежат R и K/);
      if (lesson.id==='prep-19' && index===11)assert.match(task,/через L.*параллель к MT/);
      if (['iii-self-1','iii-self-12'].includes(lesson.id)&&index===8) {
        assert.equal(step.plane,'SCE');
        assert.match(task,/медиана CE и вершина S/);
      }
      if (lesson.id.startsWith('iii-worked-3-') && lesson.id!=='iii-worked-3-boundary') {
        if(index===3)assert.match(task,/грани.*KL и A₁B₁/);
        if(index===4)assert.match(task,/грани.*KF и B₁C₁/);
      }
      assert.doesNotMatch(task,/название выбери ниже|undefined|На рёбрах получаем/,at);
      if(task.includes('нужно провести прямую, параллельную')) {
        const names=task.match(/[A-Z]₁?/g);
        assert(names.every(n=>known.has(n)),at+' pre-construction point');
        const [p,a,b]=names.map(n=>n.replace('₁','1'));
        const {points,faces,planes}=lesson.model;
        const diff=(u,v)=>points[u].map((x,i)=>x-points[v][i]);
        const offered=new Map([...faces,...planes].map(f=>[f.id,f]));
        // Test both incidence and direction independently of step.plane.
        const possible=[...offered.values()].filter(f=>{
          if (task.includes('Выбери грань')&&!faces.some(g=>g.id===f.id))return false;
          if (step.planeOptions&&!step.planeOptions.includes(f.id))return false;
          if (!f.vertices.every(v=>known.has(label(v))))return false;
          const [u,v,w]=f.vertices, x=diff(v,u), y=diff(w,u);
          return Math.abs(det(x,y,diff(p,u)))+Math.abs(det(x,y,diff(a,b)))<1e-6;
        });
        assert.deepEqual(possible.map(f=>f.id),[step.plane],at+' unique plane');
        parallels++;
      }
      for (const name of step.points) known.add(label(name));
      for (const line of step.segments) { known.add(label(line.a)); known.add(label(line.b)); }
    }
  }
  assert.equal(hints.size, 967);
  assert.equal(parallels,100);
  // Both the operation and the reference have to follow the actual task.
  assert.match(hints.get('auth-core-02#4'), /KN.*A₁A.*расстояни.*продолжить KN/);
  assert.match(hints.get('auth-core-02#5'), /продолжении.*T.*MT.*входит.*выходит/);
  assert.match(hints.get('auth-core-02#6'), /шаг 3.*KN.*параллельную.*R/);
  assert.match(hints.get('bridge-12#3'), /MP.*DH.*продолжить MP/);
  assert.match(hints.get('auth-method-07#7'), /S.*N и K.*проекции/);
  assert.match(hints.get('prep-19#8'), /A₁D₁.*основание.*R/);
  assert.match(hints.get('iii-worked-1#6'), /AC.*высоту из K/);
  assert.doesNotMatch(hints.get('iii-worked-3-boundary#4'), /K|G|H/);
});

test('after a wrong plane the hint uses the already drawn side without drawing a new line or crediting the next step', async t => {
  const w = fixture(t);
  const node = selector => {
    const element = w.document.querySelector(selector);
    assert(element, selector);
    return element;
  };
  const state = () => w.SECTIONS_APP.getState().tasks['bridge-03'];
  node('[data-action="start-interactive"]').click();
  node('[data-plane-choice="BFGC"]').click();
  assert.equal(state().revealed, 1);
  node('[data-plane-choice="ABCD"]').click();
  assert(node('.step-panel .feedback.retry').textContent.length);
  node('.step-hint summary').click();
  await new Promise(resolve => setTimeout(resolve, 25));
  assert(node('.step-hint').open);
  const cue = node('.step-hint p').textContent;
  assert.match(cue, /шаг 1.*MN.*параллельную.*P/);
  assert.doesNotMatch(cue, /DHEA|Q/);
  assert.equal(state().revealed, 1);
  assert.equal(state().helpUsed, true);
  assert.equal(state().hintOpen[1], true);
  assert.equal(w.document.querySelector('.model-svg [data-label="Q"]'), null);
  node('[data-plane-choice="DHEA"]').click();
  assert.equal(state().revealed, 1, 'still awaiting a reason for the parallel trace');
  node('[data-reason-choice="1"]').click();
  assert.equal(state().revealed, 2);
  node('.model-svg [data-label="Q"]');
});
