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
nav('#grade11');
const handout=d.querySelector('#integral-check a[download]');
assert.equal(handout.getAttribute('href'),'worksheets/integral-area-student.pdf');
assert.equal(fs.readFileSync(path.join(__dirname,handout.getAttribute('href'))).subarray(0,5).toString(),'%PDF-');
const tupleLinks = [...d.querySelectorAll('#integral-check li a')].map(a => a.hash);
assert.equal(tupleLinks.length, 3);
function enterTuple(values) {
 values.forEach((v,i) => {
  const el=d.querySelector('#tuple-'+i);
  assert.equal(el.disabled,false);
  el.value=String(v); el.dispatchEvent(new w.Event('input'));
 });
 d.querySelector('#answer-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
}
nav(tupleLinks[0]);
assert.ok(d.querySelector('svg [data-part="left"]'));
assert.equal(d.querySelector('#tuple-2').disabled,true);
enterTuple(['слева','справа',5,4]);
assert.equal(w.AlimovApp.getState().tasks['p56-a4'].correct,false);
enterTuple(['слева','справа',4,5]);
assert.equal(w.AlimovApp.getState().tasks['p56-a4'].independent,false);
nav(tupleLinks[1]);
assert.equal(d.querySelector('#tuple-1').disabled,true);
enterTuple(['−',8]);
assert.equal(w.AlimovApp.getState().tasks['p57-a4'].correct,false);
enterTuple(['−',-8]);
assert.equal(w.AlimovApp.getState().tasks['p57-a4'].correct,true);
nav(tupleLinks[2]);
const probe=d.querySelector('#line-probe');
probe.value='1'; probe.dispatchEvent(new w.Event('input'));
const circles=[...d.querySelectorAll('[data-probe] circle')];
assert.equal(circles[0].getAttribute('cy'),circles[1].getAttribute('cy'));
probe.value='4'; probe.dispatchEvent(new w.Event('input'));
assert(Number(circles[0].getAttribute('cy'))<Number(circles[1].getAttribute('cy')));
enterTuple([1,'x+1','2x',9,0]);
assert.equal(w.AlimovApp.getState().tasks['p58-a4'].independent,true);
const restoredIntegral=boot(w.localStorage.getItem('mathexam.alimov10-11.2016.v1'));
assert.match(restoredIntegral.document.querySelector('#integral-check').textContent,/1 из 3/);
assert.match(restoredIntegral.document.querySelector('#integral-check').textContent,/24–48/);
assert(!restoredIntegral.document.querySelector('#integral-check').textContent.includes('4 + 4'));
restoredIntegral.close();
w.close();
restored.close();
console.log('ALIMOV_11_SEMESTER_OK: 21 paragraphs, 42 distinct teaching/check routes, 3 signed-area checks, dynamic crossing, independent evidence, hints and resumed work.');
