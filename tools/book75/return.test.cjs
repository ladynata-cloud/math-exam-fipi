'use strict';
// Model different orderings of form restoration relative to the index script.
// This does not emulate a browser's network stack or guarantee BFCache behavior.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(path, 'utf8');
const html = read(process.argv[2]);
const script = new vm.Script(html.split('<script>').at(-1).split('</script>')[0]);
const start = 'https://mathexam.invalid/books/oge-links.html?src=book#find-topic';

function openIndex(url, state = {other: 1}, initialValue = '') {
  const location = new URL(url);
  const history = {
    state, replaceState(next, title, newUrl) {
      this.state = next;
      if (newUrl) location.href = newUrl.href;
    }
  };
  const elements = new Map();
  function get(id) {
    if (!elements.has(id)) elements.set(id, {
      value: '', hidden: false, nextElementSibling: {}, prepend() {}, focus() {},
      listeners: {}, addEventListener(type, callback) { (this.listeners[type] ??= []).push(callback); },
      fire(type) { for (const fn of this.listeners[type] || []) fn(); }
    });
    return elements.get(id);
  }
  const edition = get('book-edition'), input = get('book-query');
  edition.value = '75';
  input.value = initialValue;
  get('book-edition-key').querySelectorAll = () =>
    Array.from(html.matchAll(/<dd data-printed="([^"]+)">([^<]+)<\/dd>/g),
      m => ({dataset: {printed: m[1]}, textContent: m[2]}));
  const cards = Array.from(html.matchAll(/<article>(.*?)<\/article>/g), m => {
    const pages = {textContent: m[1].match(/class="pages">([^<]*)/)[1]};
    const heading = {textContent: m[1].match(/<h3>(.*?)<\/h3>/)[1]};
    const links = Array.from(m[1].matchAll(/<a class="[^"]+" href="([^"]+)"/g), match => match[1]);
    const printed = links.find(href => href.startsWith('/b/'));
    return {links, querySelector(selector) {
      if (selector === 'h3') return heading;
      if (selector === '.pages') return pages;
      if (selector === 'a.go') return {getAttribute: () => links[0]};
      return printed ? {getAttribute: () => printed} : null;
    }};
  });
  assert.equal(cards.length, 76);
  const document = {getElementById: get, querySelectorAll(selector) {
    if (selector.startsWith('section')) return [{querySelectorAll: () => cards}];
    if (selector === '.routes article') return cards;
    if (selector.startsWith('.jump')) return [get('section-link')];
    throw new Error(selector);
  }};
  const pending = [];
  script.runInNewContext({document, history, location, URL, URLSearchParams,
    window: get('window'), setTimeout: callback => pending.push(callback)});
  return {get, edition, input, location, history, cards,
    visible: () => cards.filter(card => !card.hidden),
    show(late) {
      get('window').fire('pageshow');
      if (late !== undefined) input.value = late;
      pending.forEach(fn => fn());
    }};
}

const result = {pid:process.pid, cases:0, warm:0, early:0, cold:0, late:0, cleared:0};
for (const count of ['75','79']) for (const [id, page] of [['06','23'],['12','26'],['56','44']]) {
  const index = openIndex(start);
  index.edition.value = count;
  index.edition.fire('change');
  index.input.value = 'стр. ' + page;
  index.input.fire('input');
  const {location, history} = index;
  assert.equal(location.hash, '#find-topic');
  assert.equal(location.searchParams.get('src'), 'book');
  assert.equal(history.state.other, 1);
  const matched = view => view.edition.value === count && view.visible().length === 1 &&
    view.visible()[0].links.includes('/b/oge26-2/' + id + '/');
  assert(matched(index));
  result.cases++;
  index.show();
  if (matched(index)) result.warm++;
  for (const [scenario, prefill, late] of [['early',page],['cold',''],['late','',page]]) {
    const view = openIndex(location.href, history.state, prefill);
    view.show(late);
    if (matched(view)) result[scenario]++;
    view.get('book-clear').fire('click');
    assert.equal(view.visible().length, 76);
    assert.equal(openIndex(location.href, view.history.state).visible().length, 76);
    result.cleared++;
  }
  index.get('section-link').fire('click');
  assert.equal(openIndex(location.href, history.state).visible().length, 76);
  index.input.value = page;
  index.input.fire('input');
  index.input.value = 'arbitrary free text';
  index.input.fire('input');
  assert(!JSON.stringify(history.state).includes('arbitrary'));
  assert.equal(openIndex(location.href, history.state).visible().length, 76);
}
console.log(JSON.stringify(result));
if (['warm','early','cold','late'].some(key => result[key] !== result.cases)) process.exitCode=1;
