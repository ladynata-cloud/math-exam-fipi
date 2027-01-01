'use strict';
// State transitions only. Run on a trusted file built by render.py.
// The layout and native browser events are covered separately by lesson.test.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const bank = html.match(/id="bank">([^<]+)<\/script>/)[1];
const cards = JSON.parse(bank);
assert.equal(cards.length, 75);
const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
assert.equal(scripts.length, 1);
const script = new vm.Script(scripts[0][1]);

function openLesson(localStorage) {
  function element() {
    return {
      value: '', hidden: false, textContent: '', dataset: {}, children: [],
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; this.textContent = ''; },
      setAttribute() {}, focus() {}, select() {}
    };
  }
  const nodes = new Map();
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  get('bank').textContent = bank;
  get('picker').hidden = true;
  const track = [element(), element(), element()];
  const document = {
    getElementById: get, createElement: element, addEventListener() {},
    querySelectorAll(selector) { assert.equal(selector, '.track span'); return track; }
  };
  script.runInNewContext({ document, localStorage });
  function click(id) {
    assert(!get(id).disabled && !get(id).hidden, id);
    get(id).onclick();
  }
  function enter(value) {
    assert(!get('form').hidden);
    get('answer').value = value;
    get('form').onsubmit({ preventDefault() {} });
  }
  function choose(key, edition) {
    click('choose');
    get('edition').value = edition;
    get('edition').onchange();
    get('choices').children.find(b => b.dataset.key === key).onclick();
  }
  return { get, click, enter, choose };
}

function memory() {
  const items = new Map();
  return {
    getItem(key) { return items.get(key) ?? null; },
    setItem(key, value) { items.set(key, value); },
    legacySave(card) {
      // Reproduce a save written just after Next by the original v2 build.
      assert.equal(items.size, 1);
      const [[key, value]] = items;
      const state = JSON.parse(value), record = state.records[card.key];
      assert.equal(record.fail, 0);
      record.matched = true;
      items.set(key, JSON.stringify(state));
    }
  };
}
let scenarios = 0, transitions = 0, migrations = 0;
for (const edition of ['75', '79']) for (const card of cards) {
  const [first, second, third] = card.problems;
  const store = memory();
  let page = openLesson(store);
  const fresh = index => {
    assert.equal(page.get('title').textContent, card.title);
    assert.equal(page.get('step').textContent, 'Задание '+index+' из 3');
    assert.equal(page.get('edition').value, edition);
    assert.equal(page.get('tip').textContent, '', card.key+' stale cue');
    assert.equal(page.get('proof').textContent, '');
    assert.equal(page.get('feedback').textContent, '');
    assert(!page.get('form').hidden && !page.get('help').disabled);
  };
  const advance = index => {
    page.click('next');
    fresh(index);
    transitions++;
    store.legacySave(card);
    page = openLesson(store);
    fresh(index);
    migrations++;
  };
  page.choose(card.key, edition);
  const pages = edition === '79' ? card.alternate : card.pages;
  assert.equal(page.get('page').textContent, 'Стр. '+pages.join(', ')+' · '+edition+' стр.');
  assert.equal(page.get('course').href, 'https://mathexam.space'+card.current);
  page.enter(first.wrong);
  page = openLesson(store);
  assert.equal(page.get('tip').textContent, card.cue);
  page.enter(first.answer);
  assert.match(page.get('feedback').textContent, /после тренировки/);
  advance(2);
  page.enter(second.answer);
  assert.match(page.get('feedback').textContent, /первой попытки/);
  page.click('next');
  page.click('help');
  page = openLesson(store);
  assert.equal(page.get('tip').textContent, card.hint);
  page.click('explain');
  assert.match(page.get('summary').textContent, /1 из 3/);
  page = openLesson(store);
  page.click('again');
  fresh(1);
  assert.match(page.get('overall').textContent, / 0 из 225/);
  const other = cards.find(c => c.key !== card.key);
  page.choose(other.key, edition);
  page.enter(other.problems[0].answer);
  page.choose(card.key, edition);
  page.enter(first.answer);
  page.click('next');
  page.enter(second.wrong);
  page.enter(second.wrong);
  page.click('explain');
  advance(3);
  page.enter(third.answer);
  assert.match(page.get('summary').textContent, /2 из 3/);
  page.click('again');
  page = openLesson(store);
  fresh(1);
  assert.match(page.get('overall').textContent, / 1 из 225/);
  scenarios++;
}
console.log(JSON.stringify({pid: process.pid, scenarios, transitions, migrations}));
