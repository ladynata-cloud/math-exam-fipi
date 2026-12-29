'use strict';
// The same lesson, search, repeat queue and three numerical exercises as in the books.
const {illustrate}=require('./soviet-math-mistakes-art.cjs');
const subjects={arithmetic:'Арифметика',algebra:'Алгебра',geometry:'Геометрия'};
const headings=['Найди ошибку','Исправь решение','Реши новую задачу'];
const num=i=>String(i+1).padStart(2,'0');
function validate(groups,getLesson){
  const seen=new Set();
  for(const subject of Object.keys(subjects)){
    if(groups[subject]?.length!==6)throw Error('Expected six cases for '+subject);
    for(const card of groups[subject]){
      const {id,before,lines,tasks}=card;
      if(seen.has(id)||!getLesson('skanavi',id).source.includes('№')||!/^[a-z-]+$/.test(id))throw Error('Invalid case '+id);
      seen.add(id);
      if(!/^[a-z]+\/[a-z0-9-]+$/.test(before)||before.startsWith('skanavi/')||!getLesson(...before.split('/')).source)throw Error('Preparatory lesson '+before);
      if(lines.length!==4||tasks.length!==3||[card.title,card.problem,card.bridge,...lines].some(x=>typeof x!=='string'||!x.trim()))throw Error('Incomplete case '+id);
      if(!/^[1-4]$/.test(tasks[0].a)||!/^[1-4]$/.test(tasks[0].wrong))throw Error('Line numbers '+id);
      for(const t of tasks){
        if(t.a===t.wrong||![t.a,t.wrong].every(v=>typeof v==='string'&&/^-?\d+(?:,\d+|\/[1-9]\d*)?$/.test(v)))throw Error('Invalid answers '+id);
      }
    }
  }
}
function entry(c,i,escape){
  return `<a class="toc-link" data-source="${escape(c.source)}" href="#${c.id}"><span class="n">${num(i)}</span><span>${escape(c.title)}<small>${escape(c.source)}</small></span></a>`;
}
function panel(c,i,all,{escape,getLesson,task,reference}){
  const [book,key]=c.before.split('/'), first=getLesson(book,key), last=getLesson('skanavi',c.id);
  const prev=all[i-1],next=all[i+1];
  const picture=illustrate(c);
  return `<article class="lesson" id="${c.id}" aria-labelledby="heading-${c.id}">
<nav class="crumbs" aria-label="Практикум"><a href="#program">← Оглавление</a><span>${subjects[c.subject]} · Разбор ${num(i)} из 18</span></nav>
<h2 id="heading-${c.id}" tabindex="-1">${escape(c.title)}</h2>
<p class="source">К задаче Сканави · 1978 · ${escape(last.source)}</p>
<div class="study">
<section class="concept"><p class="kicker">Задача MathExam</p><p>${escape(c.problem)}</p>${picture}</section>
<section class="example"><p class="kicker">Решение для проверки</p>
<ol>${c.lines.map(line=>`<li>${escape(line)}</li>`).join('')}</ol>
<p class="why">Проверь каждую строку по порядку. Если ошибка перешла в следующие строки, отметь только первую.</p></section>
</div>
<section class="practice" aria-label="Задания">
<div class="row"><h2>Твоя проверка</h2><span class="score" aria-live="polite"></span></div>
<p class="format" id="format-${c.id}" hidden>Введи число без единиц измерения. Подойдут и обыкновенная дробь, и десятичная с запятой.</p>
<div class="tasks">${c.tasks.map((x,j)=>task(x,c.id,j,false,headings[j],j===2?illustrate(c,true):'')).join('\n')}</div>
</section>
<section class="related"><h3>Вернись к книгам</h3>
<p><a href="../${book}/#${key}">${escape(reference(book))} · ${escape(first.title)}</a><br>${escape(first.source)}</p>
<p><a href="../skanavi/#${c.id}">Сканави · ${escape(last.title)}</a><br>${escape(last.source)}</p>
<p>${escape(c.bridge)}</p></section>
<div class="resources"><button type="button" class="print" hidden>Распечатать занятие</button>
<a href="/downloads/soviet-math/MathExam-Skanavi-practice.pdf#page=${i+3}">Лист для работы · с. ${i+3} · PDF</a></div>
<nav class="pager" aria-label="Соседние разборы">
<a href="#${prev?prev.id:'program'}">← ${prev?'Разбор '+num(i-1):'Оглавление'}</a>
<a class="button" href="#${next?next.id:'program'}">${next?'Разбор '+num(i+1):'К оглавлению'} →</a></nav>
</article>`;
}
function render(groups,helpers){
  const {page,escape,cover,editions,getLesson,pictureDialog}=helpers;
  validate(groups,getLesson);
  const list=Object.keys(subjects).flatMap(subject=>groups[subject].map(c=>({...c,subject,source:getLesson('skanavi',c.id).source})));
  const units=Object.entries(subjects).map(([key,label],i)=>`<section class="unit">
<p class="kicker">Часть ${i+1}</p><h2>${label}</h2>${list.filter(c=>c.subject===key).map((c,j)=>entry(c,6*i+j,escape)).join('\n')}</section>`);
  return page('mistakes','Найди первую ошибку · практикум к сборнику Сканави 1978 года',
    '18 разборов и 54 задания по арифметике, алгебре и геометрии. Найди неверный шаг, исправь результат и реши новую задачу. У каждого разбора есть ссылка на номер Сканави.',
    `<section id="program">
<div class="book-intro">${cover('skanavi',3)}<div>
<p class="kicker">Практикум · Сканави · 1978</p><h1 tabindex="-1">Найди первую ошибку</h1>
<p>В каждом решении четыре строки. Где впервые нарушилось рассуждение? Найди этот шаг, исправь результат и проверь себя на новой задаче.</p>
<p>Задачи составлены для MathExam. После каждого разбора можно повторить нужный приём по учебнику и перейти к номеру из сборника.</p>
<div class="actions"><a class="button" id="start" href="#${list[0].id}">Начать →</a><a class="secondary" href="#base">Выбрать тему</a><a href="../skanavi/">Курс Сканави →</a></div>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Skanavi-practice.pdf">Тетрадь · 38 страниц · PDF</a>
<span>Задания на с. 3–20, решения на с. 21–38.</span></div>
</div></div>
<div class="overview"><div><h2>Мои результаты</h2>
<p class="meta">18 разборов · 54 задания</p>
<progress aria-label="Завершено разборов" max="18" value="0" hidden></progress><p id="progress" hidden></p></div>
<div hidden class="filter find-tools"><label>Тема, номер или страница
<input id="search" type="search" autocomplete="off" placeholder="Например, № 10.192"></label>
<label>Показать<select id="filter-kind">
<option value="all">Все разборы</option><option value="started">Начатые</option><option value="todo">Незавершённые</option><option value="repeat">На повторение</option>
</select></label></div></div>
<div class="review-panel" id="revisit" hidden><p role="status"></p><button type="button" id="again" class="secondary">Повторить задачи</button></div>
<div id="matches" hidden><span role="status"></span> <button class="text-button" type="button" id="clear-search">Сбросить фильтры</button></div>
<section class="stage" id="base" aria-labelledby="practice-list">
<div class="stage-heading"><h2 id="practice-list" tabindex="-1">Выбери разбор</h2></div>
<div class="units">${units.join('\n')}</div></section>
<section class="info"><h2>Как проверить себя</h2>
<p>За каждое задание можно получить отметку о самостоятельном решении с первой попытки. Если ты ошибся или открыл подсказку, доведи решение до верного ответа. Тогда задача появится в списке для самостоятельного повторения. Результаты практикума и курса по сборнику хранятся отдельно в этом браузере.</p>
<p>${escape(editions.skanavi.book)}</p></section>
<noscript><p>Можно прочесть все условия, раскрыть подсказки и решения. Для автоматической проверки включи JavaScript.</p></noscript>
</section>
${list.map((c,i)=>panel(c,i,list,helpers)).join('\n')}
${pictureDialog}`);
}
module.exports={render,validate};
