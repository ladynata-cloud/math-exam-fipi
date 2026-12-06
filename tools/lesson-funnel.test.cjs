'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../assets/lesson-funnel.js'), 'utf8');
const publicLayouts = new Map(['/lessons/', '/topics/sechenie-kuba/'].map(route => {
  const html = fs.readFileSync(path.join(__dirname, '..', route.slice(1), 'index.html'), 'utf8');
  return [route, new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]))];
}));
function boot(options = {}) {
  const url = new URL(options.url || 'https://mathexam.space/lessons/');
  const anchors = publicLayouts.get(url.pathname.replace(/index\.html$/, ''));
  const listeners = {}, tags = [], calls = [];
  const stepListeners = {};
  const step = {
    addEventListener: (event, listener) => { stepListeners[event] = listener; },
    removeEventListener: (event, listener) => {
      if (stepListeners[event] === listener) delete stepListeners[event];
    }
  };
  const cards = [false, true].map(channel => ({classList: {contains: () => channel}}));
  const document = {referrer: options.referrer ?? 'https://search.example/', visibilityState: 'visible',
    head: {appendChild: tag => tags.push(tag)}, createElement: () => ({}),
    addEventListener: (event, fn) => { listeners[event] = fn; }, querySelectorAll: () => cards,
    getElementById: id => id === 'cube-first-step' ? step : anchors?.has(id) ? {} : null};
  let observed;
  const window = {location: url,
    navigator: options.navigator || {}, ym: (...args) => calls.push(args),
    IntersectionObserver: function (fn) { observed = fn; this.observe = () => {}; }};
  window.self = window; window.top = options.frame ? {} : window;
  if (options.queue) delete window.ym;
  const context = vm.createContext({window, document, URL, Set, Date});
  vm.runInContext(source, context);
  function click(href, event = {}) {
    const a = {href, closest: selector => selector === '.me-contacts' ? {} : null};
    listeners[event.type || 'click']?.({type: 'click', target: {closest: () => a}, ...event});
  }
  return {window, document, listeners, stepListeners, tags, calls, cards, click,
    goals: () => calls.filter(c => c[1] === 'reachGoal'),
    observe: entries => observed(entries), rerun: () => vm.runInContext(source, context)};
}
test('public allowlist, iframe and privacy preferences never load tracking', () => {
  for (const options of [{url:'https://example.com/lessons/'}, {url:'https://mathexam.space/learning/'},
    {frame:true}, {navigator:{doNotTrack:'1'}}, {navigator:{globalPrivacyControl:true}}]) {
    const b = boot(options); assert.equal(b.tags.length,0); assert.equal(b.calls.length,0);
  }
});
test('one counter, sanitized explicit hit, no replay or arbitrary links', () => {
  const b=boot(); b.rerun(); assert.equal(b.tags.length,1);
  assert.equal(b.calls.filter(c=>c[1]==='init').length,1);
  const init=b.calls[0][2];
  for (const flag of ['webvisor','clickmap','trackLinks','trackHash','ecommerce']) assert.equal(init[flag],false);
  assert.equal(init.defer,true); assert.equal(init.disableYtm,true);
  assert.equal(b.calls[1][2],'https://mathexam.space/lessons/');
  assert.equal(b.calls[1][3].referer,'https://search.example');
  assert(!JSON.stringify(b.calls).includes('secret'));
  assert.equal(b.goals()[0][2],'lesson_page_view');
});
test('contacts and channels remain distinct, with page and placement', () => {
  const b=boot({url:'https://mathexam.space/topics/procenty/'});
  b.click('https://t.me/ladynata3000'); b.click('https://vk.ru/ladynata3000');
  b.click('https://t.me/mathexamspace');
  b.click('https://max.ru/join/KKMgzGoEUezcYD_sJGMdvP1hcy90-3sTiZvkRk1_I3c');
  assert.deepEqual(b.goals().map(c=>[c[2],c[3].destination]),[
    ['lesson_contact_click','telegram'],['lesson_contact_click','vk'],['channel_click','telegram'],['channel_click','max']]);
  for(const c of b.goals()) {assert.equal(c[3].page,'/topics/procenty/');assert.equal(c[3].placement,'invitation');}
  b.click('https://t.me/other'); b.click('https://t.me/ladynata3000?private=secret');
  assert.equal(b.goals().length,4);
});
test('public cube topic records a sanitized visit and distinguishes the model link from lesson contacts', () => {
  const topic = 'https://mathexam.space/topics/sechenie-kuba/';
  const model = 'https://mathexam.space/trainers/discovery-workshop.html?topic=section';
  const b = boot({url: topic + 'index.html?utm_source=vk_parents&utm_content=cube#cube-first-step'});
  assert.equal(b.calls.find(c => c[1] === 'hit')[2], topic);
  assert.deepEqual(b.goals(), []);
  b.click(model + '&ref=SECRET');
  b.click('https://mathexam.space/lessons/');
  assert.deepEqual(b.goals().map(c => [c[2], c[3].destination]), [
    ['cube_model_open_click', 'section_model'], ['lesson_details_click', 'lessons']
  ]);
  assert(!JSON.stringify(b.calls).includes('SECRET'));
  b.click(model, {defaultPrevented: true});
  b.click(model.replace('mathexam.space', 'example.org'));
  b.click(model.replace('section', 'graph'));
  b.click(model + '&start=practice');
  assert.equal(b.goals().length, 2);
  const elsewhere = boot({url: 'https://mathexam.space/'});
  elsewhere.click(model);
  assert.deepEqual(elsewhere.goals(), []);
  for (const options of [{url: model}, {url: topic, frame: true},
    {url: topic, navigator: {globalPrivacyControl: true}}]) {
    const excluded = boot(options);
    assert.equal(excluded.tags.length, 0);
    assert.equal(excluded.calls.length, 0);
  }
});
test('cube first step sends only one fixed event for a pupil choice', () => {
  const b = boot({url: 'https://mathexam.space/topics/sechenie-kuba/'});
  const target = {id: 'PRIVATE-ANSWER', matches: () => true};
  b.stepListeners.change({isTrusted: false, target});
  b.stepListeners.change({isTrusted: true, target: {matches: () => false}});
  assert.equal(b.goals().length, 0);
  b.stepListeners.change({isTrusted: true, target});
  assert.equal(b.stepListeners.change, undefined);
  assert.deepEqual(b.goals().map(c => [c[2], c[3].placement, c[3].destination]), [
    ['cube_first_step', 'content', 'cube_face_pair']
  ]);
  assert(!JSON.stringify(b.calls).includes('PRIVATE-ANSWER'));
});
test('normal/middle/keyboard clicks count once; canceled/right clicks do not', () => {
  const b=boot({url:'https://mathexam.space/'});
  b.click('https://mathexam.space/lessons/');
  b.click('https://t.me/ladynata3000',{type:'auxclick',button:1});
  b.click('https://t.me/ladynata3000',{type:'auxclick',button:2});
  b.click('https://t.me/ladynata3000',{defaultPrevented:true});
  assert.equal(b.goals().length,2);
  const l=boot();l.click('https://mathexam.space/lessons/');assert.equal(l.goals().length,1);
  l.click('https://mathexam.space/lessons/#contact');assert.equal(l.goals()[1][3].destination,'contact_section');
});
test('visible cards count once per type; hidden tabs and subthreshold cards do not', () => {
  const b=boot({url:'https://mathexam.space/'});
  b.document.visibilityState='hidden';
  b.observe(b.cards.map(target=>({target,isIntersecting:true,intersectionRatio:.5})));
  assert.equal(b.goals().length,0);
  b.document.visibilityState='visible';b.listeners.visibilitychange();b.listeners.visibilitychange();
  assert.deepEqual(b.goals().map(c=>c[2]),['lesson_invitation_view','channel_invitation_view']);
  const c=boot({url:'https://mathexam.space/'});
  c.observe([{target:c.cards[0],isIntersecting:true,intersectionRatio:.1}]);assert.equal(c.goals().length,0);
});
test('blocked counter queues safely; throwing counter never cancels a link', () => {
  const b=boot({queue:true});assert.equal(b.window.ym.a.length,3);
  b.click('https://t.me/ladynata3000');assert.equal(b.window.ym.a.length,4);
  b.window.ym=()=>{throw Error('blocked');};assert.doesNotThrow(()=>b.click('https://vk.ru/ladynata3000'));
});

test('placement reports accept fixed public codes only on campaign entrances', () => {
  for (const route of ['/lessons/', '/topics/sechenie-kuba/']) {
    for (const code of ['vk_parents', 'tg_parents', 'vk_services', 'avito', 'board_1', 'board_2', 'board_3']) {
      const b = boot({url: `https://mathexam.space${route}?utm_source=${code}`});
      assert.deepEqual(b.calls.filter(c => c[1] === 'params').map(c => Object.entries(c[2])),
        [[['placement_source', code]]]);
      assert.equal(b.calls.find(c => c[1] === 'hit')[2], 'https://mathexam.space' + route);
      assert(!JSON.stringify(b.calls).includes('SECRET'));
    }
  }
  for (const route of ['/lessons/?utm_source=SECRET', '/?utm_source=vk_parents', '/lessons/']) {
    assert(!boot({url:'https://mathexam.space' + route}).calls.some(c => c[1] === 'params'));
  }
});

test('only approved page, source and variant combinations qualify a visit', () => {
  const expected = new Set([
    '/lessons/ vk_services ege_profile_a',
    '/lessons/ vk_services ege_profile_b',
    '/lessons/ vk_services oge_graph',
    '/lessons/ vk_parents ege_roots',
    '/topics/sechenie-kuba/ vk_parents cube',
  ]);
  for (const route of ['/lessons/', '/topics/sechenie-kuba/']) {
    for (const source of ['vk_services', 'vk_parents', 'tg_parents', 'avito', 'board_1', 'board_2', 'board_3']) {
      for (const variant of ['cube', 'ege_roots', 'oge_graph', 'ege_profile_a', 'ege_profile_b', 'PRIVATE-NAME']) {
        const url = new URL('https://mathexam.space' + route + 'index.html');
        url.search = new URLSearchParams({utm_source: source, utm_content: variant}).toString();
        const b = boot({url: url.href});
        b.click('https://t.me/ladynata3000');
        if (!expected.has([route, source, variant].join(' '))) {
          assert.equal(b.tags.length, 0);
          assert.deepEqual(b.calls, []);
          continue;
        }
        const fields = [['placement_source', source], ['placement_variant', variant]];
        assert.deepEqual(b.calls.filter(c => c[1] === 'params').map(c => Object.entries(c[2])), [fields]);
        assert.equal(b.calls.find(c => c[1] === 'hit')[2], 'https://mathexam.space' + route);
        assert(!JSON.stringify(b.calls).includes('PRIVATE-'));
        assert.deepEqual(Object.entries(b.goals().at(-1)[3]), [
          ['page', route], ['placement', 'invitation'], ['destination', 'telegram']
        ]);
      }
    }
  }
});

test('ambiguous tags suppress the external script and untracked entrances stay private', () => {
  for (const query of [
    'utm_source=vk_parents&utm_content=ege_roots&utm_content=PRIVATE-ANSWER',
    'utm_source=vk_parents&utm_source=PRIVATE-NAME&utm_content=ege_roots',
    'utm_source=vk_parents&utm_content=',
    'utm_source=vk_parents&utm_content=ege_roots%20PRIVATE-NAME'
  ]) {
    const b = boot({url: 'https://mathexam.space/lessons/?' + query});
    assert.equal(b.tags.length, 0);
    assert.deepEqual(b.calls, []);
  }
  for (const url of ['/lessons/?utm_content=ege_roots', '/lessons/?utm_source=PRIVATE-NAME&utm_content=ege_roots',
    '/?utm_source=vk_parents&utm_content=ege_roots', '/exam-lab/profile13.html?utm_source=vk_parents&utm_content=ege_roots']) {
    const b = boot({url: 'https://mathexam.space' + url});
    assert(!b.calls.some(c => c[1] === 'params'));
    assert(!JSON.stringify(b.calls).includes('PRIVATE-'));
  }
});

test('each published audience entry has an attributable visit only for the matching public fragment', () => {
  const sheet = fs.readFileSync(path.join(__dirname, '../docs/growth-lab/advertising-entries-2026-12-07.md'), 'utf8');
  const routes = [...sheet.matchAll(/\((https:\/\/mathexam\.space\/lessons\/\?[^)]+)\)/g)].map(match => new URL(match[1]));
  const pairs = new Set();
  for (const route of routes) {
    const source = route.searchParams.get('utm_source');
    const variant = route.searchParams.get('utm_content');
    assert.equal(route.hash, '#start-' + (variant === 'profile_vectors' ? 'profile' : variant));
    pairs.add(source + '/' + variant);
    let run = boot({url:route.href});
    assert.deepEqual(Object.entries(run.calls.find(c => c[1] === 'params')[2]),
      [['placement_source', source], ['placement_variant', variant]]);
    route.hash = 'contact';
    run = boot({url:route.href});
    assert.deepEqual(Object.entries(run.calls.find(c => c[1] === 'params')[2]), [['placement_source', source]]);
    route.hash = 'PRIVATE';
    run = boot({url:route.href});
    assert.equal(run.tags.length, 0);
    assert.deepEqual(run.calls, []);
  }
  assert.equal(pairs.size, 18);
  for (const source of ['avito', 'vk_services']) {
    assert(pairs.has(source + '/profile'));
    assert(pairs.has(source + '/profile_vectors'));
  }
});

test('the vectors creative is limited to the two December listings, without free text', () => {
  const campaign = 'https://mathexam.space/lessons/?utm_source=avito&utm_medium=listing&utm_campaign=dec7_math&utm_content=profile_vectors';
  for (const url of [campaign.replace('avito', 'vk_parents'), campaign.replace('dec7_math', 'unknown'),
    campaign.replace('listing', 'private'), campaign + '&utm_content=profile_vectors',
    campaign + '_private', campaign + '&answer=private', campaign.replace('/lessons/', '/topics/sechenie-kuba/'),
    'https://mathexam.space/lessons/?utm_source=avito&utm_content=profile_vectors']) {
    const run = boot({url: url + '#start-profile'});
    assert.equal(run.tags.length, 0);
    assert.deepEqual(run.calls, []);
  }
  const matched = boot({url: campaign + '#start-profile'});
  assert.deepEqual(matched.calls.filter(call => call[1] === 'params').map(call => Object.entries(call[2])),
    [[['placement_source','avito'], ['placement_variant','profile_vectors']]]);
  assert.equal(matched.calls.find(call => call[1] === 'hit')[2], 'https://mathexam.space/lessons/');
  const otherCard = boot({url: campaign + '#start-hard'});
  assert.deepEqual(Object.entries(otherCard.calls.find(call => call[1] === 'params')[2]), [['placement_source','avito']]);
  // A landing-card link classifies one click. It does not introduce a new
  // location from which to forward any pending study-page counters.
  const draft = boot({url: 'https://mathexam.space/lessons/#contact-vectors'});
  draft.window.sessionStorage = {getItem: () => 'queued'};
  draft.window.MathExamStudyEvents = {flush: () => assert.fail('unexpected study relay')};
  draft.tags[0].onload();
});

test('eight campaign invitations count a contact section visit and keep draft content private', () => {
  const page = 'https://mathexam.space/lessons/';
  const b = boot({url:page});
  const codes = ['school56','gaps','oge','base','profile','hard','geometry','format'];
  for (const code of codes) b.click(page + '#contact-start-' + code, {placement:'content'});
  b.click(page + '#contact-vectors', {placement:'content'});
  for (const url of [page + '#contact-start-PRIVATE', page + '#contact-start-oge-extra',
    'https://example.com/lessons/#contact-start-oge', 'mailto:nata4os@bk.ru?body=PRIVATE']) b.click(url);
  const goals = b.goals().slice(1);
  assert.equal(goals.length, codes.length + 1);
  for (const call of goals) {
    assert.equal(call[2], 'lesson_details_click');
    assert.equal(call[3].destination, 'contact_section');
  }
  assert(!JSON.stringify(b.calls).includes('PRIVATE'));
});

test('only the six named demo drafts relay study events and classify a contact visit', () => {
  const page = 'https://mathexam.space/lessons/';
  for (const code of ['balance','pythagoras','division','proportion','oge25','profile18']) {
    const href = page + '#contact-demo-' + code;
    const b = boot({url: href, referrer: 'https://mathexam.space/lessons/demos/'});
    let sent = false;
    b.window.sessionStorage = {getItem: () => 'queued'};
    b.window.MathExamStudyEvents = {flush: () => { sent = true; }};
    b.tags[0].onload();
    assert(sent, code);
    b.click(href);
    assert.equal(b.goals().at(-1)[3].destination, 'contact_section');
    assert(!JSON.stringify(b.calls).includes('contact-demo-'));
  }
  const fake = page + '#contact-demo-free-text';
  assert.deepEqual(boot({url: fake}).tags, []);
  const direct = boot({url: page});
  direct.click(fake);
  assert.equal(direct.goals().length, 1);
});

test('unsafe campaign entry never loads the real tag, including configuration before manual hit', () => {
  const campaign = 'https://mathexam.space/lessons/';
  const addresses = [
    '?note=CANARY', '?utm_source=avito&arbitrary=CANARY', '?utm_source=avito&utm_medium=CANARY',
    '?utm_source=vk_services&utm_content=oge_graph&note=CANARY', '#CANARY', '#exam-samples-CANARY',
    '?utm_source=avito&utm_medium=listing&utm_campaign=CANARY&utm_content=oge#start-oge',
    '?utm_source=avito&utm_medium=listing&utm_campaign=dec7_math&utm_content=CANARY#start-oge',
    '?utm_source=avito&utm_source=avito', '?utm_%73ource=avito', '?utm_source=avito&',
  ];
  for (const suffix of addresses) {
    for (const route of ['/lessons/', '/topics/sechenie-kuba/']) {
      const url = 'https://mathexam.space' + route + suffix;
      const run = boot({url});
      assert.equal(run.tags.length, 0, url);
      assert.deepEqual(run.calls, []);
      assert.equal(run.window.location.href, url);
    }
  }
  for (const referrer of [
    'https://search.example/results?q=CANARY', 'https://example.com/CANARY',
    'https://mathexam.space/learning/CANARY', 'https://mathexam.space/lessons/?name=CANARY',
    'https://mathexam.space/?discovery=CANARY', 'https://user:CANARY@example.com/',
    'https://mathexam.space/lessons/diagnostika/?track=CANARY', 'not-an-origin',
  ]) {
    const run = boot({url: campaign + '?utm_source=avito', referrer});
    assert.equal(run.tags.length, 0, referrer);
    assert.deepEqual(run.calls, []);
  }
  for (const referrer of [
    '', 'https://vk.com/', 'https://www.avito.ru/', 'https://mathexam.space/lessons/',
    'https://mathexam.space/?discovery=balance', 'https://mathexam.space/lessons/diagnostika/?track=school',
    'https://mathexam.space/topics/sechenie-kuba/?utm_source=vk_parents&utm_content=cube',
  ]) {
    const run = boot({url: campaign + '?utm_source=vk_services&utm_content=oge_graph#demo-graphs', referrer});
    assert.equal(run.tags.length, 1, referrer);
    assert.deepEqual(Object.entries(run.calls.find(c=>c[1]==='params')[2]),
      [['placement_source','vk_services'], ['placement_variant','oge_graph']]);
  }
});

test('FarPost attribution accepts only recognized full listing tags', () => {
  const root = 'https://mathexam.space';
  const full = 'utm_source=farpost&utm_medium=listing&utm_campaign=dec7_math&utm_content=profile';
  const tagged = boot({url: root + '/lessons/?' + full + '#start-profile'});
  assert.deepEqual(tagged.calls.filter(call => call[1] === 'params').map(call => Object.entries(call[2])), [
    [['placement_source', 'farpost'], ['placement_variant', 'profile']]
  ]);

  for (const path of [
    '/lessons/?utm_source=farpost',
    '/lessons/?utm_source=farpost&utm_content=profile',
    '/lessons/?' + full.replace('dec7_math', 'other'),
    '/lessons/?' + full.replace('profile', 'unknown'),
    '/lessons/?' + full + '&utm_source=farpost',
    '/topics/sechenie-kuba/?' + full
  ]) {
    const untracked = boot({url: root + path + '#start-profile'});
    assert.equal(untracked.tags.length, 0, path);
    assert.deepEqual(untracked.calls, [], path);
  }
});
