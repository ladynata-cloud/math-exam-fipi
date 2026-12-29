'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = new vm.Script(fs.readFileSync(path.join(__dirname, '../assets/lesson-funnel.js'), 'utf8'));

function visit(route, navigator = {}) {
  const sent = [], practice = {};
  const window = {
    location: new URL('https://mathexam.space' + route + '?source=privateQuery#privateAnchor'),
    navigator, ym: (...args) => sent.push(args)
  };
  window.self = window.top = window;
  const nodes = {
    'topic-lesson': {addEventListener: (name, fn) => {practice[name] = fn;}},
    'tp-interactive': {hidden: false}, 'tp-prompt': {textContent:'Example'},
    'tp-answer': {value:' '}
  };
  const document = {
    head: {appendChild() {}}, createElement() {return {};},
    getElementById(id) {return nodes[id] || null;},
    addEventListener() {}, referrer:'https://www.google.com/search?q=privateSearch'
  };
  script.runInNewContext({window, document, URL});
  const start = (selector, isTrusted = true) => practice.click?.({
    isTrusted, target: {closest: s => s === selector}
  });
  const submit = () => practice.submit?.({isTrusted:true, target:{id:'tp-form'}});
  const names = () => sent.filter(c => c[1] === 'reachGoal').map(c => c[2]);
  return {nodes, start, submit, names, sent};
}

for (const route of ['/topics/procenty/', '/topics/delenie-ugolkom/']) {
  test('separate visible practice, attempt and link with no learner data '+route, () => {
    const v = visit(route);
    v.submit();
    v.start('a.tp-primary', false);
    assert.deepEqual(v.names(), []);
    v.nodes['tp-interactive'].hidden = true;
    v.start('a.tp-primary');
    assert.deepEqual(v.names(), ['trainer_click']);
    v.nodes['tp-interactive'].hidden = false;
    for (let i = 0; i < 2; ++i) {
      v.start('a.tp-primary');
      v.nodes['tp-answer'].value = '123456789';
      v.submit();
      v.start('a[data-full-practice]');
    }
    assert.deepEqual(v.names(), ['trainer_click','trainer_ready','trainer_try','site_practice_link']);
    assert.doesNotMatch(JSON.stringify(v.sent), /123456789|private/);
  });
}
test('student workshop and privacy preferences stay outside this counter', () => {
  for (const v of [visit('/exam-lab/methods/examples.html'),
                   visit('/topics/procenty/',{globalPrivacyControl:true}),
                   visit('/topics/delenie-ugolkom/',{doNotTrack:'1'})]) {
    v.start('a.tp-primary');
    v.submit();
    assert.deepEqual(v.sent, []);
  }
});
