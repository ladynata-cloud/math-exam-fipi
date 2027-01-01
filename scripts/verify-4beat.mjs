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
const base = new URL('../ege-baza/discovery/', import.meta.url);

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
</head>
<body>
<main id="lesson-4beat-root" data-lesson="${n}">
  <a href="/ege-baza/">← Базовый ЕГЭ</a>
  <h1>${l.title}</h1>
  <section><h2>Вопрос</h2><p>${l.question}</p></section>
  <section><h2>Опыт</h2><details><summary>Проверить рассуждение</summary>
    <p>${l.idea}</p><p>${l.example}</p></details></section>
  <section><h2>Задача для самостоятельной проверки</h2><p>${l.tasks[0].question}</p>
    <details><summary>Сверить ответ</summary><p>${String(l.tasks[0].answer).replace('.',',')}</p></details></section>
  <section><h2>Вызов</h2><p>Предложите другу этот вопрос и сравните объяснения.</p>
    <a href="${legacy(n)}">Продолжить занятие в курсе</a></section>
  <noscript><p>Попробуйте решить на бумаге. Включите JavaScript, чтобы изменять рисунок и проверять ответы.</p></noscript>
</main>
</body>
</html>
`;
}

assert.equal(positions.length,15);
assert.deepEqual(Object.keys(lessons), Object.keys(routes));
for (const n of positions) {
  const l = lessons[n];
  assert.equal(new Set(l.bets).size,4);
  assert(l.bets.includes(l.answer));
  assert.equal(l.tasks.length,3);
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
