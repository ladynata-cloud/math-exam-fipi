'use strict';
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),base=path.join(root,'stereo-course/guide');
const {examples,names,home}=require(path.join(base,'paths.js'));
const sources=['lines','space','solids'];
const units=Object.assign({},...sources.map(name=>require(path.join(base,name+'.js'))));
const asset=file=>file+'?v='+crypto.createHash('sha256').update(fs.readFileSync(path.join(base,file))).digest('hex').slice(0,12);
const {snippet}=require(path.join(root,'assets/assistant/page-rollout.json'));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const topics=Object.keys(names);
assert.deepEqual(Object.keys(units).sort(),topics.slice().sort());
function chapter(k){
  const {key,items}=units[k],question=items[0];
  const links=[examples[k].study[0],...examples[k].books.filter(x=>!x[1].includes('/shestakov-')), ...examples[k].exam.slice(0,2)];
  return `<section id="${k}"><h2>${esc(names[k])}</h2><p>${esc(question.ask)}</p>
<details><summary>Проверить рассуждение</summary><p>${esc(key)}</p><ol>${question.steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol></details>
<ul>${links.map(([label,url,task])=>`<li><a href="${esc(url)}">${esc(label)}</a> · ${esc(task)}</li>`).join('')}</ul></section>`;
}
const {enrich}=require('../sync-seo-metadata.mjs');
const source=`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Стереометрия 10–11 · чертёж, задачи по учебникам и ЕГЭ | MathExam</title>
<meta name="description" content="От чтения чертежа до углов, сечений и объёма. Вращай модель, разбирай ошибку, решай сам и выбирай примеры из своего учебника и задания ЕГЭ.">
<link rel="canonical" href="https://mathexam.space${home}">
<meta name="theme-color" content="#f8f8f3">
<link rel="stylesheet" href="../assets/task-scenes.css">
<link rel="stylesheet" href="${asset('guide.css')}">${snippet}
</head>
<body class="sg">
<a class="skip" href="#work">К заданию</a>
<header class="mast"><div class="wrap">
<a class="brand" href="/"><b aria-hidden="true">∑</b> MathExam</a>
<a class="all-courses" href="/courses/#space">Все курсы</a>
<nav id="actions" aria-label="Стереометрия"></nav>
</div></header>
<main class="wrap" id="work" tabindex="-1">
<div class="static">
<h1>Стереометрия · 10–11 классы</h1>
<p>Выбери тему, нарисуй фигуру и реши первую задачу. Для вращения модели и автоматической проверки включи JavaScript.</p>
<nav aria-label="Темы">${topics.map(k=>`<a href="#${k}">${names[k]}</a>`).join(' ')}</nav>
${topics.map(chapter).join('\n')}
</div>
</main>
<footer class="wrap"><p>Записи и ответы сохраняются в этом браузере. Текст доказательств остаётся для самопроверки.</p><a href="/courses/#space">Курсы по учебникам</a></footer>
<script src="../assets/task-scene-viewer.js"></script>
<script src="../assets/math-text.js"></script>
${['paths','practice',...sources,'guide'].map(file=>`<script src="${asset(file+'.js')}"></script>`).join('\n')}
</body>
</html>
`;
const html=enrich('/stereo-course/guide/', source).html;
const dest=path.join(base,'index.html');
if(process.argv.includes('--check'))assert(fs.readFileSync(dest,'utf8')===html,'Rebuild stereo-course/guide');
else fs.writeFileSync(dest,html);
console.log('STEREO_GUIDE_BUILD_OK',topics.length,'chapters');
