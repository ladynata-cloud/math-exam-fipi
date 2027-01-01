// Regenerate the static fallback after editing the lesson definitions with
// node scripts/verify-4beat.mjs --build. Normal verification is read-only.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {routes, canonical, legacy, grade, norm} from '../ege-baza/discovery/catalog.mjs';
import {visual, labControls} from '../ege-baza/discovery/svg-micro-labs.mjs';
import {lessons} from '../ege-baza/discovery/lessons.mjs';

const options = new Set(process.argv.slice(2));
const require = createRequire(import.meta.url);
const QR = require('../learning/qr.js');
const positions = Object.keys(routes).map(Number);
const course = readFileSync(new URL('../ege-baza/index.html',import.meta.url),'utf8');
const base = new URL('../ege-baza/discovery/', import.meta.url);

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
function page(n, l) {
  const url = canonical(n);
  const schema = {'@context':'https://schema.org','@graph':[
    {'@type':'LearningResource',name:l.title,description:l.idea,url, inLanguage:'ru',
      learningResourceType:'Интерактивная задача', educationalLevel:'10–11 классы'},
    {'@type':'BreadcrumbList',itemListElement:[
      ['MathExam','https://mathexam.space/'],['Базовый ЕГЭ','https://mathexam.space/ege-baza/'],[l.title,url]
    ].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))}
  ]};
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${l.title} · ЕГЭ База №${n} · MathExam</title>
<meta name="description" content="${l.idea}">
<link rel="canonical" href="${url}">
<link rel="preload" href="../lesson-4beat.css" as="style">
<style>
body {color:#153f3f;background:#f5f3ec;margin:clamp(8px,4vw,48px) 8px;font:17px/1.5 system-ui,sans-serif}
main {max-width:730px;margin:auto} a {color:#116251}
</style>
<script type="application/ld+json">${JSON.stringify(schema)}</script>
<script defer src="/learning/qr.js"></script>
<script defer src="/ege-baza/progress.js"></script>
<script defer src="/ege-baza/kim/sheet.js"></script>
<script type="module" src="../launch.mjs"></script>
<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script>
<script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>
<script defer src="/ege-baza/practice-nav.js"></script>
</head>
<body>
<main id="lesson-4beat-root" data-lesson="${n}">
  <a href="/ege-baza/">← Базовый ЕГЭ</a>
  <h1>${l.title}</h1>
  <section><h2>Вопрос</h2><p>${escape(l.question)}</p>
    <p>${l.bets.map(v=>escape(l.unit ? v+' '+l.unit : v)).join(' · ')}</p></section>
  <section><h2>Опыт</h2><details><summary>Проверить рассуждение</summary>
    <p>${l.idea}</p><p>${l.example}</p></details></section>
  <section><h2>Задача для самостоятельной проверки</h2><p>${escape(l.tasks[0].question)}</p>
    <details><summary>Сверить ответ</summary><p>${String(l.tasks[0].answer).replace('.',',')}</p></details></section>
  <section><h2>Вызов</h2><p>Предложите другу этот вопрос и сравните объяснения.</p>
    <a href="${legacy(n)}">Продолжить занятие в курсе</a></section>
  <noscript><p>Попробуйте решить на бумаге. Включите JavaScript, чтобы изменять рисунок и проверять ответы.</p></noscript>
</main>
</body>
</html>
`;
}

// Independent calculations guard against a wrong answer shared by the UI
// and the evaluator. In #18 the three digit orders come from three sample points.
const order = (a,exponents) => Number(exponents.map((p,i)=>[a**p,i+1])
  .sort(([a],[b])=>a-b).map(([,i])=>i).join(''));
const expected = {
  1:[Math.floor(370/34),Math.ceil(127/60),8*Math.ceil(53/8)-53],
  4:[(-6)**2+6,9*8,(25-37)/3],
  5:[34/40,68/100,80-28], 7:[-2/5,6/8,4*.75], 9:[6*5/2,28*2/8,9*4],
  11:[72/9,36/4,Math.sqrt(80/5)],12:[7*3,52/4,24*4/3],
  13:[5*Math.hypot(5,12),6*(6+10),Math.sqrt((136/8)**2-8**2)],
  14:[2.7+450/9,360/6,20*.04],15:[34800/.87,3600/.8,1500*1.2*.8],
  16:[4*7,18/3,52/4],17:[(3+Math.sqrt(9+40))/2,(11+Math.sqrt(121-72))/2,4**2-8],
  18:[order(-.25,[1,2,3,-1]),order(.8,[3,-1,1,2]),order(-5,[2,-1,3,1])],
  20:[120/(60/30+60/60),(18*2+12*3)/5,(18-2*5)/2],21:[9+6-1,8+5-1-2,11+3]
};
assert.equal(positions.length,15);
assert.deepEqual(Object.keys(lessons), Object.keys(routes));
for (const n of positions) {
  const l = lessons[n];
  assert(course.includes(legacy(n)),'Missing original destination '+n);
  assert(course.includes('discovery/'+n+'/'),'Missing interactive lesson '+n);
  assert.equal(new Set(l.bets).size,4);
  assert(l.bets.includes(l.answer));
  assert.equal(l.tasks.length,3);
  assert.deepEqual(l.tasks.map(t=>t.answer),expected[n]);
  assert.equal(new Set(l.tasks.map(t=>t.question)).size,3);
  for (const task of l.tasks) {
    const value = String(task.answer).replace('.',',');
    assert.equal(grade(task,value).result,'correct',task.question);
    for (const trap of Object.keys(task.traps)) {
      assert.notEqual(Number(norm(trap)),task.answer,task.question);
      assert.match(grade(task,trap).result,/^trap/);
    }
    for (const input of ['','-','12,','12.']) assert.equal(grade(task,input),null);
    for (const x of [0,1,10,100,-2,1.25,999]) {
      const text = task.reverseCheck(x);
      assert(text && !/undefined|NaN|Infinity/.test(text),task.question+' reverse '+x);
    }
  }
  for (const bet of [null,...l.bets]) {
    const range = labControls(n,{bet});
    assert(range.start >= range.min && range.start <= range.max,n+' '+bet);
    for (const value of [range.min,range.start,range.max]) {
      const {svg,readout} = visual(n,{bet,value,k:2});
      assert(!/NaN|undefined|Infinity/.test(svg+readout),n+' '+value);
    }
  }
  const dir = new URL(n+'/',base), file = new URL('index.html',dir);
  if (options.has('--build')) {
    mkdirSync(dir,{recursive:true});
    writeFileSync(file,page(n,l));
  }
  const html = readFileSync(file,'utf8');
  assert.equal(html,page(n,l),'Stale fallback at '+n);
  assert.match(html,/<noscript>.+<\/noscript>/);
  const json = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.deepEqual(json['@graph'].map(o=>o['@type']),['LearningResource','BreadcrumbList']);
  assert(QR.encode(canonical(n)+'?mode=class').version <= 5);
}
console.log('Verified 15 lessons, 45 task keys, reverse checks, 15 static pages and QR capacity');
if (!options.has('--build') && !options.has('--static')) {
  const {testBrowser} = await import('../ege-baza/discovery/tests/browser.mjs');
  await testBrowser(require('playwright').chromium, lessons, positions);
}
