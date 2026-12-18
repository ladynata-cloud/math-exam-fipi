#!/usr/bin/env node
// Run with node tools/partners-january.test.cjs. No network, browser or dependencies.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const vm = require('node:vm');

const read = path => readFileSync(resolve(__dirname, '..', path), 'utf8');
const partnerHtml = read('partners/index.html');
const partnerJs = read('partners/partners.js');
const lessonHtml = read('lessons/january-2027/index.html');
const lessonJs = [...lessonHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).find(js => js.includes("el('course')"));
const partnerUrl = 'https://mathexam.space/partners/';
const lessonUrl = 'https://mathexam.space/lessons/january-2027/';
const code = 'MX-1234-5670';
const cutoff = Date.parse('2027-01-04T08:00:00Z');

class Option {
  constructor(text, value = text) { this.textContent = text; this.value = value; }
}

// The pages' actual element IDs, data attributes and selectable values drive the fixture.
function element(tag) {
  const events = {};
  return {
    hidden: /\shidden\b/.test(tag),
    href: tag.match(/href="([^"]*)"/)?.[1],
    textContent: '', value: '', dataset: {},
    addEventListener(name, fn) { events[name] = fn; },
    click() { return (this.onclick || events.click)(); },
    focus() {}, scrollIntoView() {}
  };
}
function select(tag, body) {
  const node = element(tag);
  node.replaceChildren = (...options) => { node.options = options; node.value = options[0].value; };
  node.change = value => {
    assert.ok(node.options.some(o => o.value === value), 'Option missing: ' + value);
    node.value = value;
    node.onchange();
  };
  Object.defineProperties(node, {
    selectedIndex: {get: () => node.options.findIndex(o => o.value === node.value)},
    selectedOptions: {get: () => node.options.filter(o => o.value === node.value)}
  });
  node.replaceChildren(...Array.from(body.matchAll(/<option(?: value="([^"]*)")?>([^<]*)<\/option>/g),
    m => new Option(m[2], m[1])));
  return node;
}
function page(href, now = cutoff - 3600000) {
  const location = new URL(href);
  const partner = location.pathname === '/partners/';
  const html = partner ? partnerHtml : lessonHtml;
  const nodes = {}, events = {}, timers = [];
  for (const match of html.matchAll(/<([a-z0-9]+)\b[^>]*\sid="([^"]+)"[^>]*>/gi)) {
    const [tag, type, id] = match;
    const body = html.slice(match.index + tag.length).split('</' + type + '>')[0];
    nodes[id] = type === 'select' ? select(tag, body) : element(tag);
    if (type === 'blockquote') nodes[id].textContent = body;
  }
  const cards = Array.from(html.matchAll(/<article\b[^>]*data-track="(\w+)"[^>]*>([\s\S]*?)<\/article>/g), m => {
    const children = {'.details': element(m[2].match(/<a class="details"[^>]*>/)[0]),
      '.select': element(m[2].match(/<button[^>]+class="[^"]*\bselect"[^>]*>/)[0])};
    return {dataset: {track: m[1]}, querySelector: key => children[key]};
  });
  const intake = Array.from(html.matchAll(/<[^>]+\sdata-intake\b[^>]*>/g), m => element(m[0]));
  const choose = Array.from(html.matchAll(/<a [^>]+data-course="(\w+)"[^>]*>/g), m =>
    Object.assign(element(m[0]), {dataset: {course: m[1]}}));
  const times = Array.from(html.matchAll(/<span class="time"[^>]*>/g), m => element(m[0]));
  const selectors = {'.card': cards, '[data-intake]': intake, '.choose': choose, '.time': times};
  const addEventListener = (name, fn) => { events[name] = fn; };
  const ctx = {
    URL, URLSearchParams, location, Option, Date: class extends Date { static now() { return now; } },
    history: {replaceState(_state, _unused, url) { location.href = new URL(url, location).href; }},
    document: {getElementById: id => nodes[id], querySelectorAll: key => selectors[key], addEventListener},
    window: {addEventListener}, navigator: {clipboard: {async writeText(value) { ctx.copied = value; }}},
    setTimeout(fn, delay) { timers.push({fn, when: now + delay}); }
  };
  vm.runInNewContext(partner ? partnerJs : lessonJs, ctx, {filename: location.pathname, timeout: 1000});
  return {nodes, ctx, cards, intake, choose, times, location,
    navigate(hash) { location.hash = hash; events.hashchange?.(); },
    expire() { now = cutoff; events.visibilitychange(); events.pageshow(); },
    runTimer() {
      assert.equal(timers.length, 1);
      const {fn, when} = timers[0];
      assert.ok(when >= cutoff && when < cutoff + 1000);
      now = when; fn();
    }
  };
}
function drafts(nodes, isPartner, expected) {
  const msg = nodes[isPartner ? 'hello' : 'preview'].textContent;
  const tg = new URL(nodes[isPartner ? 'telegram' : 'tg'].href);
  const mail = new URL(nodes.email.href);
  assert.equal(tg.origin + tg.pathname, 'https://t.me/ladynata3000');
  assert.equal(mail.protocol + mail.pathname, 'mailto:nata4os@bk.ru');
  assert.equal(tg.searchParams.get('text'), msg);
  assert.equal(mail.searchParams.get('body'), msg);
  if (expected) assert.equal(msg.split('Код рекомендации — ' + code).length, 2);
  else assert.doesNotMatch(msg, /Код рекомендации|MX-|invalid/i);
  return msg;
}
function closed(p) {
  assert.equal(p.nodes.closed.hidden, false);
  assert.ok([...p.intake, ...p.times, ...p.choose].every(node => node.hidden));
  if (p.nodes.reply) {
    assert.ok(p.nodes.reply.hidden && p.nodes.terms.hidden);
  } else assert.doesNotMatch(drafts(p.nodes, true, false), /январ/i);
}
async function run() {
  assert.match(partnerHtml, /src="\/partners\/partners\.js(?:\?[^"]*)?"/);
  assert.ok(lessonJs);
  const p = page(partnerUrl), n = p.nodes;
  assert.ok(p.intake.length >= 2 && p.intake.every(node => !node.hidden));
  assert.equal(p.cards.length, 2);
  assert.ok(n.draft.hidden && n.signed.hidden && !n.activate.hidden);
  await n.copyHello.click();
  assert.equal(p.ctx.copied, drafts(n, true, false));
  const submit = value => {
    n.code.value = value;
    let prevented = false;
    n.activate.onsubmit({preventDefault() { prevented = true; }});
    assert.ok(prevented);
  };
  for (const bad of ['', 'MX-0000-0000', 'MX-1234-5671', '1234567', 'MX-JOHN-5670']) {
    submit(bad);
    assert.ok(n.problem.textContent && n.draft.hidden && !n.activate.hidden);
  }
  submit('mx-1234-5670');
  assert.equal(n.activecode.textContent, code);
  assert.equal(p.location.hash, '#' + code);
  assert.equal(page(p.location.href).nodes.activecode.textContent, code);
  assert.ok(page(partnerUrl + '#MX-1234-5671').nodes.draft.hidden);
  assert.ok(!n.signed.hidden && !n.draft.hidden && n.activate.hidden && !n.problem.textContent);
  for (const track of ['a','b']) {
    const card = p.cards.find(c => c.dataset.track === track);
    const link = lessonUrl + '?ref=' + code + '#' + track;
    const slot = track === 'a' ? '№ 13 и 15 в 15:00' : '№ 18 и 19 в 16:15';
    assert.ok(!card.querySelector('.select').hidden);
    card.querySelector('.select').click();
    assert.equal(n.choice.value, track);
    assert.equal(n.open.href, link);
    assert.equal(card.querySelector('.details').href, link);
    assert.ok(n.family.textContent.includes(link));
    assert.match(n.family.textContent, /вознаграждение/);
    await n.copyText.click();
    assert.equal(p.ctx.copied, n.family.textContent);
    await n.copyLink.click();
    assert.equal(p.ctx.copied, link);
    const f = page(link), s = f.nodes;
    assert.equal(f.choose.length, 2);
    assert.ok(f.choose.every(node => !node.hidden));
    assert.ok(!s.reply.hidden && !s.referral.hidden && s.closed.hidden);
    assert.equal(s.refcode.textContent, code);
    assert.equal(s.course.value, track);
    assert.ok(drafts(s, false, true).includes(slot));
    s.grade.change('10 класс');
    s.topic.change(s.topic.options[1].value);
    s.time.change('Указанные дни и время подходят');
    const alternate = track === 'a' ? 'b' : 'a';
    f.navigate('#' + alternate);
    assert.equal(s.course.value, alternate);
    assert.ok(drafts(s, false, true).includes(track === 'a' ? '16:15' : '15:00'));
    assert.equal(s.topic.selectedIndex, 0);
    f.navigate('#reply');
    assert.equal(s.course.value, alternate);
    f.navigate('#' + track);
    assert.equal(s.course.value, track);
    assert.ok(drafts(s, false, true).includes(slot));
    s.topic.change(s.topic.options[1].value);
    const before = drafts(s, false, true);
    assert.match(before, /10 класс.*Тема.*Указанные дни и время подходят/);
    await s.copy.click();
    assert.equal(f.ctx.copied, before);
    s.course.change('both');
    assert.match(drafts(s, false, true), /15:00.*16:15/);
    const other = track === 'a' ? 'b' : 'a';
    f.choose.find(b => b.dataset.course === other).click();
    assert.equal(s.course.value, other);
    drafts(s, false, true);
    s.omit.click();
    assert.ok(s.referral.hidden);
    assert.equal(f.location.searchParams.has('ref'), false);
    assert.equal(f.location.hash, '#' + other);
    drafts(s, false, false);
    s.course.change(track);
    await s.copy.click();
    assert.equal(f.ctx.copied, drafts(s, false, false));
    assert.ok(page(f.location.href).nodes.referral.hidden);
    f.navigate('');
    assert.equal(s.course.value, 'help');
    drafts(s, false, false);
    f.expire(); closed(f);
  }
  n.choice.change('both');
  assert.equal(n.open.href, lessonUrl + '?ref=' + code);
  assert.match(n.family.textContent, /№ 13 и 15.*№ 18 и 19/);
  const both = page(n.open.href);
  assert.equal(both.nodes.course.value, 'help');
  drafts(both.nodes, false, true);
  n.reset.click();
  assert.ok(n.draft.hidden && n.signed.hidden && !n.activate.hidden);
  assert.ok(!n.code.value && !n.activecode.textContent);
  assert.doesNotMatch(n.family.textContent + n.open.href + p.location.href, /MX-|ref=/);
  for (const card of p.cards) {
    assert.doesNotMatch(card.querySelector('.details').href, /ref=/);
    assert.ok(card.querySelector('.select').hidden);
  }
  for (const q of ['', 'ref=', 'ref=MX-1234-5671', 'ref=MX-0000-0000', 'ref=12345670',
    'ref=' + code + '&ref=' + code, 'ref=invalid&ref=' + code, 'ref=' + code + '%0Ainvalid']) {
    const {nodes} = page(lessonUrl + '?' + q + '#a');
    assert.ok(nodes.referral.hidden && !nodes.refcode.textContent, q);
    assert.equal(nodes.course.value, 'a');
    drafts(nodes, false, false);
  }
  for (const url of [partnerUrl + '#' + code, lessonUrl + '?ref=' + code + '#b']) {
    const timed = page(url, cutoff - 1);
    assert.ok(timed.nodes.closed.hidden);
    timed.runTimer(); closed(timed);
    closed(page(url, cutoff));
  }
  console.log('PARTNERS_JANUARY_OK · invitations, a/b, both, draft parity, validation, opt-out, closure');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
