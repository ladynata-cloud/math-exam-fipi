'use strict';
const cards=require('../soviet-math/courses/bridge.json');
const diagrams=require('./soviet-math-bridge-art.cjs');
const books=['larichev','larichev-ii','skanavi'];
const names=['Ларичев, часть I · 1958','Ларичев, часть II · 1953','Сканави · 1978'];
const steps=['Вспомни приём','Сделай следующий шаг','Проверь себя'];
const groups=['Степени и корни','Прогрессии и выбор','От условия к уравнению'];
const num=i=>String(i+1).padStart(2,'0');
const workbook='/downloads/soviet-math/MathExam-Bridge';
const reverse=new Map();
for(const card of cards){
  card.lessons.forEach((key,j)=>{
    const path=books[j]+'/'+key;
    if(reverse.has(path))throw Error('Ambiguous bridge link '+path);
    reverse.set(path,card);
  });
}
function related(book,key,escape){
  const card=reverse.get(book+'/'+key);
  return card?`<a href="../bridge/#${card.id}">От Ларичева к Сканави · ${escape(card.title)}</a>`:'';
}
function render({escape,getLesson,task,page,pictureDialog}){
  if(cards.length!==12||new Set(cards.map(c=>c.id)).size!==12)throw Error('Expected twelve different lessons');
  const list=cards.map(c=>{
    if(!/^[a-z-]+$/.test(c.id)||c.tasks.length!==3||c.lessons.length!==3||!Object.hasOwn(diagrams,c.id)||
       [c.title,c.lead,c.method,c.check].some(t=>typeof t!=='string'||!t.trim()))throw Error('Incomplete lesson '+c.id);
    for(const t of c.tasks)if(t.a===t.wrong||![t.a,t.wrong].every(v=>/^-?\d+(?:,\d+|\/[1-9]\d*)?$/.test(v)))throw Error('Invalid answer '+c.id);
    const refs=c.lessons.map((key,j)=>{
      const {title,source}=getLesson(books[j],key);
      if(!/№\s*[\d.]+\s*(?:,|·)\s*с\. \d+/.test(source))throw Error('Missing book reference '+key);
      return {title,source,href:'../'+books[j]+'/#'+key};
    });
    return {...c,refs};
  });
  const units=groups.map((label,j)=>`<section class="unit">
<p class="kicker">Блок ${j+1}</p><h2>${label}</h2>
${list.slice(j*4,j*4+4).map((c,k)=>{
    const refs=c.refs.map((r,i)=>({name:names[i],title:r.title,source:r.source}));
    return `<a class="toc-link" href="#${c.id}" data-source="${escape(c.title)}" data-books="${escape(JSON.stringify(refs))}"><span class="n">${num(j*4+k)}</span><span>${escape(c.title)}<small>Сканави · ${escape(c.refs[2].source.split(' · ').slice(-2).join(' · '))}</small></span></a>`;
  }).join('\n')}</section>`).join('\n');
  const panels=list.map((c,i)=>{
    const prev=list[i-1],next=list[i+1];
    const tasks=c.tasks.map((t,j)=>{
      const r=c.refs[j];
      const ref=`<div class="bridge-ref"><a href="${r.href}">${names[j]} · ${escape(r.title)}</a><br>${escape(r.source)}</div>`;
      return task(t,c.id,j,false,steps[j],ref);
    }).join('\n');
    return `<article class="lesson" id="${c.id}" aria-labelledby="heading-${c.id}">
<nav class="crumbs" aria-label="Практикум"><a href="#program">← Оглавление</a><span>Занятие ${num(i)} из 12 · ${groups[Math.floor(i/4)]}</span></nav>
<h2 id="heading-${c.id}" tabindex="-1">${escape(c.title)}</h2>
<p class="source">От Ларичева к Сканави · ${escape(c.refs[2].source)}</p>
<div class="study"><section class="concept"><p class="kicker">Как выбрать способ</p><p>${escape(c.lead)}</p>
<figure class="case-figure">${diagrams[c.id]}<figcaption>Схема к примеру · <button class="week-zoom text-button" type="button" aria-haspopup="dialog" hidden>Увеличить схему</button></figcaption></figure></section>
<section class="example"><p class="kicker">Пример с решением</p><p>${escape(c.method)}</p>
<p class="why">${escape(c.check)}</p></section></div>
<section class="practice" aria-label="Задачи"><div class="row"><h2>Три задачи MathExam</h2><span class="score" aria-live="polite"></span></div>
<p class="format" id="format-${c.id}" hidden>Запиши число без единиц измерения. Принимаются точные дроби, например 7/8 или 0,875. По ссылке в каждой задаче можно повторить тему по книге.</p>
<div class="tasks">${tasks}</div></section>
<div class="resources"><button type="button" class="print" hidden>Распечатать занятие</button>
<a href="${workbook}.pdf#page=${i+1}">Лист для работы · с. ${i+1} · PDF</a>
<a href="${workbook}-solutions.pdf#page=${i+1}">Решения · с. ${i+1} · PDF</a></div>
<nav class="pager" aria-label="Соседние занятия">
<a href="#${prev?prev.id:'program'}">← ${prev?'Занятие '+num(i-1):'Оглавление'}</a>
<a class="button" href="#${next?next.id:'program'}">${next?'Занятие '+num(i+1):'К оглавлению'} →</a></nav>
</article>`;
  });
  return page('bridge','От Ларичева к Сканави · практикум по алгебре',
    'Алгебра, 8–11 классы. 12 занятий и 36 авторских задач. От простого действия к задаче вступительного уровня. Схемы, разборы ошибок и ссылки на три издания.',
    `<section id="program">
<div class="intro"><p class="kicker">Практикум по алгебре · 8–11 классы</p>
<h1 tabindex="-1">От Ларичева к Сканави</h1>
<p>Как узнать знакомый приём в трудной задаче? В каждом занятии начни с одного действия, примени его в новом условии и дойди до задачи вступительного уровня. Если приём уже знаком, попробуй сразу третью задачу.</p></div>
<div class="actions"><a class="button" id="start" href="#${list[0].id}">Начать →</a><a class="secondary" href="#base">Выбрать тему</a></div>
<div class="resources"><a href="${workbook}.pdf">Листы заданий · PDF</a><a href="${workbook}-solutions.pdf">Решения и разбор ошибок · PDF</a></div>
<div class="overview"><div><h2>Мои результаты</h2><p class="meta">12 занятий · 36 задач</p>
<progress aria-label="Завершено занятий" max="12" value="0" hidden></progress><p id="progress" hidden></p></div>
<div hidden class="filter find-tools"><label>Тема, номер или страница
<input id="search" type="search" autocomplete="off" placeholder="Например, № 6.256"></label>
<label>Показать<select id="filter-kind"><option value="all">Все занятия</option><option value="started">Начатые</option><option value="todo">Незавершённые</option><option value="repeat">На повторение</option></select></label></div></div>
<div class="review-panel" id="revisit" hidden><p role="status"></p><button type="button" id="again" class="secondary">Повторить задачи</button></div>
<div id="matches" hidden><span role="status"></span> <button class="text-button" type="button" id="clear-search">Сбросить фильтры</button></div>
<section class="stage" id="base" aria-labelledby="bridge-list"><div class="stage-heading"><h2 id="bridge-list" tabindex="-1">Выбери занятие</h2></div>
<div class="units">${units}</div></section>
<section class="info"><h2>Как работать с тремя книгами</h2>
<p>Все задачи составлены для MathExam. Номера и страницы под условиями относятся к упражнениям из книг. Открой ссылку, чтобы разобрать книжный пример и вернуться к практике.</p>
<ol>${names.map((name,i)=>`<li><a href="../${books[i]}/">${name}</a> · ${['базовые действия','сочетание нескольких приёмов','подготовка к вступительным экзаменам'][i]}</li>`).join('')}</ol>
<p>После ошибки или подсказки доведи решение до верного ответа. Задача попадёт в список для самостоятельного повторения. Результаты практикума сохраняются отдельно от книг в этом браузере.</p></section>
<noscript><p>Все задачи и решения доступны ниже. Для проверки ответов включи JavaScript.</p></noscript></section>
${panels.join('\n')}
${pictureDialog}`);
}
module.exports={related,render};
