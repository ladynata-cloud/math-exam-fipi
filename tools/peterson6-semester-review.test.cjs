'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname, '..', 'school');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const app = ['peterson6/math.js', 'peterson-review/problems.js', 'peterson-review/app.js'].map(read).join('\n');

// Independent arithmetic fixtures, in the order encountered by a learner.
const answers = {
  5: {
    p03: [3 * 24, 3 * 24 - 12, 4 * 18 - 9],
    p06: [2, 3 * 2, 4 * 3],
    p08: [13, 13 % 3, 14],
    p17: [4 + 3, 9 - 7, 18 - 13],
    p19: [6, 24 / 6, 15],
    p20: [6 * 3, 24, 36],
    p21: [3 ** 4, 2 + 3 ** 4, 5 ** 2 - 2 ** 3]
  },
  6: {
    p02: [2, 15, 14],
    p08: [2, '0,75', '0,45'],
    p09: [14 - 2, (14 - 2) * 3, 39 / (11 + 2)],
    p10: [4 + 7 + 10, 21 / 3, 4 * 8 - 6 - 7 - 9],
    p12: [100 / 25, 8 / 0.25, 9 / 0.3],
    p16: [6 * 500, 6 * 500 / 100, 24 * 100 / 400],
    p17: [12 * 3, 12 * 3 / 4, 5 * 16 / 10],
    p18: [8, 2 * 12, 4],
    p20: [4 * 6, 4 * 6 / 6, 5 * 8 / 8]
  }
};
function visit(grade, hash = '', saved = null, lessonReturn = null) {
  const dom = new JSDOM(read('peterson-review/index.html'), {
    url: 'https://mathexam.space/school/peterson-review/?grade=' + grade + hash,
    runScripts: 'outside-only'
  });
  if (saved) dom.window.sessionStorage.setItem('mathexam:peterson:review:v1:' + grade, saved);
  if (lessonReturn) dom.window.sessionStorage.setItem('mathexam:peterson:review:v1:' + grade + ':lesson-return', lessonReturn);
  dom.window.eval(app);
  return dom;
}
// A learner returns through the course menu, which links to the review without a hash.
for (const grade of ['5', '6']) {
  const key = 'mathexam:peterson:review:v1:' + grade;
  const origin = visit(grade, '#p17');
  const doc = origin.window.document;
  const answer = doc.getElementById('answer');
  answer.value = '33';
  answer.dispatchEvent(new origin.window.Event('input'));
  doc.getElementById('hint').click();
  const link = doc.getElementById('lesson-link');
  link.addEventListener('click', event => event.preventDefault());
  link.click();
  const pending = origin.window.sessionStorage.getItem(key + ':lesson-return');
  assert.equal(pending, 'p17');
  const saved = origin.window.sessionStorage.getItem(key);
  const back = visit(grade, '', saved, pending);
  assert.equal(back.window.location.hash, '#p17');
  assert.equal(back.window.document.getElementById('answer').value, '33');
  assert.equal(back.window.document.getElementById('help').hidden, false);
  assert.equal(back.window.sessionStorage.getItem(key + ':lesson-return'), null);
  assert.equal(back.window.document.activeElement.id, 'task-title');
  back.window.close();
  const explicit = visit(grade, '#p20', saved, pending);
  assert.equal(explicit.window.document.getElementById('topic').value, 'p20');
  explicit.window.close();
  const invalid = visit(grade, '', saved, 'missing-topic');
  assert.equal(invalid.window.location.hash, '');
  invalid.window.close();
  origin.window.close();
}
const catalog = new JSDOM(read('index.html'), {
  url: 'https://mathexam.space/school/#books', runScripts: 'outside-only'
});
const window = catalog.window;
window.TextEncoder = TextEncoder;
window.scrollTo = () => {};
window.HTMLElement.prototype.scrollIntoView = () => {};
for (const script of window.document.querySelectorAll('script[defer][src]')) {
  const pathname = new URL(script.src).pathname;
  if (!pathname.startsWith('/assets/')) window.eval(read('..' + pathname));
}
const entry = 'a[href="/school/peterson-review/"]';
assert(window.document.querySelector('#main .card ' + entry));
window.history.replaceState(null, '', '#book/peterson');
window.dispatchEvent(new window.HashChangeEvent('hashchange'));
assert(window.document.querySelector('#main ' + entry));
assert.match(window.document.querySelector('#main').textContent, /2019/);
catalog.window.close();
const gradeChoice = new JSDOM(read('peterson-review/index.html'));
for (const grade of [5, 6]) {
  assert(gradeChoice.window.document.querySelector('#choose a[href="?grade=' + grade + '"]'));
}
gradeChoice.window.close();
for (const [grade, fixtures] of Object.entries(answers)) {
  const home = new JSDOM(read('peterson' + grade + '/index.html'));
  assert.ok(home.window.document.querySelector('a[href="/school/peterson-review/?grade=' + grade + '"]'));
  const dom = visit(grade);
  const win = dom.window;
  const $ = id => win.document.getElementById(id);
  function submit(value) {
    $('answer').value = String(value);
    $('answer').dispatchEvent(new win.Event('input'));
    $('answer-form').dispatchEvent(new win.Event('submit', {cancelable: true}));
  }
  assert.equal($('topic').options.length, Object.keys(fixtures).length);
  for (const [topic, steps] of Object.entries(fixtures)) {
    win.history.replaceState(null, '', '#' + topic);
    win.dispatchEvent(new win.HashChangeEvent('hashchange'));
    const target = grade === '5' ? '#topic/' + topic + '/discover' : '#lesson/' + topic;
    assert.equal(new URL($('lesson-link').href).hash, target);
    for (const [index, number] of steps.entries()) {
      if (index === 2 && ['p03', 'p02'].includes(topic)) {
        submit(-999);
        assert.match($('status').textContent, /попробуй ещё/);
        $('hint').click();
        assert.equal($('help').hidden, false);
        const restored = visit(grade, '#' + topic, win.sessionStorage.getItem('mathexam:peterson:review:v1:' + grade));
        assert.equal(restored.window.document.getElementById('answer').value, '-999');
        assert.equal(restored.window.document.getElementById('help').hidden, false);
        restored.window.close();
      }
      if (index === 2 && topic === 'p17') {
        // Fifth-grade p17 is divisibility; only the sixth-grade lesson is a proportion.
        if (grade === '6') {
          assert.deepEqual([...$('question').querySelectorAll('[mathcolor]')].map(a => a.getAttribute('mathcolor')),
            ['#9d352e', '#174f93', '#174f93', '#9d352e']);
        }
        $('lesson-link').dispatchEvent(new win.MouseEvent('auxclick', {button: 1}));
      }
      submit(number);
      assert.match($('status').textContent, /Верно/);
      if (index < 2) $('advance').click();
    }
  }
  const version = {window:{}};
  const vm = require('node:vm');
  vm.runInNewContext(read('peterson' + grade + '/data.js'), version);
  const lessons = version.window.PetersonCourse.lessons.slice(0,25);
  const rows = [...win.document.querySelectorAll('#sequence-' + grade + ' li')];
  assert.equal(rows.length, lessons.length);
  if (grade === '5') vm.runInNewContext(read('peterson5/workshop-data.js'), version);
  for (const [i, row] of rows.entries()) {
    const lesson = lessons[i];
    const [study, check] = row.querySelectorAll('a');
    assert.equal(row.dataset.lesson, lesson.id);
    assert.equal(study.textContent, lesson.title);
    assert.ok(row.textContent.includes('ч. ' + (lesson.part || 1) + ', с. ' + lesson.page));
    assert.ok(lesson.theory.length > 0 && lesson.model, lesson.id + ' theory and model');
    if (grade === '5') {
      const t = version.window.PetersonWorkshopData.topics.find(t => t.id === lesson.id);
      assert.ok(t.discovery.steps.length && t.practice.length === 2 && t.check.length === 3);
      assert.equal(study.hash, '#topic/' + lesson.id + '/discover');
      assert.equal(check.hash, '#topic/' + lesson.id + '/check');
    } else if (lesson.id === 'p18') {
      assert.equal(check.hash, '#p18');
      assert.ok(fixtures.p18);
    } else {
      const target = /^#lesson\/(p\d+)\/(\d+)$/.exec(check.hash);
      assert.equal(study.hash,'#lesson/' + lesson.id + '/0');
      assert.equal(target[1], lesson.id);
      const independent = lesson.tasks[Number(target[2])];
      assert.notEqual(independent.kind, 'manual');
      assert.notEqual(independent.prompt, lesson.tasks[0].prompt);
    }
  }
  const total = Object.keys(fixtures).length;
  assert.equal($('advance').hidden, true);
  assert.equal($('summary').textContent, 'Новые задачи в этой вкладке: ' + total + ' из ' + total +
    '. С первой попытки без подсказки: ' + (total - 2) + '.');
  dom.window.close();
  home.window.close();
}
async function checkDownloadedReview() {
  const folder = path.join(root, '../downloads/trainers/peterson6-math');
  const name = 'peterson6-math.html';
  const html = fs.readFileSync(path.join(folder, name));
  const zipped = execFileSync('python3', ['-c',
    'import sys, zipfile\nwith zipfile.ZipFile(sys.argv[1]) as z:\n    sys.stdout.buffer.write(z.read(sys.argv[2]))',
    path.join(folder, 'peterson6-math-package.zip'), name], {maxBuffer: html.length + 1024});
  assert.deepEqual(zipped, html, 'The teacher receives the same course in the HTML and the ZIP');
  const stored = new JSDOM(html.toString('utf8'));
  const runtime = stored.window.document.querySelector('script[data-offline-runtime]');
  const nav = stored.window.document.querySelector('header nav');
  assert(runtime && nav, 'The downloaded course includes its own link runtime and lesson menu');
  const offline = new JSDOM(runtime.outerHTML + nav.outerHTML, {
    url: 'file:///download/peterson6-math.html', runScripts: 'dangerously'
  });
  await new Promise(resolve => offline.window.addEventListener('load', resolve, {once:true}));
  const entry = [...offline.window.document.querySelectorAll('nav a')].find(a => a.textContent === 'Повторение за полугодие');
  assert(entry, 'The semester review opens from the downloaded sixth-grade course');
  assert.equal(entry.href, 'https://mathexam.space/school/peterson-review/?grade=6');
  offline.window.close();
  stored.window.close();
}
checkDownloadedReview().then(() => {
  console.log('PETERSON_SEMESTER_REVIEW_OK: 50 contiguous topics, 16 workshops, 48 steps, retry, hint, reload and verified HTML and ZIP course routes.');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
