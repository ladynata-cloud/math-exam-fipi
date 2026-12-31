'use strict';
module.exports=function spacePractice({id,cards,art,groups,nextBook,booklet,title,chapters,example,description,intro,previous,topics,guide}){
// Keep the format example distinct from the first tangent in § 19, no. 7.
const fractionExample=id==='rotation'||id==='spheres'||id==='polyhedra'?'2/5 или 0,4':'3/4 или 0,75';
const labels=['Начало','Построение','Проверка'];
const base='/downloads/soviet-math/MathExam-'+booklet;
const num=i=>String(i+1).padStart(2,'0');
function check(){
  if(cards.length!==12||new Set(cards.map(t=>t.id)).size!==12)throw Error('Expected twelve different constructions');
  const refs=new Set();
  for(const c of cards){
    if(!/^[a-z-]+$/.test(c.id)||!Object.hasOwn(art,c.id)||!nextBook[c.id]||
       art[c.id].length!==3||c.steps.length!==3||c.tasks.length!==3||
       !/^§ \d+ · № \d+(?: \([1-9]\d*\))?, с\. \d+$/.test(c.source)||refs.has(c.source)||
       [c.title,c.lead,c.bookTask,...c.steps].some(t=>typeof t!=='string'||!t.trim()))throw Error('Invalid construction '+c.id);
    refs.add(c.source);
    for(const t of c.tasks)if(t.a===t.wrong||![t.a,t.wrong].every(v=>/^-?\d+(?:\/[1-9]\d*)?$/.test(v)))throw Error('Invalid answer '+c.id);
  }
}
check();
function related(book,lesson,escape){
  if(book!=='pogorelov-space')return '';
  return cards.filter(c=>c.prep===lesson).map(c=>`<a href="../${id}/#${c.id}">Практикум · ${escape(c.title)}</a>`).join('');
}
function keywords(c,i){
  return [title,groups[Math.floor(i/4)],topics[c.id]].join(' ');
}
function hits(escape){
  return cards.map((c,i)=>`<a class="hit"${topics?` data-topics="${escape(keywords(c,i))}"`:""} data-volume="${id}" data-source="${escape(c.source)}" href="${id}/#${c.id}"><b>Погорелов · 1982 · Практикум · ${escape(c.title)}</b><small>${escape(c.source)}</small></a>`).join('\n');
}
function render({escape,getLesson,task,page,pictureDialog,spacePractices}){
  const companions=Array.from(spacePractices,([slug,item])=>slug===id?'':`<a href="../${slug}/">${escape(item.title)}</a>`).join('');
  const units=groups.map((label,j)=>`<section class="unit">
<p class="kicker">Часть ${j+1}</p><h2>${label}</h2>
${cards.slice(j*4,j*4+4).map((c,k)=>`<a class="toc-link" href="#${c.id}" data-source="${escape(c.source)}" data-topics="${topics?escape(keywords(c,j*4+k)):label} Погорелов 1982"><span class="n">${num(j*4+k)}</span><span>${escape(c.title)}<small>${escape(c.source)}</small></span></a>`).join('\n')}</section>`).join('\n');
  const panels=cards.map((c,i)=>{
    const prev=cards[i-1],next=cards[i+1];
    const warm=getLesson('pogorelov-space',c.prep);
    const [later,why]=nextBook[c.id],follow=getLesson('skanavi',later);
    const sections=c.steps.map((text,j)=>`<section class="cut-view" id="step-${c.id}-${j+1}" aria-label="Шаг ${j+1} из 3">
<figure class="case-figure">${art[c.id][j]}<figcaption>Шаг ${j+1} · ${labels[j]} <button class="week-zoom text-button" type="button" aria-haspopup="dialog" hidden>Увеличить схему</button></figcaption></figure>
<p>${escape(text)}</p></section>`).join('\n');
    return `<article class="lesson" id="${c.id}" aria-labelledby="heading-${c.id}">
<nav class="crumbs" aria-label="Положение в практикуме"><a href="#program">← Все занятия</a><span>${num(i)} из 12 · ${groups[Math.floor(i/4)]}</span></nav>
<h2 id="heading-${c.id}" tabindex="-1">${escape(c.title)}</h2>
<p class="source">Погорелов · Геометрия · 1982 · ${escape(c.source)}</p>
<div class="study"><section class="concept"><h3>Задача из учебника</h3>
<p>${escape(c.bookTask)}</p><h3>Как выбрать способ</h3><p class="why">${escape(c.lead)}</p>
<a class="cut-prep" href="../pogorelov-space/#${c.prep}">Вспомнить · ${escape(warm.title)}</a>${previous?`<a class="cut-prep" href="../${previous[c.id].book||'cuts'}/#${previous[c.id].id}">${escape(previous[c.id].label||'Сечения')} · ${escape(previous[c.id].title)}</a>`:''}</section>
<section class="example cut-example" aria-label="Построение с решением">
<div class="cut-controls" role="group" aria-label="Шаги решения" hidden>
${labels.map((l,j)=>`<button type="button" aria-pressed="${j===0}" aria-controls="step-${c.id}-${j+1}">${j+1}. ${l}</button>`).join('\n')}
</div><div aria-live="polite">${sections}</div>
</section></div>
<section class="practice" aria-label="Практика"><div class="row"><h2>Три задачи для тебя</h2><span class="score" aria-live="polite"></span></div>
<p class="format" id="format-${c.id}" hidden>Запиши число без единиц измерения. Можно ввести дробь, например ${fractionExample}.</p>
<div class="tasks">${c.tasks.map((t,j)=>task(t,c.id,j,false)).join('\n')}</div></section>
<section class="related"><h3>Дальше по Сканави</h3><p>${escape(why)}</p>
<a href="../skanavi/#${later}">${escape(follow.title)} · ${escape(follow.source)}</a></section>
<div class="resources"><button type="button" class="print" hidden>Распечатать занятие</button>
<a href="${base}.pdf#page=${i+1}">Лист для работы · с. ${i+1} · PDF</a>
<a href="${base}-solutions.pdf#page=${i+1}">Решения · с. ${i+1} · PDF</a></div>
<nav class="pager" aria-label="Соседние занятия">
<a href="#${prev?prev.id:'program'}">← ${prev?'Занятие '+num(i-1):'Оглавление'}</a>
<a class="button" href="#${next?next.id:'program'}">${next?'Занятие '+num(i+1):'К оглавлению'} →</a></nav>
</article>`;
  });
  return page(id,`${title} · практикум по стереометрии к учебнику Погорелова 1982 года`,description,
    `<section id="program">
<div class="intro"><p class="kicker">Геометрия · 9–10 классы · Практикум</p>
<h1 tabindex="-1">${title}</h1>
<p>А. В. Погорелов. «Геометрия». М., Просвещение, 1982. ${/^\d+$/.test(chapters)?'§':'§§'} ${chapters}.</p>
<p>${intro}</p></div>
<div class="actions"><a class="button" id="start" href="#${cards[0].id}">Начать →</a><a class="secondary" href="#base">Выбрать тему</a><a href="../pogorelov-space/">К курсу стереометрии</a>${companions}</div>
<div class="resources"><a href="${base}.pdf">Листы заданий · PDF</a><a href="${base}-solutions.pdf">Решения и разбор ошибок · PDF</a></div>
<div class="overview"><div><h2>Мои результаты</h2><p class="meta">12 занятий · 36 задач</p>
<progress aria-label="Завершено занятий" max="12" value="0" hidden></progress><p id="progress" hidden></p></div>
<div hidden class="filter find-tools"><label>Тема, номер или страница
<input id="search" type="search" autocomplete="off" placeholder="Например, ${example}"></label>
<label>Показать<select id="filter-kind"><option value="all">Все занятия</option><option value="started">Начатые</option><option value="todo">Незавершённые</option><option value="repeat">На повторение</option></select></label></div></div>
<div class="review-panel" id="revisit" hidden><p role="status"></p><button type="button" id="again" class="secondary">Повторить задачи</button></div>
<div id="matches" hidden><span role="status"></span> <button class="text-button" type="button" id="clear-search">Сбросить фильтры</button></div>
<section class="stage" id="base" aria-labelledby="${id}-list"><div class="stage-heading"><h2 id="${id}-list" tabindex="-1">Выбери занятие</h2></div>
<div class="units">${units}</div></section>${guide?`
<details class="info" id="guide"><summary>${escape(guide.title)}</summary>
<p>${escape(guide.example)}</p>
<div class="segment-views">${guide.views.map((svg,i)=>`<figure>${svg}<figcaption>${escape(guide.captions[i])}</figcaption></figure>`).join('\n')}</div>
<h3>К какому разбору перейти</h3>
${guide.entries.map(([slug,explanation])=>{
  const item=cards.find(c=>c.id===slug);
  return `<p>${escape(explanation)} <a href="#${slug}">${escape(item.title)} →</a></p>`;
}).join('\n')}</details>`:''}
<section class="info"><h2>Как повторять</h2>
<p>Номер и страница относятся к задаче учебника. Её условие пересказано, а три задания после разбора составлены для MathExam. Если понадобилась подсказка, доведи решение до верного ответа. Задача попадёт в очередь на повторение. В следующий раз попробуй решить её без помощи.</p>
<p>Записи хранятся в этом браузере. Результаты практикума и основного курса учитываются отдельно.</p></section>
<noscript><p>Все шаги и решения раскрываются ниже. Для проверки ответов и сохранения результатов включи JavaScript.</p></noscript></section>
${panels.join('\n')}
${pictureDialog}`);
}
return {title,render,related,hits};
};
