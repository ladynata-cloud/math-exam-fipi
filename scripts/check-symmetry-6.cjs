'use strict';
// Run from the repository root with node scripts/check-symmetry-6.cjs [path/to/trainer.html].
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const file = process.argv[2] || 'trainers/symmetry-6.html';
const html = fs.readFileSync(file, 'utf8');
const code = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1]).find(script => script.includes('mathexam-symmetry-6-v1'));
assert(code, 'Missing inline symmetry trainer');
const script = new vm.Script(code, { filename: file });
const key = 'mathexam-symmetry-6-v1';

// The SVG viewBox is the identity here. No browser, network or actual storage needed.
function load(saved, hash = '') {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      innerHTML: '', open: false, focus() {}, scrollIntoView() {},
      getBoundingClientRect() { return { top: 0, bottom: 400 }; },
      getScreenCTM() { return { inverse() { return {}; } }; },
      showModal() { this.open = true; }, close() { this.open = false; }
    });
    return elements.get(id);
  }
  const location = new URL('https://mathexam.space/trainers/symmetry-6.html' + hash);
  const context = vm.createContext({
    document: { getElementById: element, querySelector: element },
    innerHeight: 800, location,
    URL, URLSearchParams, history: { replaceState(_, title, url) { location.href = new URL(url, location); } },
    addEventListener() {},
    DOMPoint: class {
      constructor(x, y) { this.x = x; this.y = y; }
      matrixTransform() { return this; }
    },
    localStorage: {
      getItem(k) { return k === key ? JSON.stringify(saved) : null; },
      setItem(k, value) { if (k === key) saved = JSON.parse(value); }
    }
  });
  context.window = context;
  script.runInContext(context);
  const run = expression => vm.runInContext(expression, context);
  return { run, el: element, read: () => saved, tasks: JSON.parse(run('JSON.stringify(T)')) };
}

function checkGeometry(task, step, where) {
  const { ans, src, mid, mode, opts } = step;
  if (opts) {
    assert(opts.length > 1 && new Set(opts).size === opts.length, where);
    assert(Number.isInteger(ans) && ans >= 0 && ans < opts.length, where);
    return;
  }
  assert(Array.isArray(ans) && ans.length === 2, where);
  assert(ans.every((n, k) => Number.isInteger(n) && n >= 0 && n <= [12, 10][k]), where);
  const midpoint = (a, b) => a.map((n, i) => (n + b[i]) / 2);
  if (mode === 'mid') {
    assert.deepEqual(ans, midpoint(task.pts[0], task.pts[task.kind === 'para' ? 2 : 1]), where);
    if (task.kind === 'para') assert.deepEqual(ans, midpoint(task.pts[1], task.pts[3]), where);
    return;
  }
  // An axial image has its midpoint on the axis and its displacement normal to the axis.
  const axis = mode === 'foot' ? task.axis : mode;
  const foot = task.s.find(s => s.mode === 'mid' && s.name === 'H')?.ans;
  const m = step.m ?? task.m ?? foot?.[axis === 'v' ? 0 : 1];
  const lines = { v: [1, 0, m], h: [0, 1, m], d: [1, 1, 11], a: [1, -1, 1] };
  if (mode !== 'foot') {
    assert.deepEqual(mid, midpoint(src, ans), where);
    assert.equal(step.fixed, src.every((n, i) => n === ans[i]), where);
  }
  if (mode === 'o') {
    const center = task.o || task.s.find(s => s.name === 'O')?.ans;
    assert.deepEqual(mid, center, where);
  } else {
    assert(lines[axis], where + ' unknown mode ' + mode);
    const [a, b, c] = lines[axis], [x, y] = mode === 'foot' ? ans : mid;
    assert.equal(a * x + b * y, c, where);
    assert((ans[0] - src[0]) * b === (ans[1] - src[1]) * a, where);
  }
}

const app = load();
const { run, el, read, tasks } = app;
const total = tasks.length;
const steps = tasks.reduce((sum, task) => sum + task.s.length, 0);
assert.equal(total, 48);
assert.equal(steps, 130);
assert(html.includes('48 заданий'));
assert.deepEqual(JSON.parse(run('JSON.stringify(groups.map(g=>g.length))')), [16,16,16]);
for (let n = 1; n <= total; n++) {
  const page = load(undefined, '#task-' + n);
  assert.equal(page.run('id'), n - 1);
  assert(page.run('taskUrl()').endsWith('#task-' + n));
}
assert.equal(load(undefined, '#task-49').run('id'), 0);
const firstRound = tasks.slice(0,12).map(task => task.s.length);
const continued = load({ id: 11, ns: firstRound, mistakes: {}, helps: {} });
continued.run('advance()');
assert.equal(continued.run('id'), 12);
for (let g = 0; g < 3; g++) {
  continued.run('section('+g+')');
  assert.equal(continued.run('id'), 12 + g * 4);
}
continued.run('go(27);choose([4,8]);check()');
assert.match(continued.run('feedback'), /горизонтали/);
continued.run('go(26);choose([5,5]);check()');
assert.match(continued.run('feedback'), /вертикали/);

assert.equal(new Set(tasks.map(task => task.title)).size, total);
assert.deepEqual(tasks.slice(0, 12).map(task => task.s.length), [5, 3, 2, 2, 3, 3, 2, 2, 2, 2, 4, 2]);
const legacy = {
  id: 1, ns: [5, 1, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
  mistakes: { '0-0': 2 }, helps: { '1-0': 1 }
};
const restored = load(legacy);
assert.deepEqual(restored.read(), { ...legacy, ns: legacy.ns.concat(Array(total - 12).fill(0)) });
assert.equal(restored.run('idx'), 1);
assert.equal(restored.run('count()'), 2);

// Execute the actual handlers rendered on cards, in the menu and in results.
function buttons(page, area) {
  return [...page.el(area).innerHTML.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    .map(([, attrs, body]) => ({
      attrs, text: body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
      disabled: /\bdisabled\b/.test(attrs),
      click() {
        assert(!this.disabled, attrs);
        const handler = attrs.match(/onclick="([^"]+)"/);
        assert(handler, attrs);
        page.run(handler[1]);
      }
    }));
}

const nav = load(undefined, '#task-1');
function checkPage(i) {
  assert.equal(nav.run('id'), i);
  assert.equal(nav.read().id, i);
  assert.equal(nav.run('location.hash'), '#task-' + (i + 1));
  assert(nav.el('info').innerHTML.includes(tasks[i].title));
  assert.equal(nav.el('modal').open, false);
}
for (const delta of [1, -1]) {
  for (let i = delta === 1 ? 0 : total - 1; ; i += delta) {
    checkPage(i);
    const arrow = buttons(nav, 'info').find(b => b.attrs.includes(
      delta === 1 ? 'Следующее задание' : 'Предыдущее задание'));
    assert(arrow, 'Missing arrow at #' + (i + 1));
    const edge = i + delta < 0 || i + delta >= total;
    assert.equal(arrow.disabled, edge);
    if (edge) break;
    arrow.click();
  }
}
for (let i = total - 1; i >= 0; i--) {
  nav.run('menu()');
  const items = buttons(nav, 'modal').filter(b => /class="item\b/.test(b.attrs));
  assert.equal(items.length, total);
  assert(items[i].text.includes(tasks[i].title));
  items[i].click();
  checkPage(i);
}
for (const first of [0, 12, 24, 36]) {
  nav.run('go(' + first + ')');
  for (const group of [1, 2, 0]) {
    buttons(nav, 'nav')[group].click();
    checkPage(first + 4 * group);
  }
}
nav.run('go(24);choose([4,6]);menu();go(id);section(0);results()');
buttons(nav, 'modal').find(b => b.text === 'Продолжить').click();
checkPage(24);
assert.equal(nav.run('JSON.stringify(pick)'), '[4,6]');

const lengths = tasks.map(t => t.s.length);
const mixed = load({
  id: 0, ns: lengths.map((n,i) => i === 2 || i === 29 ? 0 : n),
  helps: { '0-0': 1 }, mistakes: { '0-1': 2 }
});
function nextButton(page) {
  return buttons(page, 'step').find(b => b.attrs.includes('id="advance"'));
}
nextButton(mixed).click();
assert.equal(mixed.run('id'), 1, 'Do not jump over a completed neighbour');
mixed.run('results()');
buttons(mixed, 'modal').find(b => b.text.includes(tasks[0].title)).click();
assert.equal(mixed.run('id'), 0);
assert.equal(mixed.read().ns[0], lengths[0], 'Opening review must not reset progress');
assert.equal(mixed.read().mistakes['0-1'], 2);
assert.equal(mixed.read().helps['0-0'], 1);
mixed.run('go(24);section(1)');
assert.equal(mixed.run('id'), 29, 'First unfinished task in the same series');
mixed.run('section(2)');
assert.equal(mixed.run('id'), 32, 'First task in a completed group');
mixed.run('go(47)');
nextButton(mixed).click();
assert.equal(mixed.run('id'), 47, 'No silent wrap at the end');
assert(mixed.el('modal').open);
buttons(mixed, 'modal').find(b => b.attrs.includes('onclick="go(2)"')).click();
assert.equal(mixed.run('id'), 2);
const finished = load({ id: 1, ns: lengths, helps: {}, mistakes: {} });
nextButton(finished).click();
assert(finished.el('modal').open && finished.el('modal').innerHTML.includes('Все задания выполнены'));

// Check student-facing text, including dynamically built feedback and optional rules.
const terms = /поворот|поверн|поворач|пол[у\s-]*оборот|180\s*°|(?<!\p{L})образ(?:а|у|ом|е|ы|ов|ам|ами|ах)?(?!\p{L})/iu;
assert.doesNotMatch(JSON.stringify(tasks), terms);
assert.doesNotMatch(html.match(/<meta[^>]+>/g).join(' '), terms);
nav.run('rules()');
assert.doesNotMatch(nav.el('modal').innerHTML.replace(/<[^>]*>/g, ' '), terms);

run('menu()');
for (const task of tasks) assert(el('modal').innerHTML.includes(task.title), task.title);
run('go(0)');
let errors = 0;
for (let n = 0; n < total; n++) {
  const i = run('id'), task = tasks[i];
  assert.equal(i, n, 'Unexpected navigation order');
  assert(task.s.length && el('info').innerHTML.includes(task.title), task.title);
  for (const [j, step] of task.s.entries()) {
    const where = '#' + (i + 1) + '.' + (j + 1) + ' ' + task.title;
    const k = i + '-' + j;
    const { ans, opts, q, h, ok } = step;
    checkGeometry(task, step, where);
    assert([q, h, ok].every(value => typeof value === 'string' && value.trim()), where);
    assert.equal(run('idx'), j, where);
    assert(el('step').innerHTML.includes(q), where);
    function rendered() {
      const field = el('drawing').innerHTML;
      assert(field.includes('id="field"'), where);
      assert.doesNotMatch(field + el('step').innerHTML, /NaN|undefined|Infinity|null/, where);
      assert.doesNotMatch(el('step').innerHTML, terms, where);
    }
    function submit(v) {
      if (opts) run('choose(' + v + ')');
      else el('field').onclick({ clientX: 30 + 40 * v[0], clientY: 30 + 40 * v[1] });
      run('check()');
      rendered();
    }
    rendered();
    const wrong = opts ? opts.map((_, v) => v).filter(v => v !== ans)
      : [[(ans[0] + 1) % 13, ans[1]], [ans[0], (ans[1] + 1) % 11]];
    // Common mistakes: leave the point unmoved or stop at the midpoint.
    for (const p of [step.src, step.mid]) {
      if (!opts && p?.every(Number.isInteger) && String(p) !== String(ans) &&
          !wrong.some(v => String(p) === String(v))) wrong.push(p);
    }
    for (const v of wrong) {
      submit(v);
      errors++;
      assert(run('wrong && !correct && feedback.length > 0'), where);
      assert.equal(read().ns[i], j, where);
    }
    assert.equal(read().mistakes[k], wrong.length, where);
    run('hint()');
    rendered();
    assert(el('step').innerHTML.includes(h), where);
    assert.equal(read().helps[k], 1, where);
    run('hint()');
    rendered();
    assert(el('step').innerHTML.includes(ok), where);
    if (opts) assert(run('feedback').includes(opts[ans]), where);
    else assert(el('drawing').innerHTML.includes('cx="' + (30 + 40 * ans[0]) +
      '" cy="' + (30 + 40 * ans[1]) + '" r="15"'), where);
    assert.equal(read().helps[k], 2, where);
    assert.equal(read().ns[i], j, where);
    submit(ans);
    assert(run('correct && !wrong'), where);
    assert.equal(read().ns[i], j + 1, where);
    assert(el('step').innerHTML.includes(ok), where);
    nextButton(app).click();
  }
  assert.equal(run('count()'), n + 1);
}
assert(el('modal').open && el('modal').innerHTML.includes(steps + ' из ' + steps));
assert(el('modal').innerHTML.includes('Стоит повторить'));
assert(el('progress').innerHTML.includes(total + ' / ' + total));
assert.equal(load(read()).run('count()'), total);
run('go(0);retry()');
assert.equal(run('count()'), total - 1);
assert.equal(read().ns[0], 0);
for (const log of [read().helps, read().mistakes]) {
  assert(Object.keys(log).length && !Object.keys(log).some(k => k.startsWith('0-')));
}
run('askReset()');
assert.equal(run('count()'), total - 1);
const reset = el('modal').innerHTML.match(/onclick="([^"]+)">Начать заново/);
assert(reset, 'No reset confirmation button');
run(reset[1]);
assert.deepEqual(read(), { id: 0, ns: Array(total).fill(0), mistakes: {}, helps: {} });
console.log('SYMMETRY_6_OK', { tasks: total, steps, wrongAnswers: errors });
