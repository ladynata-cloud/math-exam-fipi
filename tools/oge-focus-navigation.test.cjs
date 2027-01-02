'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const files = ['index.html', 'laboratory/index.html', 'oge/index.html',
  'trainers/oge-course/index.html', 'trainers/oge-basics/index.html', 'foundations/index.html'];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const doc = file => new JSDOM(read(file), { url: 'https://mathexam.space/' + file }).window.document;
const home = doc('index.html'), oge = doc('oge/index.html'), lab = doc('laboratory/index.html');
const legacyDivision = '/trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html';
const division = '/trainers/long-division-stepwise.html';
const cabinet = 'https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route';
// Private-lesson contact is an owner-requested service entry, not another course.
const allowedNav = new Set(['/oge/', '/trainers/', '/', '/foundations/', '/trainers/oge-course/', '/trainers/oge-basics/', '/laboratory/', '/lessons/', cabinet]);
const lessons = doc('lessons/index.html');
assert.equal(lessons.querySelector('link[rel="canonical"]').href, 'https://mathexam.space/lessons/');
assert(lessons.getElementById('contact'), 'Lesson invitation has a contact destination');
for (const href of ['https://t.me/ladynata3000', 'https://vk.ru/ladynata3000']) {
  assert(lessons.querySelector('#contact a[href="' + href + '"]'), 'Owner-supplied lesson contact: ' + href);
}

assert.match(home.title, /Тренажёры по математике.*5–11.*ОГЭ.*ЕГЭ/);
assert.equal(home.querySelectorAll('.home-directions article').length, 8);
for (const href of ['/foundations/', '/courses/', '/oge/', '/ege-baza/', '/ege-profil/', '/geometry-course/']) {
  assert(home.querySelector('.home-directions a[href="' + href + '"]'), 'General home direction: ' + href);
}
const vprEntries = [...home.querySelectorAll('.home-directions article')].filter(card => card.querySelector('h3 a[href="/vpr/"]'));
assert.equal(vprEntries.length, 1, 'One VPR direction is added alongside all prior home directions');
assert.equal(vprEntries[0].querySelector('h3').textContent.trim(), 'Подготовка к ВПР');
assert.equal(vprEntries[0].querySelectorAll('a.go[href="/vpr/"]').length, 1);
assert.equal(vprEntries[0].nextElementSibling.querySelector('h3 a.go[href="/mcko/"]').textContent.trim(), 'Подготовка к МЦКО');
assert(home.querySelector('.site-nav a[href="/trainers/"][data-home-view]'), 'General home opens the complete catalog');
assert(home.querySelector('#home-picker .picker-card'), 'General home starts with topic selection');
assert.equal(home.querySelectorAll('script[src*="oge-home"], script[src*="three.min.js"]').length, 0);
assert.equal(oge.querySelector('link[rel="canonical"]').href, 'https://mathexam.space/oge/');
assert(oge.querySelector('#oge-models canvas'), 'Models live on the OGE landing');
assert.equal(home.querySelectorAll('h1').length, 1);
// The general home retains the owner-requested grade 5–11 lesson invitation.
// The relocated OGE landing retains its independent starting routes.
const invitation = home.querySelector('.lesson-entry');
assert(invitation, 'Published lesson invitation remains on home');
// The published school home identifies grades and exams in its title and
// course links. Keep their presence mandatory together with the exact offer.
assert.match(home.title,/5–11 классы, ОГЭ и ЕГЭ/);
assert.equal(invitation.querySelector('h2').textContent.trim(),'Занятия с Натальей Михайловной');
assert.match(invitation.textContent,/Автор MathExam · 25 лет преподавания/);
for (const [url,label] of [['/oge/','ОГЭ'],['/ege-baza/','ЕГЭ'],['/ege-profil/','ЕГЭ']]) {
  const card=home.querySelector('.home-directions article a[href="'+url+'"]').closest('article');
  assert(card.textContent.includes(label),'School direction and grade-specific invitation '+url);
}
const schoolFooter = [
  ['Ученикам', ['/catalog/', '/zadaniya/', '/progress/', '/novinki/', '/praktika/', '/topics/', '/trainers/oge-basics/', '/books/', '/books/oge-links.html']],
  ['Учителям', ['/pedagogam/konstruktor/', '/pedagogam/konstruktor/#site',
    '/kollegam/', '/school-discovery/', '/school-discovery/atlas/', '/topics/metod-arzhenikova/',
    '/trainers/oge-basics/multiplication-division/arzhenikov-map.html#journey', '/laboratory/']],
  ['О школе', ['/lessons/demos/', '/partners/', '/privacy/']]
];
const groups = [...home.querySelectorAll('footer.site-footer .school-foot > div')];
assert.equal(groups.length,schoolFooter.length);
schoolFooter.forEach(([label,urls],i)=>{
  assert.equal(groups[i].querySelector('h2').textContent.trim(),label);
  assert.deepEqual([...groups[i].querySelectorAll(':scope > a[href^="/"]')].map(a=>a.getAttribute('href')),urls);
});
const editor = doc('pedagogam/konstruktor/index.html');
assert.equal(editor.querySelector('link[rel="canonical"]').href, 'https://mathexam.space/pedagogam/konstruktor/');
assert.equal(editor.querySelectorAll('section#site').length, 1, 'Teacher footer reaches the class website builder');
assert.equal(editor.querySelectorAll('section#edit').length, 1, 'The exercise editor remains available');
assert.equal(groups[0].querySelector('a[href="/books/oge-links.html"]').textContent.trim(),'Курс молодого ОГЭшника');
for (const href of ['/lessons/', '/lessons/#examples', '/lessons/#contact']) {
  assert(invitation.querySelector('a[href="' + href + '"]'), 'Lesson invitation entry: ' + href);
}
assert.doesNotMatch(oge.querySelector('main').textContent, /Атанасян|Макарычев|ДВИ|7 класс/);
const ogeEntry = oge.querySelector('.start-routes a[href="/trainers/oge-course/"]')?.closest('article');
assert(ogeEntry, 'OGE retains its own starting route');
assert.equal(ogeEntry.querySelector('h3').textContent.trim(), 'Разобраться в одной теме');
assert.doesNotMatch(ogeEntry.textContent, /ЕГЭ|Атанасян|Макарычев|ДВИ|7 класс/);
// The independent foundations course became the home entry before this UI release.
// Keep its canonical entry and the older quick-skill map separately reachable.
assert(oge.querySelector('.hero a[href="/trainers/oge-course/"]'), 'The primary invitation opens the OGE course');
for (const href of ['/trainers/oge-course/', '/trainers/oge-basics/', '/foundations/', '/oge/variants/2027/']) {
  assert(oge.querySelector('.start-routes a[href="' + href + '"]'), 'Starting route: ' + href);
}
assert.equal(oge.querySelectorAll('.start-routes article').length, 3, 'Three clear starting purposes');
assert(home.querySelector('footer a[href="/trainers/oge-basics/"]'), 'Quick-skill map remains directly reachable');
assert.equal(doc('foundations/index.html').querySelector('link[rel="canonical"]').href, 'https://mathexam.space/foundations/');
// PR #365 published the short entry across home and lab; both URLs keep the same engine.
assert(home.querySelector('main a[href="' + division + '"]'), 'Published division entry is directly reachable from home');
assert.equal(doc(division.slice(1)).querySelector('link[rel="canonical"]').href,
  'https://mathexam.space' + division);
for (const file of [division.slice(1), legacyDivision.slice(1)]) {
  assert([...doc(file).scripts].some(script => script.src && new URL(script.src).pathname ===
    '/trainers/oge-basics/multiplication-division/division-guided-core.js'),
  file + ' retains the guided division engine');
}
assert.equal(home.querySelectorAll('a[href="/laboratory/"]').length, 1);
assert(home.querySelector('footer a[href="/laboratory/"]'), 'Lab remains a discreet footer entry');
assert(!home.querySelector('main a[href="/laboratory/"]'));
assert(home.querySelector('a[href="' + cabinet + '"]'), 'The existing cabinet URL remains available');

const retained = ['/grade7/', '/geometry-course/', '/ege-baza/', '/ege-profil/', '/courses/',
  '/video-lessons/cheatsheets.html', '/oge/', '/trainers/', '/pedagogam/',
  '/trainers/trenazher-mcko-linejka-progress.html', '/trainers/teatr-formul-daily.html',
  '/trainers/algebra-7/control-work.html', '/trainers/oge-1-5-trainers/',
  division, '/trainers/arifmetika.html', '/azbuka-postroeniy-reviewed/',
  '/trainers/ege-t1-planimetry-generator.html', '/trainers/ege-profile/yashchenko-lines-1-2.html',
  '/trainers/dvi/math-18-20.html', '/articles/stroynost-kursa-geometrii/',
  '/articles/moy-vzglyad-na-geometriyu-atanasyana/', '/articles/pedagogicheskiy-webcoding/',
  '/pedagogam/kak-skachat-i-adaptirovat-trenazher/'];
for (const href of retained) assert(lab.querySelector('a[href="' + href + '"]'), 'Retained lab destination: ' + href);
assert(!lab.querySelector('meta[name="robots"][content*="noindex"]'), 'The lab remains public');

for (const file of ['index.html', 'oge/index.html', 'trainers/oge-course/index.html']) {
  const page = doc(file);
  // PR #1147 added exactly one partner link to the home footer, never to the OGE menus.
  const partnerLinks = page.querySelectorAll('.site-nav a[href="/partners/"], footer a[href="/partners/"]');
  assert.equal(partnerLinks.length, file === 'index.html' ? 1 : 0, file + ' partner navigation count');
  if (file === 'index.html') {
    assert(partnerLinks[0].matches('footer.site-footer .school-foot > div:last-child > a'), 'Partner link belongs in the home footer');
    assert.match(partnerLinks[0].textContent.trim(), /^Партнёрам(?:\s|$)/u);
    assert.equal(doc('partners/index.html').querySelector('link[rel="canonical"]').href, 'https://mathexam.space/partners/');
  }
  // Both entries belong to the general home only. Verify the exact entry and its destination.
  const publicEntries = new Set();
  for (const [url, label] of [['/novinki/', 'Новинки'], ['/praktika/', 'Практикум']]) {
    const links = page.querySelectorAll('.site-nav a[href="' + url + '"], footer a[href="' + url + '"]');
    assert.equal(links.length, file === 'index.html' ? 1 : 0, file + ' navigation count for ' + url);
    if (file === 'index.html') {
      assert(links[0].matches('footer.site-footer .school-foot > div:first-child > a'), url + ' belongs in the learner footer');
      assert.equal(links[0].textContent.trim(), label);
      assert.equal(doc(url.slice(1) + 'index.html').querySelector('link[rel="canonical"]').href,
        'https://mathexam.space' + url);
      publicEntries.add(links[0]);
    }
  }
  for (const anchor of page.querySelectorAll('.site-nav a, footer a')) {
    const href = anchor.getAttribute('href');
    if (!href.startsWith('/') && href !== cabinet) continue;
    // The teacher-material entry is already published on the general home (PR441).
    // Keep it scoped to home; OGE navigation retains its narrower allowlist.
    const permitted = file === 'index.html' ? new Set([...allowedNav, '/courses/', '/ege-baza/', '/ege-profil/', '/pedagogam/']) : allowedNav;
    if (file === 'index.html' && anchor.matches('footer.site-footer .school-foot > div > a')) {
      for(const [,urls] of schoolFooter)for(const url of urls)permitted.add(url);
    }
    if (publicEntries.has(anchor)) permitted.add(href);
    assert(permitted.has(href), file + ' has an unexpected navigation destination: ' + href);
  }
}
assert.equal(doc('trainers/oge-course/index.html').querySelector('[aria-current="page"]').getAttribute('href'), '/trainers/oge-course/');
const foundations = doc('trainers/oge-basics/index.html');
assert.match(foundations.title, /ПредОГЭ/);
// The skill map starts with its existing arithmetic route; direct division stays on home.
assert.equal(new URL(foundations.querySelector('.map-hero .btn.primary').href).pathname, '/trainers/oge-basics/arithmetic-route.html');
for (const id of ['arithmetic', 'fractions', 'negative', 'measurement', 'percentages']) {
  assert(foundations.getElementById(id), 'Foundation module remains: ' + id);
  assert(foundations.querySelector('a[href="#' + id + '"]'), 'Foundation navigation remains: ' + id);
}
assert.match(read('scripts/build-trainer-downloads.mjs'), /path\.join\(root, "laboratory", "index\.html"\)/);
assert.equal((read('laboratory/index.html').match(/<!-- home-download-article:start -->/g) || []).length, 1);
assert(!read('index.html').includes('home-download-article:start'));

// Complete Git tree supports sparse local checkouts; newly authored files are on disk.
const tracked = new Set(execFileSync('git', ['ls-tree', '-r', '--name-only', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim().split('\n'));
let links = 0;
for (const file of files) {
  const page = doc(file), ids = [...page.querySelectorAll('[id]')].map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, file + ' has duplicate IDs');
  assert.equal(page.querySelectorAll('h1').length, 1, file + ' has one page heading');
  for (const anchor of page.querySelectorAll('[href], [src]')) {
    const raw = anchor.getAttribute('href') || anchor.getAttribute('src');
    if (!raw || /^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(raw)) continue;
    if (raw.startsWith('#')) { assert(page.getElementById(decodeURIComponent(raw.slice(1))), file + ' missing anchor ' + raw); continue; }
    const url = new URL(raw, 'https://mathexam.space/' + file);
    let target = decodeURIComponent(url.pathname).slice(1);
    if (!target || target.endsWith('/')) target += 'index.html';
    assert(tracked.has(target) || fs.existsSync(path.join(root, target)), file + ' broken target ' + raw);
    links++;
  }
}
console.log('OGE_FOCUS_NAVIGATION_OK: general home and dedicated OGE routes, discreet lab, retained destinations, complete foundations, scoped navigation, ' + links + ' internal links.');
