'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const { checkCoverage, hasHomeBundle, hasDirectHome } = require('./public-home-coverage.cjs');
const code = fs.readFileSync('assets/assistant/home-link.js', 'utf8');
function page(url = '/lessons/', html = '<main><input id="answer" value="42"></main>') {
  return new JSDOM(html, { url: 'https://mathexam.space' + url, runScripts: 'outside-only' });
}
function mount(window) { window.eval(code); window.document.dispatchEvent(new window.Event('DOMContentLoaded')); }
test('all active courses and trainers, including redirect targets, provide home navigation', () => {
  const report = checkCoverage();
  assert(report.eligible.length > 650);
  assert.deepEqual(report.failures, []);
  for (const file of ['lessons/index.html', 'school/peterson6/index.html', 'courses/vilenkin-6-part-1/index.html', 'equations/linear-pilot/index.html', 'trainers/logic-trainer/404.html', 'oge/skills/index.html', 'ege-profil/teacher.html', 'geometry-course/teacher-atlas.html', 'trainers/dvi/math-18-20-teacher.html']) assert(report.covered.includes(file), file);
  assert(!hasHomeBundle('a.html', '<!-- <script src="/assets/assistant/home-link.js"></script> -->'));
  assert(!hasHomeBundle('a.html', '<script type="text/plain" src="/assets/assistant/home-link.js"></script>'));
});
test('legacy bundle uses exactly the same home code without an extra network dependency', () => {
  assert(fs.readFileSync('assets/assistant/navigator-widget.js', 'utf8').startsWith(code + '\n'));
});
test('every covered document path mounts a direct named home link, independent of private query/hash', () => {
  for (const file of checkCoverage().covered) {
    if (hasDirectHome(file, fs.readFileSync(file, 'utf8'))) continue;
    const dom = page('/' + file + '?return=https://example.org&room=private#exercise');
    dom.window.localStorage.setItem('saved-work', '{"answer":42}');
    mount(dom.window);
    const host = dom.window.document.getElementById('mathexam-home-navigation');
    assert(host, file);
    const link = host.shadowRoot.querySelector('a');
    assert.equal(link.href, 'https://mathexam.space/', file);
    assert.equal(link.target, '_self');
    assert.equal(link.textContent, '← На главную');
    assert.equal(dom.window.document.querySelector('#answer').value, '42');
    assert.equal(dom.window.localStorage.getItem('saved-work'), '{"answer":42}');
    mount(dom.window);
    assert.equal(dom.window.document.querySelectorAll('#mathexam-home-navigation').length, 1);
    dom.window.close();
  }
});
test('cabinet shells and the generated OGE skills course use native same-tab links', () => {
  const covered = checkCoverage().covered;
  const files = ['learning/index.html', 'learning/parent.html', 'learning/teacher-recovery.html', 'oge/skills/index.html'];
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    const origin = file.startsWith('learning/') ? 'https://mathexam-board-ladynata.msk1.amvera.tech' : 'https://mathexam.space';
    assert(covered.includes(file), file);
    assert(hasDirectHome(file, html), file);
    const dom = new JSDOM(html, {url: origin + '/' + file + '?return=https://example.org#lesson'});
    const link = dom.window.document.querySelector('[data-mathexam-home-link]');
    assert.equal(link.href, 'https://mathexam.space/', file);
    assert.equal(link.target, '_self', file);
    assert.equal(link.textContent, '← На главную', file);
    if (file === 'learning/index.html') assert.equal(dom.window.document.querySelector('a.brand').getAttribute('href'), '#home');
    if (file === 'learning/teacher-recovery.html') assert.equal(dom.window.document.querySelector('.recovery-return').getAttribute('href'), './?role=teacher#students');
    dom.window.close();
  }
  assert(!hasDirectHome('learning/index.html', '<a data-mathexam-home-link href="/" target="_self">Home</a>'));
  assert(!hasDirectHome('oge/skills/index.html', '<a data-mathexam-home-link href="/" target="_blank">Home</a>'));
});
test('embedded trainers and frozen editions retain their existing navigation', () => {
  for (const url of ['/', '/index.html', '/trainers/x.html?embed=1', '/trainers/x.html?embedded=true', '/book/oge/v1/index.html', '/learning/']) {
    const dom = page(url); mount(dom.window);
    assert.equal(dom.window.document.getElementById('mathexam-home-navigation'), null, url);
    dom.window.close();
  }
  const dom = page('/lessons/', '<iframe></iframe>');
  mount(dom.window.document.querySelector('iframe').contentWindow);
  assert.equal(dom.window.document.querySelector('iframe').contentDocument.querySelector('#mathexam-home-navigation'), null);
  dom.window.close();
});
test('centered flex-row trainer retains one body layout column without shifting its first task', () => {
  const dom = page('/trainers/example.html', '<body style="display:flex;flex-direction:row"><main><input id="answer" value="42"></main></body>');
  mount(dom.window);
  assert.equal(dom.window.document.body.children.length, 1);
  assert.equal(dom.window.document.querySelector('main').firstElementChild.id, 'answer');
  assert.equal(dom.window.document.querySelector('main').lastElementChild.id, 'mathexam-home-navigation');
  dom.window.close();
});
test('ordinary course keeps its authored content before the added navigation', () => {
  const dom = page('/video-lessons/cheatsheets.html', '<header>MathExam</header><main><p id="condition">Условие</p><svg id="diagram"></svg><video id="video-player"></video></main>');
  const children = Array.from(dom.window.document.body.children);
  mount(dom.window);
  assert.deepEqual(Array.from(dom.window.document.body.children).slice(0, -1), children);
  assert.equal(dom.window.document.body.lastElementChild.id, 'mathexam-home-navigation');
  assert.deepEqual(Array.from(dom.window.document.querySelector('main').children).map(node => node.id), ['condition', 'diagram', 'video-player']);
  dom.window.close();
});
test('lessons logos and explicit menu return home even when its fragment is opened', () => {
  const dom = page('/lessons/#demo-oge', fs.readFileSync('lessons/index.html', 'utf8'));
  for (const logo of dom.window.document.querySelectorAll('a.brand')) assert.equal(logo.getAttribute('href'), '/');
  assert.equal(dom.window.document.querySelector('.showcase-nav a[href="/"]').textContent, 'На главную');
  dom.window.close();
});

test('the top-left logo goes home and a direct trainer entry returns to its section', () => {
  const dom = page('/trainers/negative-numbers.html');
  const { window } = dom;
  window.eval(fs.readFileSync('learning/site-return.js', 'utf8'));
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  const host = window.document.getElementById('mx-site-return');
  assert.equal(host, window.document.body.firstElementChild);
  assert.equal(host.shadowRoot.querySelector('.brand').href, 'https://mathexam.space/');
  assert.equal(host.shadowRoot.querySelector('a:last-child').href, 'https://mathexam.space/trainers/');
  dom.window.close();
});

test('Back traverses the previous visit without duplicating its catalog link', () => {
  const dom = page('/topics/', '<main><a href="/trainers/">Открыть каталог</a></main>');
  const { window } = dom;
  const entry = { index: 0, url: 'https://mathexam.space/trainers/' };
  window.navigation = Object.assign(new window.EventTarget(), {
    entries: () => [entry], currentEntry: { index: 1 }
  });
  let returns = 0;
  window.history.back = () => { returns++; };
  window.eval(fs.readFileSync('learning/site-return.js', 'utf8'));
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  const nav = window.document.querySelector('#mx-site-return').shadowRoot;
  assert.equal(nav.querySelector('a[href="/trainers/"]'), null);
  assert.equal(nav.querySelector('button').textContent, '← Назад');
  nav.querySelector('button').click();
  assert.equal(returns, 1);
  // Referrer-Policy: no-referrer hides the URL of a real same-origin entry.
  entry.url = null;
  window.navigation.dispatchEvent(new window.Event('currententrychange'));
  nav.querySelector('button').click();
  assert.equal(returns, 2);
  dom.window.close();
});
