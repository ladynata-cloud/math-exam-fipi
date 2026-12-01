'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');

function boot(saved) {
 const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
 const dom = new JSDOM(read('index.html'), {url:'https://alimov.test/#grade11', runScripts:'outside-only'});
 const w = dom.window;
 w.scrollTo = () => {};
 if (saved) w.localStorage.setItem('mathexam.alimov10-11.2016.v1', saved);
 for (const src of ['../peterson6/math.js', 'check.js', 'models.js', 'data.js', 'app.js']) w.eval(read(src));
 return w;
}
const w = boot();
const d = w.document;
function nav(hash) {
 w.history.replaceState(null, '', hash);
 w.AlimovApp.route();
 assert.equal(d.querySelector('.error-page'), null, hash);
}
function answer(value) {
 const input = d.querySelector('#final-answer');
 input.value = String(value);
 input.dispatchEvent(new w.Event('input'));
 d.querySelector('#answer-form').dispatchEvent(new w.Event('submit', {cancelable: true}));
}
nav('#home');
assert.ok(d.querySelector('main a[href="#grade11"]'));
nav('#grade11');
const checks = [...d.querySelectorAll('.semester-topic')].map(row => [...row.querySelectorAll('a')].map(a => a.hash));
assert.equal(checks.length, 21);
for (let i=0; i<checks.length; i++) {
 const topic = 'p'+(i+38);
 assert.deepEqual(checks[i], ['#lesson/'+topic+'/0', '#lesson/'+topic+'/2']);
 for (const hash of checks[i]) {
  nav(hash);
  assert.ok(d.querySelector('.prompt'));
  assert.ok(d.querySelector('[data-action="guided"]'));
  assert.ok(d.querySelector('#model'));
 }
}
nav('#lesson/p38/2');
answer('[-1;7]');
nav('#grade11');
assert.match(d.querySelector('[data-topic="p38"]').textContent,/Самостоятельно/);
assert.match(d.querySelector('main').textContent,/1 из 21/);

nav('#lesson/p44/2');
d.querySelector('[data-action="hint"]').click();
nav('#grade11');
assert.ok(d.querySelector('[data-topic="p44"] a[href="#lesson/p44/1"]'));
assert.match(d.querySelector('[data-topic="p44"] a[href="#lesson/p44/2"]').textContent,/Продолжить/);
nav('#lesson/p44/2');
answer(8);
nav('#grade11');
assert.match(d.querySelector('main').textContent,/1 из 21/);
nav('#lesson/p44/1');
answer(6);
const saved=w.localStorage.getItem('mathexam.alimov10-11.2016.v1');
const restored=boot(saved);
assert.match(restored.document.querySelector('main').textContent,/2 из 21/);
assert.equal(restored.document.querySelector('header a[aria-current]').hash, '#grade11');
w.close();
restored.close();
console.log('ALIMOV_11_SEMESTER_OK: 21 paragraphs, 42 distinct teaching/check routes, independent evidence, hints and resumed work.');
