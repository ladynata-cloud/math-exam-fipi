'use strict';
// Generate static, printable chapters from the same records used by browser tests.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../soviet-math/courses');
const base = '/soviet-math/courses/';
const series = 'Математика по советским учебникам';
const data = {};
for (const script of ['arithmetic','algebra','geometry','skanavi-1','skanavi-2','skanavi-3','checks']) {
  const file = path.join(root, script + '.js');
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {window:{sovietPaths:data}}, {filename:file});
}
const editions = {
  arithmetic: {
    label:'Арифметика', author:'Н. А. Принцев, М. И. Ягодовский', year:'1966', level:'5–6 классы',
    book:'«Арифметика». Учебник для 5–6 классов средней школы. М., Просвещение, 1966.',
    topic:'От разрядов и делимости до дробей, пропорций и процентов.',
    guide:'Начни здесь, если трудно считать без калькулятора. Сначала восстанови смысл действий, затем учись выбирать целое и сравнивать величины.',
    links:[['Оглавление','https://sheba.spb.ru/shkola/arifmetika-56-1966.htm']],
    before:['/soviet-math/#bonds','Счёт с самого начала'], next:'algebra'
  },
  algebra: {
    label:'Алгебра', author:'А. П. Киселёв', year:'1938', level:'7–9 классы',
    book:'«Алгебра». Части I и II. В 1938 году учебник утвердили в редакции А. Н. Барсукова. Пункты и страницы даны по переизданию 2006 года.',
    topic:'От буквенных выражений до систем и квадратных уравнений.',
    guide:'Попробуй записать условие с помощью букв. На каждом шаге проверяй, для каких чисел допустимо преобразование. Системы и уравнения можно повторять отдельно.',
    links:[['Часть I','https://sheba.spb.ru/shkola/algebra-kiselev1938-2006-1.htm'],['Часть II','https://sheba.spb.ru/shkola/algebra-kiselev1938-2006-2.htm']],
    before:['../arithmetic/#fraction-division','Деление дробей'], next:'geometry'
  },
  geometry: {
    label:'Геометрия', author:'А. П. Киселёв', year:'1980', level:'7–11 классы',
    book:'«Элементарная геометрия». Планиметрия и стереометрия. Книга для учителя. М., Просвещение, 1980.',
    topic:'От углов и доказательств на плоскости до объёмов тел.',
    guide:'Этот курс можно проходить параллельно с алгеброй. Перенеси рисунок в тетрадь и отметь, что дано. Каждую новую связь обоснуй свойством или теоремой.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/geometr-12-1980.htm']],
    before:['../arithmetic/#proportion','Пропорции'], next:'skanavi'
  },
  skanavi: {
    label:'Задачи Сканави', author:'Под ред. М. И. Сканави', year:'1978', level:'10–11 классы',
    book:'«Сборник конкурсных задач по математике для поступающих во втузы». 3-е изд., доп. М., Высшая школа, 1978.',
    topic:'18 номеров из 16 глав. От вычислений до экзаменационных задач.',
    guide:'Открой указанный номер и попробуй решить его в тетради. Сверь ход мысли с подсказкой к книге. Затем проверь метод на новых условиях. Для старших тем понадобятся основы тригонометрии и функций.',
    links:[['Карточка издания','https://archive.org/details/collection-of-competitive-mathematics-problems-for-applicants-to-technical-highe']],
    before:['../algebra/#quadratic','Квадратные уравнения'], next:'arithmetic'
  }
};
const ids = Object.keys(editions);
const directions = {
  arithmetic:['Натуральные числа и делимость','Части целого и дроби','Отношения и задачи на движение'],
  algebra:['Буквы, знаки и уравнения','Действия с выражениями','Функции, системы и корни'],
  geometry:['Углы и признаки равенства','Подобие, площади и окружность','Объёмы и сечения'],
  skanavi:['Преобразования и модели','Уравнения, неравенства и функции','Задачи на плоскости и в пространстве']
};
const prerequisites = {
  'geometry/similarity':['arithmetic','ratio'], 'geometry/pythagoras':['algebra','roots'],
  'geometry/areas':['arithmetic','fraction-product'], 'geometry/space':['geometry','pythagoras'],
  'algebra/model':['arithmetic','project'], 'algebra/fractions':['arithmetic','fractions'],
  'algebra/denominators':['arithmetic','fraction-sum'], 'algebra/linear':['arithmetic','proportion'],
  'skanavi/trig-equation':['skanavi','trig'], 'skanavi/mixed':['skanavi','sequence'],
  'skanavi/operations':['arithmetic','order'], 'skanavi/simplify':['algebra','factors'],
  'skanavi/mixture':['arithmetic','percent'], 'skanavi/equations':['algebra','quadratic'],
  'skanavi/inequalities':['algebra','inequalities'], 'skanavi/analysis':['algebra','linear'],
  'skanavi/plane':['geometry','similarity'], 'skanavi/polygons':['geometry','areas'],
  'skanavi/solid':['geometry','prism'], 'skanavi/section':['geometry','space'],
  'skanavi/trig-geometry':['geometry','triangle'], 'skanavi/vectors':['geometry','pythagoras']
};
const number = n => String(n).padStart(2,'0');
function escape(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function page(id,title,description,body) {
  const url = 'https://mathexam.space' + base + (id ? id+'/' : '');
  const prefix = id ? '../' : './';
  return `<!doctype html>
<!-- Generated by node tools/soviet-math-books.cjs -->
<html lang="ru"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | MathExam</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title} | MathExam">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="MathExam">
<meta property="og:locale" content="ru_RU">
<meta name="theme-color" content="#fbf8ef">
<link rel="stylesheet" href="${prefix}books.css">
<script defer src="${prefix}practice.js"></script>
<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script>
<script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>
</head><body data-course="${id}">
<a class="skip" href="#main">Перейти к содержанию</a>
<header class="bar"><div class="wrap"><a class="brand" data-mathexam-home-link target="_self" href="/"><b aria-hidden="true">∑</b> MathExam</a>
<nav aria-label="Разделы сайта"><a href="/courses/">Все курсы</a>${id?'<a href="../">Четыре книги</a>':'<a href="/soviet-math/">Тренажёры</a>'}</nav></div></header>
<main class="wrap" id="main">
<p id="storage" role="status" hidden></p>
${body}
</main>
<footer class="wrap"><a href="/courses/">Каталог MathExam</a><a href="/soviet-math/">60 тренажёров по арифметике</a></footer>
</body></html>
`;
}
// Original graphic bookplates, not facsimiles.
function cover(id,i) {
  const plates = [
    '<circle cx="60" cy="54" r="38"/><path d="M60 16V92M22 54H98M33 27L87 81M33 81L87 27"/><path fill="currentColor" d="M60 54V16A38 38 0 0 1 87 81Z"/>',
    '<path d="M16 76H106L100 72M60 96V10L56 16M60 10L64 16M106 76L100 80"/><path stroke-width="3" d="M18 15Q60 169 102 15"/><circle cx="60" cy="92" r="3" fill="currentColor"/>',
    '<circle cx="60" cy="53" r="42"/><path d="M60 11L24 74H96ZM60 11V74M60 67H67V74M24 74L96 32M96 74L24 32"/><circle cx="60" cy="53" r="3" fill="currentColor"/>',
    '<path d="M14 88V18H106V88H34V35H86V70H53V53H70M14 53H34M60 18V35M86 53H106M60 70V88" stroke-width="5"/>'
  ];
  return `<div class="cover ${id}" aria-hidden="true"><div><small>ТОМ ${['I','II','III','IV'][i]}</small><svg viewBox="0 0 120 108" stroke="currentColor" fill="none" stroke-width="1.7">${plates[i]}</svg><b>${editions[id].year}</b></div></div>`;
}
function shelf() {
  return page('',series+' · четыре курса',
    'Арифметика Принцева и Ягодовского, алгебра и геометрия Киселёва, сборник Сканави. 72 урока для 5–11 классов с примерами, задачами и проверочными работами.',
    `<section class="intro"><div><p class="kicker">Библиотека MathExam &nbsp; / &nbsp; 5–11 классы</p>
<h1>Математика по советским учебникам</h1>
<p>Начни с арифметики. Алгебру и геометрию можно изучать параллельно, а затем перейти к задачам Сканави.</p></div>
<a id="resume" class="button" hidden></a></section>
<section class="shelf" aria-label="Выбор учебника">
${ids.map((id,i)=>{
    const e=editions[id];
    return `<a href="${id}/" class="volume" data-book="${id}">
<div class="plate">${cover(id,i)}</div>
<div class="caption"><p class="kicker">${e.level} · 18 уроков</p><h2>${e.label}</h2>
<p class="author">${e.author}</p><p>${e.topic}</p>
<span class="open">К оглавлению <span aria-hidden="true">→</span></span>
<span class="tally" hidden></span></div></a>`;
  }).join('\n')}
</section>
<section class="info" id="offline"><h2>Для печати и занятий без интернета</h2>
<p>В комплекте четыре интерактивных курса и три PDF. В книге занятий собраны 72 урока с решениями. В учебном плане можно отмечать пройденные темы. В отдельной тетради — 12 проверочных работ и ответы.</p>
<div class="resources"><a class="button" href="/downloads/soviet-math/MathExam-offline.zip" download>Скачать комплект · ZIP, 1,3 МБ</a><span>Распакуй архив и открой <b>index.html</b>.</span></div>
</section>
<aside class="info"><h2>Как работать с книгой</h2>
<p>В оглавлении каждого курса есть указатели на конкретное издание. Найди параграф или номер, прочитай задание и запиши решение в тетради. Объяснения и тренировочные задачи подготовлены для MathExam. Их можно проходить и без книги.</p>
<p>В каждом курсе три части по шесть уроков. В конце каждой части — проверочная работа. Прогресс сохраняется в этом браузере.</p>
<details><summary>Какие издания выбраны</summary><ol>${ids.map(id=>`<li><a href="${id}/">${editions[id].author}</a>. ${editions[id].book}</li>`).join('')}</ol></details></aside>`);
}
function task(item,lesson,index,review) {
  const {q,a,hint,wrong,feedback,solution}=item;
  for(const value of [q,a,hint,wrong,feedback,solution]) {
    if(typeof value!=='string' || !value.trim()) throw Error(lesson+' / '+index+' missing content');
  }
  const id = lesson+'-'+index;
  const label = review ? 'Задача '+(index+1) : ['Потренируйся','Реши самостоятельно','Примени в новой ситуации'][index];
  return `<section class="task" data-key="${id}" data-answer="${escape(a)}" data-wrong="${escape(wrong)}">
<h3><span>${index+1}</span> ${label}</h3>
<p id="q-${id}">${escape(q)}</p>
<form hidden><label for="a-${id}">Ответ</label>
<div class="input-row"><input id="a-${id}" type="text" maxlength="48" autocomplete="off" spellcheck="false" aria-describedby="q-${id} format-${lesson} f-${id}"><button class="button">Проверить</button></div></form>
<p class="feedback" role="status" id="f-${id}"></p>
<p class="specific" hidden>${escape(feedback)}</p>
<details class="hint"><summary>Подсказка</summary><p>${escape(hint)}</p></details>
<details class="answer"><summary>Разбор решения</summary><p>${escape(solution)}</p></details>
${review?`<a class="repeat" href="#${item.retry}">Повторить тему →</a>`:''}
</section>`;
}
function lessonPanel(id,l,i,panels) {
  const e = editions[id];
  const review = !!l.review;
  const next = panels[i+1], back=panels[i-1];
  const more = prerequisites[id+'/'+l.id];
  const repeat = more && data[more[0]].find(item=>item.id===more[1]);
  const before = more ? `<a href="../${more[0]}/#${repeat.id}">Вспомнить · ${repeat.title}</a>` : '';
  const source = review ? 'Авторская работа MathExam · '+l.unit : escape(l.source);
  return `<article class="lesson" id="${l.id}" aria-labelledby="heading-${l.id}">
<nav class="crumbs" aria-label="Навигация по книге"><a href="#program">← Оглавление</a><span>${e.label} &nbsp; / &nbsp; ${l.position}</span></nav>
<h2 id="heading-${l.id}" tabindex="-1">${escape(l.title)}</h2>
<p class="source">${source}</p>
${review ? `<p>Реши три задачи в тетради. Подсказки и разборы отмечаются отдельно. После проверки можно вернуться к нужному уроку.</p>` :
`<div class="study">
<section class="concept">
<p class="kicker">Главная мысль</p><p>${escape(l.theory)}</p>
${l.bookTask?`<details class="book-task"><summary>Как подойти к задаче из книги</summary><p>${escape(l.bookTask)}</p></details>`:''}
${l.diagram?`<figure>${l.diagram}<figcaption>К примеру · схема</figcaption></figure>`:''}
</section>
<section class="example"><p class="kicker">Пример с решением</p>
<p><strong>${escape(l.example)}</strong></p>
<ol>${l.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>
<p class="why">${escape(l.why)}</p></section>
</div>`}
<section class="practice" aria-label="Задачи">
<div class="row"><h2>${review?'Проверочная работа':'Три задачи для тебя'}</h2><span class="score" aria-live="polite"></span></div>
<p class="format" id="format-${l.id}" hidden>Введи число без единиц измерения. Можно записать дробь, например 3/4, или десятичное число 0,75.</p>
<div class="tasks">${l.tasks.map((item,j)=>task(item,l.id,j,review)).join('\n')}</div>
</section>
${review?`<section class="reason"><h3>Объясни в тетради</h3><p>${escape(l.argument[0])}</p>
<details><summary>Сравнить рассуждения</summary><p>${escape(l.argument[1])}</p></details></section>`:''}
<div class="resources">${before}${l.drill?`<a href="/soviet-math/#${l.drill}">Дополнительный тренажёр и видео →</a>`:''}
<button type="button" class="print" hidden>Распечатать занятие</button></div>
<nav class="pager" aria-label="Соседние занятия">
<a href="#${back?back.id:'program'}">← ${back?back.position:'Оглавление'}</a>
${next?`<a class="button" href="#${next.id}">${next.review?'К проверочной работе':next.position} →</a>`:
`<a class="button" href="../">К выбору книги →</a>`}</nav>
</article>`;
}
function course(id) {
  const e=editions[id];
  const panels=[],units=[];
  if(data[id].length!==18)throw Error(id+' needs 18 lessons');
  for(let i=0;i<3;i++){
    const group=data[id].slice(6*i,6*i+6).map((l,j)=>({...l,position:'Урок '+(6*i+j+1), num:number(6*i+j+1)}));
    const unit=group[0].unit;
    if(group.some(l=>!l.source||!l.theory||!l.example||!l.why||l.tasks.length!==3||l.steps.length<2||l.unit!==unit))throw Error('Check unit '+unit);
    const test={id:'check-'+(i+1),review:true,unit,position:'Проверочная '+(i+1),title:directions[id][i],argument:data.arguments[id][i],tasks:data.checks[id][i]};
    if(test.tasks.some(t=>!group.find(l=>l.id===t.retry)))throw Error('Missing return link for '+unit);
    group.push(test);
    panels.push(...group);
    units.push(`<section class="unit">
<p class="kicker">Часть ${i+1}</p><h2>${escape(unit)}</h2>
${group.map(l=>`<a class="toc-link${l.review?' review':''}" href="#${l.id}"><span class="n">${l.num||'✎'}</span><span>${l.review?l.position:escape(l.title)}<small>${l.review?escape(l.title):escape(l.source)}</small></span></a>`).join('\n')}
</section>`);
  }
  const title = id==='skanavi'?'Сканави · курс к сборнику конкурсных задач 1978 года':e.label+' · '+e.author+' · курс к учебнику';
  const desc = `${e.level}. ${e.topic} 18 уроков с разбором примеров, самостоятельными задачами и проверочными работами.`;
  return page(id,title,desc,`<section id="program">
<div class="book-intro">${cover(id,ids.indexOf(id))}<div>
<p class="kicker">${e.level} &nbsp; / &nbsp; ${e.author}</p>
<h1 tabindex="-1">${e.label}</h1>
<p class="edition">${e.book}</p><p>${e.guide}</p>
<div class="actions"><a class="button" id="start" href="#${panels[0].id}">Начать курс →</a>
${e.links.map(([title,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`).join('')}</div></div></div>
<div class="overview"><div><h2>Программа курса</h2>
<p class="meta">18 уроков · 3 проверочные работы</p><p id="progress" hidden></p></div>
<label hidden class="filter">Найти по теме, ${id==='skanavi'?'номеру задачи':'разделу'} или странице
<input id="search" type="search" autocomplete="off" placeholder="${id==='skanavi'?'Например, 1.001':'Название или число'}"></label></div>
<p id="matches" role="status" hidden></p>
<div class="units">${units.join('\n')}</div>
<aside class="info"><h2>Как заниматься</h2><p>Курс охватывает выбранные разделы книги. Ссылки на главы и страницы относятся к указанному изданию. Порядок занятий подобран для постепенного усложнения. Примеры и задания для ввода ответа составлены для MathExam.</p>
<p>Урок считается пройденным, когда решены все три задачи. Отдельно отмечены решения без помощи с первой попытки. Записи хранятся в этом браузере.</p>
<div class="resources"><a href="${e.before[0]}">Повторить · ${e.before[1]}</a><a href="../${e.next}/">${id==='skanavi'?'К основам':'Следующий курс'} · ${editions[e.next].label} →</a></div></aside></section>
<noscript><p>Можно читать уроки и открывать решения для самопроверки. Для проверки ввода и сохранения прогресса включи JavaScript.</p></noscript>
${panels.map((l,i)=>lessonPanel(id,l,i,panels)).join('\n')}`);
}
if (require.main===module) for (const id of ['',...ids]) {
  const dir=path.join(root,id);
  const html=id?course(id):shelf();
  const file=path.join(dir,'index.html');
  if(process.argv.includes('--check')) {
    if(fs.readFileSync(file,'utf8')!==html)throw Error('Stale '+id+'/index.html');
  } else {
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(file,html);
  }
}
module.exports={data,editions,course,shelf};
