(() => {
  'use strict';
  const home = document.getElementById('vybor');
  const gallery = document.getElementById('school-discovery');
  const viewer = document.getElementById('home-viewer');
  const viewerTitle = document.getElementById('home-view-title');
  const viewerBack = document.getElementById('home-view-back');
  const viewerLink = document.getElementById('home-view-link');
  const stage = document.getElementById('home-view-stage');
  const links = Array.from(document.querySelectorAll('[data-home-view], .picker-lesson, .mx-practice'));
  let displayedLink = null;
  viewerBack.previousElementSibling.textContent = '← Все темы';
  viewerBack.previousElementSibling.setAttribute('aria-label','К выбору тренажёра');
  viewerLink.textContent = 'В новой вкладке ↗';
  viewerLink.setAttribute('aria-label','Открыть в новой вкладке');

  for (const [index, link] of links.entries()) {
    // Let the card open the complete practice with same-tab return. A saved
    // #otkryt-21 still opens its original viewer and its full-page link.
    if (link.pathname === '/trainers/oge-task6-fractions.html') continue;
    if (link.origin !== location.origin || link.hasAttribute('data-open-page')) continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      location.hash = 'otkryt-' + (index + 1);
    });
  }

  // Keep the catalogue in the document while a pupil tries an exercise.
  // Neither the search field nor a student-entered URL is added to history.
  let catalogue = null;
  let sequence = 0;
  let outline = null;
  let activity = null;
  const topicNames = {drobi:'Дроби',schet:'Вычисления',uravneniya:'Уравнения',procenty:'Проценты',geometriya:'Геометрия',ekzameny:'ОГЭ и ЕГЭ'};
  const isCatalog = link => link.pathname === '/trainers/' || link.pathname === '/trainers/index.html';
  const inShelf = () => displayedLink && isCatalog(displayedLink) && location.hash === '#otkryt-1';
  function studyURL(value) {
    try {
      const u = new URL(value, location.origin);
      const routeForVpr = u.pathname === '/trainers/vpr-math/index.html' && /^\?route=g(?:5|6|7u?|8u?|10)$/.test(u.search);
      if (u.origin !== location.origin || u.username || u.password || (u.search && !routeForVpr) ||
          !/^\/(?:trainers|topics|foundations|equations|geometry-course|grade7|school|courses|vpr|stereo-course|geometry-merzlyak|geometry-pogorelov|azbuka-postroeniy-reviewed|oge|ege-baza|ege-profil|pedagogam|widgets|learning\/grade6-percent-proportions)\//.test(u.pathname) ||
          /(?:board|api|invite|login|room|teacher|testing-hub|preview|offline|print|export)/i.test(u.pathname) ||
          !/^(?:|#[a-z0-9_-]+)$/i.test(u.hash) ||
          !/^\/[a-z0-9._/-]+$/i.test(u.pathname) ||
          !/(?:\/|\.html)$/i.test(u.pathname)) return null;
      return u.href;
    } catch (_) { return null; }
  }
  function backToCatalogue(restoreFocus) {
    if (!activity) return;
    const { frame, source, top, left } = activity;
    activity = null;
    frame.remove();
    if (!catalogue) return;
    catalogue.hidden = false;
    viewerTitle.textContent = 'Каталог тренажёров';
    viewerBack.hidden = true;
    viewerLink.href = displayedLink.href;
    if (restoreFocus) {
      try {
        catalogue.contentWindow.scrollTo({top,left,behavior:'instant'});
        source.focus({preventScroll:true});
      } catch (_) { viewerTitle.focus({preventScroll:true}); }
    }
  }
  function exerciseFrame(entry) {
    if (!catalogue || !inShelf() || activity) return;
    const url = studyURL(entry.source.href);
    if (!url || url !== entry.url) return;
    const frame = document.createElement('iframe');
    frame.title = entry.label;
    frame.src = url;
    activity = {...entry,frame};
    catalogue.hidden = true;
    viewerTitle.textContent = entry.label;
    viewerLink.href = url;
    viewerBack.hidden = false;
    viewerBack.textContent = '← К каталогу';
    viewerBack.href = '#otkryt-1';
    frame.addEventListener('load', () => {
      if (activity?.frame !== frame) return;
      try {
        const here = frame.contentWindow.location;
        if (here.origin === location.origin && ['/', '/index.html'].includes(here.pathname)) {
          location.hash = here.hash || 'vybor';
        } else if (here.origin === location.origin && isCatalog(here)) {
          returnFromActivity();
        } else {
          const link = studyURL(here.href);
          viewerLink.href = link || entry.url;
          if (link && link !== entry.url) viewerTitle.textContent = frame.contentDocument.title.split(' · ')[0] || entry.label;
        }
      } catch (_) { viewerLink.href = entry.url; }
    });
    stage.append(frame);
    viewerBack.focus({preventScroll:true});
  }
  function returnFromActivity() {
    if (!activity) return;
    const marker = window.navigation?.entries?.().find(item=>item.key === activity.sourceKey);
    if (marker && marker.url === location.href && marker.index < window.navigation.currentEntry.index) {
      window.navigation.traverseTo(marker.key).finished.catch(() => backToCatalogue(true));
    } else backToCatalogue(true);
  }
  viewerBack.addEventListener('click',event => {
    if (!activity || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    returnFromActivity();
  });
  function keepCatalogue(frame) {
    const doc = frame.contentDocument;
    if (!doc || !doc.getElementById('catalog')) return;
    catalogue = frame;
    for (const link of doc.querySelectorAll('a[href*="?start=strips"]')) {
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.append(doc.createTextNode(' ↗'));
      link.setAttribute('aria-label',link.textContent.trim().replace(/↗$/,'') + ' (откроется в новой вкладке)');
    }
    doc.addEventListener('click', event => {
      const source = event.target.closest?.('a[href]');
      if (!source || activity || !inShelf() || event.defaultPrevented || event.button ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          source.hasAttribute('download') || (source.target && source.target !== '_self')) return;
      const url = studyURL(source.href);
      if (source.origin === location.origin && (isCatalog(source) ||
          source.pathname === '/' || source.pathname === '/index.html')) return;
      if (!url) {
        // For example, fraction strips require the top-level window. Preserve
        // the open catalogue, its filters and scroll without copying a query.
        if (source.protocol === 'https:' || source.protocol === 'http:') {
          source.target = '_blank';
          source.rel = 'noopener noreferrer';
        }
        return;
      }
      event.preventDefault();
      const sourceKey = window.navigation?.currentEntry?.key || 'catalogue-' + (++sequence);
      const label = (source.closest('[data-card]')?.querySelector('h3')?.textContent ||
        source.querySelector('span')?.textContent || source.textContent).trim().slice(0,120);
      const entry = {
        source,url,label,sourceKey,top:frame.contentWindow.scrollY,left:frame.contentWindow.scrollX
      };
      outline = entry;
      if (sourceKey) {
        try {
          // One in-memory entry for Back/Forward. Never replace a lesson's own state.
          history.pushState({mxShelfFrom:sourceKey},'',location.href);
        } catch (_) { entry.sourceKey = null; }
      }
      exerciseFrame(entry);
    });
  }
  window.addEventListener('popstate',event => {
    if (!outline || !inShelf()) return;
    if (event.state?.mxShelfFrom && event.state.mxShelfFrom === outline.sourceKey) exerciseFrame(outline);
    else backToCatalogue(true);
  });

  function mount(link) {
    const topic = link.closest('.picker-topic');
    const fromGallery = gallery.contains(link);
    const title = (link.querySelector('.lesson-title') ?? link).textContent.trim();
    viewerTitle.textContent = title;
    viewerBack.hidden = !topic && !fromGallery;
    viewerBack.textContent = fromGallery ? '← К примерам' : '← ' + (topicNames[topic?.id] || 'К теме');
    viewerBack.href = '#' + (topic?.id ?? gallery.id);
    viewerLink.href = link.href;
    document.body.classList.add('home-view-open');
    viewer.hidden = false;
    if (displayedLink === link) return;
    clearShelf();
    const frame = document.createElement('iframe');
    frame.title = title;
    if (isCatalog(link)) frame.dataset.mxShelf = 'catalog';
    frame.src = link.href;
    // The site's own home links should leave the viewer, including from the catalog.
    frame.addEventListener('load', () => {
      try {
        const current = frame.contentWindow.location;
        if (isCatalog(link) && current.origin === location.origin && isCatalog(current)) keepCatalogue(frame);
        if (current.origin === location.origin && ['/', '/index.html'].includes(current.pathname)) {
          location.hash = current.hash || 'vybor';
        }
      } catch {
        // This frame followed a link to a different site. The return controls remain available.
      }
    });
    stage.replaceChildren(frame);
    displayedLink = link;
  }

  function clearShelf() {
    activity = null;
    outline = null;
    catalogue = null;
  }

  function update(moveFocus) {
    const route = /^#otkryt-(\d+)$/.exec(location.hash);
    const link = route && links[Number(route[1]) - 1];
    if (link && link.origin === location.origin) {
      // Preserve previously bookmarked picker positions for full-page lessons.
      if (link.hasAttribute('data-open-page')) {
        location.replace(link.href);
        return;
      }
      mount(link);
      if (moveFocus) viewerTitle.focus({ preventScroll: true });
      return;
    }

    clearShelf();
    viewer.hidden = true;
    document.body.classList.remove('home-view-open');
    stage.replaceChildren();
    const previous = displayedLink;
    displayedLink = null;
    if (!moveFocus) return;
    const target = document.querySelector(':target');
    const topic = target?.closest('.picker-topic');
    const section = topic ?? (target && gallery.contains(target) ? gallery : home);
    if (previous && section.contains(previous) && previous.getClientRects().length) {
      previous.focus();
    } else if (!target || target === home || topic || target === gallery) {
      section.querySelector('[tabindex="-1"]')?.focus({ preventScroll: true });
      if (section !== gallery) window.scrollTo(0, 0);
    }
  }

  window.addEventListener('hashchange', () => update(true));
  update(false);
})();

// Public home only. Keep the fixed book entry and the ten bookmarked scenes intact.
(() => {
  'use strict';
  if (window.self!==window.top || document.body.dataset.mxSchool!=='home' ||
      window.MathExamBookEdition || document.getElementById('mxq-riddle')) return;
  const original=document.querySelector('#vybor .picker-introduction > .picker-sample');
  const links=document.querySelector('.discoveries .discover-grid');
  const fold=original?.querySelector('.picker-fold');
  const summary=fold?.querySelector('#sample-action');
  const strips=original?.querySelector('.picker-strips');
  if (!original || !links || !fold || !summary || !strips || fold.open || original.contains(document.activeElement)) return;

  function dockNavigator(){
    const host=document.getElementById('maxexam-public-assistant');
    const brand=document.querySelector('header.site-header .container > a.logo');
    const shadow=host?.shadowRoot;
    if(!brand || !shadow?.querySelector('.launcher')) return;
    // On phones the fixed launcher can sit on the answer or restart button.
    const phone = window.matchMedia('(max-width:760px)');
    const style=document.createElement('style');
    style.textContent=`@media screen and (max-width:760px) {
      :host([data-small-launcher]) .launcher {position:static;display:flex;justify-content:center;
        min-height:44px;width:44px;height:44px;border-radius:50%;box-shadow:none;padding:6px}
      :host([data-small-launcher]) .launcher .launcher-label {
        position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap
      }
      .panel {bottom:12px;max-height:calc(100dvh - 24px)}
    }`;
    shadow.append(style);
    const placeHome = () => {
      const focus = shadow.activeElement;
      if (phone.matches) brand.before(host);
      else document.body.append(host);
      focus?.focus({preventScroll:true});
    };
    placeHome();
    phone.addEventListener?.('change',placeHome);
  }
  // The public navigator is a deferred script later in the document.
  if(document.getElementById('maxexam-public-assistant'))dockNavigator();
  else document.addEventListener('DOMContentLoaded',dockNavigator,{once:true});

  const firstCard=document.createElement('div');
  firstCard.className='mx-home-puzzles';
  firstCard.innerHTML=`<section class="riddle" id="mxq-riddle" aria-label="Загадки">
  <div class="between">
  <button class="plain" id="mxq-pick" aria-expanded="false" aria-controls="mxq-topicsList"></button>
  <button class="plain next" id="mxq-next">Ещё загадка <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0-1 6M20 4v6h-6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
  <div hidden id="mxq-topicsList"></div>
  <div id="mxq-play" aria-live="polite" aria-atomic="true"></div>
  <div class="between feet"><a id="mxq-practice" target="_blank" rel="noopener"></a><button class="plain" id="mxq-again">Заново</button></div>
  </section>`;
  const workshop=document.createElement('div');
  workshop.className='mx-home-puzzles';
  workshop.innerHTML=`<div class="grid">
  <article class="lab">
  <div class="eyebrow">Числа · 5–7 классы</div>
  <h3>Как собрать квадрат из нечётных чисел?</h3>
  <p class="prompt">Посчитай клетки в новом уголке. Сколько их будет в следующем?</p>
  <div class="diagram" id="mxq-squares"></div>
  <div class="readout" id="mxq-sum"></div>
  <div class="mx-corner-count" id="mxq-corner"></div>
  <label class="control">Сторона <input id="mxq-size" type="range" min="1" max="10" value="5"><output id="mxq-sizeOut" for="mxq-size">5</output></label>
  <div class="tools"><button id="mxq-grow">Ещё уголок</button><button class="plain" data-why="proof">Почему так?</button></div>
  <p id="mxq-proof" class="why" hidden></p>
  <div class="btm"><a class="foot-link" data-to="/trainers/oge-task14-progressions.html">Сравнить прогрессии</a></div>
  </article>
  <article class="lab peach">
  <div class="eyebrow">Геометрия · 8–9 классы</div>
  <h3>Что меняется, когда движется точка C?</h3>
  <p class="prompt">Перетащи C по дуге. Затем смени дугу и сравни углы.</p>
  <div class="diagram" id="mxq-circle"></div>
  <div class="readout" id="mxq-angles"></div>
  <label class="control">∠AOB <input id="mxq-alpha" type="range" min="36" max="168" step="2" value="112"><output id="mxq-alphaOut" for="mxq-alpha">112°</output></label>
  <div class="tools"><button id="mxq-moveC">Сдвинуть C</button><button class="plain" data-why="arc">Почему так?</button></div>
  <p id="mxq-arc" class="why" hidden></p>
  <div class="btm"><a class="foot-link" data-to="/trainers/oge-task16-circle.html">Углы · ОГЭ № 16</a></div>
  </article>
  <article class="lab violet">
  <div class="between"><div class="eyebrow">10–11 классы</div>
  <div class="tabs" role="group" aria-label="Тема для старших классов"><button id="mxq-toWave" aria-pressed="true">Синус</button><button id="mxq-toCube" aria-pressed="false">Куб</button></div></div>
  <div id="mxq-cubePart" hidden>
  <h3>Куда исчезнут три стороны сечения?</h3>
  <p class="prompt">Сдвинь плоскость к вершине куба. Следи за оранжевыми точками.</p>
  <div class="diagram" id="mxq-cube"></div>
  <div class="readout" id="mxq-vertices"></div>
  <label class="control">Ниже <input id="mxq-level" aria-label="Положение плоскости сечения" type="range" min="20" max="280" value="150"> Выше</label>
  <div class="tools"><button id="mxq-slice">К вершине</button><button class="plain" data-why="section">Почему так?</button></div>
  <p id="mxq-section" class="why" hidden>Каждая сторона сечения лежит на грани куба. <b>Посчитай пересечённые грани.</b> Близко к вершине их три, а в середине плоскость пересекает все шесть. Ровно посередине она проходит через середины шести рёбер.</p>
  </div>
  <div id="mxq-wavePart">
  <h3>Как окружность рисует волну?</h3>
  <p class="prompt">Какой знак у синуса в III четверти? Сделай прогноз и проверь себя.</p>
  <div class="tabs" id="mxq-guessSign" role="group" aria-label="Какой знак у синуса в III четверти?">
  <button data-sign="+">Плюс</button><button data-sign="−">Минус</button><button data-sign="0">Ноль</button></div>
  <p id="mxq-prediction" class="why" role="status" hidden></p>
  <div class="diagram" id="mxq-wave"></div>
  <div class="readout" id="mxq-sine"></div>
  <label class="control"><span id="mxq-fromDeg">0°</span><input id="mxq-turn" type="range" aria-label="Угол поворота" min="0" max="360" value="135"><span id="mxq-toDeg">360°</span></label>
  <div class="tools"><button id="mxq-spin">Пуск</button><button id="mxq-mode">В радианах</button><button class="plain" data-why="waveWhy">Почему?</button></div>
  <p id="mxq-waveWhy" class="why" hidden>Высота точки на единичной окружности с учётом знака равна синусу угла. На графике откладываем угол по горизонтали, а ту же высоту по вертикали. <b>При половине оборота высота равна нулю.</b></p>
  </div>
  <div class="btm"><a class="foot-link" id="mxq-seniorLink" data-to="/trainers/discovery-workshop.html?topic=section&amp;start=practice">Построить сечение</a></div>
  </article>
  </div>
  `;
  const $=id=>document.getElementById('mxq-'+id);
  const root=location.origin;
  workshop.querySelectorAll('a[data-to]').forEach(a=>{
    a.href=a.dataset.to;
    a.target='_blank';
    a.rel='noopener noreferrer';
  });

  // Keep the same fold and sixths exercise, including any listeners already bound by search.
  original.before(firstCard);
  // The school header moves the topic links into the first column on small screens.
  // Keep the question immediately after search, with the same reading and tab order.
  const mobile=window.matchMedia('(max-width:760px)');
  const topics=document.querySelector('#vybor .choices');
  function placeQuestion(){
    if (mobile.matches && topics && firstCard.nextElementSibling!==topics) firstCard.after(topics);
  }
  mobile.addEventListener?.('change',placeQuestion);
  placeQuestion();
  links.before(workshop);
  links.classList.add('mx-more-examples');
  const names={balance:'Весы и уравнения',pythagoras:'Почему 3² + 4² = 5²?',section3d:'Сечения куба'};
  links.querySelectorAll('a').forEach(link=>{
    const scene=new URL(link.href).searchParams.get('discovery');
    if(names[scene]) link.textContent=names[scene];
  });
  const extras=document.createElement('div');
  extras.className='mx-home-extras';
  extras.innerHTML=`<details class="mx-puzzle-guide">
  <summary>Для урока · Как отличить понимание от догадки</summary>
  <p>До нажатия попросите ученика предсказать результат и объяснить свой выбор. Затем измените одно условие на рисунке и сравните прогноз с тем, что получилось.</p>
  <p>У скидок спросите, что во второй раз принято за 100 %. На весах попросите сделать порции равными, не меняя дробей. В степенях предложите предсказать знак при смене показателя. На графике найдите исчезнувшую точку. В гонке поменяйте старт.</p>
  <p><a class="mxq-sheet" href="/school-discovery/riddles-practice.html">Самостоятельная работа · 5 задач сейчас и 5 на следующем уроке →</a></p>
  </details>`;
  links.after(extras);
  extras.prepend(fold);
  summary.textContent='Сравни полоски и покажи половину в шестых долях';
  summary.after(strips);
  const percentPractice=document.createElement('p');
  percentPractice.className='percent-practice';
  percentPractice.innerHTML=`
   <a href="/school-discovery/percent-check.html#skidki">Две скидки · Разобрать ответ</a>
   <a href="/school-discovery/percent-check.html">Через неделю · Задача про воду</a>`;
  extras.querySelector('.mx-puzzle-guide').append(percentPractice);
  const fractionLink=original.querySelector('.picker-next-demo');
  if (fractionLink) {
    const next=fold.querySelector('.mx-sixths');
    if(next) next.before(fractionLink);
    else fold.append(fractionLink);
  }
  original.remove();

  const puzzles=[
   {name:'Две скидки',href:'/trainers/oge-basics/percentages/percent-change.html',link:'Тренажёр по процентам',
   title:'Две скидки подряд. Сколько сэкономишь?',choices:['40 %','36 %','64 %'],right:1},
   {name:'Две шоколадки',href:'/trainers/oge-basics/fraction-meaning.html?from=chocolate',link:'Часть и целое',
   title:'У кого больше шоколада в граммах?',choices:['У Ани','У Вани','Поровну','Мало данных'],right:3},
   {name:'Минус и скобки',href:'/school/makarychev7/#lesson/p18/2',link:'Степень числа · 7 класс',
   title:'Какое число больше?',choices:['Левое','Равны','Правое'],right:2},
   {name:'Потерянный корень',href:'/trainers/oge-task9-equations.html',link:'Уравнения · ОГЭ № 9',
   title:'Все корни найдены?',choices:['Да','Нет','Не знаю'],right:1},
   {name:'Гонка чисел',href:'/trainers/oge-task14-progressions.html',link:'Прогрессии · ОГЭ № 14',
   title:'Кто впереди после шести шагов?',choices:['+10','×2','Ничья'],right:1},
  ];
  let idx=0,p=puzzles[idx];
  const area=$('play');

  function bitTitle(label){return '<h2 tabindex="-1">'+label+'</h2>'}
  function put(html,focus=true){
   area.innerHTML=html;
   if(focus){
    const el=area.querySelector('h2');
    el?.focus({preventScroll:true});
    const box=$('riddle').getBoundingClientRect();
    if(box.top<76 || box.bottom>window.innerHeight) $('riddle').scrollIntoView({block:'start'});
   }
  }
  function opts(names,key){
   return '<div class="answers'+(names.length===4?' four':'')+'">'+names.map((t,i)=>'<button data-'+key+'="'+i+'">'+t.replace('<','&lt;')+'</button>').join('')+'</div>'
  }
  function art(inside,desc,h=90){
   return `<svg viewBox="0 0 360 ${h}" class="fig" role="img" aria-label="${desc}" style="max-height:${h+2}px" xmlns="http://www.w3.org/2000/svg">${inside}</svg>`
  }
  function price(){
   const tag=(x,y,a,f,st,t)=>`<g transform="translate(${x} ${y}) rotate(${a})">
   <path d="M-42 0 -25 -22H37Q44 -22 44 -15V15Q44 22 37 22H-25Z" transform="translate(1 4)" fill="#273637" opacity=".11"/>
   <path d="M-42 0 -25 -22H37Q44 -22 44 -15V15Q44 22 37 22H-25Z" fill="${f}" stroke="${st}" stroke-width="1.7" stroke-linejoin="round"/>
   <circle cx="-27" r="3.6" stroke="${st}" stroke-width="1.5" fill="white"/><text x="7" y="7" text-anchor="middle" font-family="system-ui" font-size="20" font-weight="750" fill="${t}">−20%</text></g>`;
   return art(`<g fill="none" stroke="#317266" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
   <path d="M79 47Q104 25 120 40l-2 -9m2 9 -9 2M216 49Q238 28 252 44l-2 -9m2 9 -10 1"/>
   <path d="M12 22l4 7M24 18l-1 8M4 32l7 3M341 24l6 -8M348 32l9 -3"/></g>
   <text x="43" y="57" font-size="29" font-family="Georgia,serif" font-weight="bold" text-anchor="middle" fill="#0e393c">100 ₽</text>
   <path d="M7 65q38 -5 66 -2" fill="none" stroke="#de883a" stroke-width="3" stroke-linecap="round"/>
   ${tag(166,43,-8,'#ffbe63','#9b551d','#52280d')}${tag(301,45,8,'#087365','#074d47','#ffffff')}`,'Цена 100 рублей. Сначала скидка 20 процентов, потом ещё 20 процентов от новой цены.',86)
  }
  function chocolates(){
   const bar=(x,angle,paper,ink,label,portion)=>`<g transform="translate(${x},39) rotate(${angle})">
   <rect x="-68" y="-24" width="88" height="48" rx="6" fill="#6c402e" stroke="#573120" stroke-width="2"/>
   ${[0,1,2,3,4,5].map(i=>`<rect x="${-65+i%3*24}" y="${-21+Math.floor(i/3)*23}" width="21" height="19" rx="3" fill="#a36242" stroke="#844328" stroke-width="1.5"/><path d="M${-62+i%3*24} ${-11+Math.floor(i/3)*23}v-7h14" fill="none" stroke="#d38e64" stroke-width="2"/>`).join('')}
   <path d="M-27 -26H71L67 -18 71 -10 67 -2 71 6 67 15 71 26H-27Z" fill="${paper}" stroke="${ink}" stroke-width="1.7"/><path d="M59 -21V21" stroke="${ink}" stroke-dasharray="3 3"/>
   <g font-family="Georgia,serif" fill="${ink}" font-size="21" font-weight="bold" text-anchor="middle"><text x="14" y="-4">${portion}</text>
   <path d="M2 0h24" stroke="${ink}" stroke-width="1.9"/><text x="14" y="19">${2*portion}</text></g></g>
   <text x="${x}" y="92" font-size="16" font-weight="620" fill="#143c3d" text-anchor="middle">${label}</text>`;
   return art(bar(86,-5,'#ffcc83','#70401e','Аня',1)+bar(273,5,'#dcd3ff','#503581','Ваня',2),'Ане половина одной плитки. Ване две четверти другой. Массы плиток неизвестны.',98)
  }
  function menu(open){
   $('pick').setAttribute('aria-expanded',String(open));$('topicsList').hidden=!open;
   if(open)$('topicsList').querySelector('[aria-current=true]').focus({preventScroll:true});
  }
  $('pick').onclick=()=>menu($('topicsList').hidden);
  document.addEventListener('click',e=>{if(!$('topicsList').hidden&&!e.target.closest('#mxq-pick,#mxq-topicsList'))menu(false)});
  firstCard.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('topicsList').hidden){menu(false);$('pick').focus()}});
  $('topicsList').onclick=e=>{const b=e.target.closest('[data-index]');if(b)start(+b.dataset.index)};
  $('next').onclick=()=>start((idx+1)%puzzles.length);
  $('again').onclick=()=>start(idx);
  function start(i,focus=true){
   idx=i;p=puzzles[i];menu(false);
   $('topicsList').innerHTML=puzzles.map((v,j)=>`<button data-index="${j}" aria-current="${j===i}">${j+1}. ${v.name}</button>`).join('');
   $('pick').innerHTML=`Загадка ${i+1} из ${puzzles.length} <span aria-hidden="true">▾</span>`;
   $('practice').href=root+p.href;$('practice').textContent=p.link;
   $('again').hidden=true;
   let content;
   if(i===0)content=price();
   if(i===1)content='<p>Каждый взял часть своей плитки.</p>'+chocolates();
   if(i===2)content=signTeaser();
   if(i===3)content=rootTeaser();
   if(i===4)content=raceTeaser();
   put(bitTitle(p.title)+content+opts(p.choices,'try'),focus)
  }
  // Each coin is one rouble. Remove two full columns, then two rows of the eight left.
  function wallet(guess){
   const dots=[];
   for(let row=0;row<10;row++)for(let col=0;col<10;col++){
    const batch=col>=8?1:row>=8?2:0, x=20+12*col, y=59+12*row;
    const k=batch===1?row+10*(col-8):(row-8)*8+col;
    const toX=batch===1?212+12*(k%10):224+12*col;
    const toY=(batch===1?74:105)+12*Math.floor(k/(batch===1?10:8));
    dots.push(`<use href="#mxq-coin" x="${x}" y="${y}" class="mxq-gold" data-batch="${batch}" style="--dx:${toX-x}px;--dy:${toY-y}px;--lag:${k*16}ms"/>`);
   }
   put(bitTitle('Сколько останется в кошельке?')+`<svg id="mxq-coins" viewBox="0 0 356 184" role="img">
    <defs>
     <linearGradient id="mxq-metal" x2=".45" y2="1"><stop stop-color="#fff9bb"/><stop offset=".53" stop-color="#ffcf58"/><stop offset="1" stop-color="#ff9a20"/></linearGradient>
     <g id="mxq-coin">
     <circle r="5.3" cy=".9" fill="#ac530c"/><circle r="5.1" stroke="#ffeb96" stroke-width=".55" fill="url(#mxq-metal)"/>
     <path d="M-3.3 0Q-3.4 -3.5 .6 -3.5" fill="none" stroke="#fffce4" stroke-linecap="round" stroke-width="1.2"/>
     </g>
    </defs>
    <rect width="356" height="184" fill="#0a3638" rx="15"/>
    <path d="M11 53H137V175H11Z" fill="#04292a" stroke="#396764" stroke-dasharray="3 4" rx="7"/>
    <g font-family="system-ui,sans-serif" font-size="15" text-anchor="middle" font-weight="600">
     <text x="74" y="18" fill="#cbeede">К оплате</text>
     <text x="266" y="18" fill="#ffdf90">Сэкономили</text>
     <text x="74" y="45" font-size="27" id="mxq-pay" fill="white">100 ₽</text>
     <text x="266" y="45" font-size="27" id="mxq-save" fill="#ffd474">0 ₽</text>
    </g>
    <g stroke-linejoin="round">
    <path d="M194 70q0 -12 12 -12l102 -6q11 0 11 9v28H194Z" fill="#3e83ad" stroke="#b4daff" stroke-width="1.7"/>
    <rect x="194" y="61" width="145" height="110" rx="12" fill="#22585d" stroke="#78c5c4" stroke-width="1.6"/>
    <path d="M194 112Q267 151 339 112V159Q339 171 327 171H206Q194 171 194 159Z" fill="#11897e" stroke="#89dace" stroke-width="1.7"/>
    <path d="M201 124V157Q201 164 208 164H325Q332 164 332 157V124" stroke="#a1eade" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/>
    <path d="M251 129h30v12a15 15 0 0 1 -30 0Z" fill="#084e50" stroke="#94e7d9" stroke-width="1.5"/>
    <circle cx="266" cy="142" r="5" fill="#ffd474"/>
    </g>
    <path d="M149 111Q167 96 184 110l-8 -13m8 13-14 2" stroke="#a6e6db" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <g font-family="system-ui" text-anchor="middle" font-size="16" font-weight="700" fill="#ffdc87">
     <text x="166" y="88">−20%</text><text id="mxq-moved" x="165" y="135"></text>
    </g>
    ${dots.join('')}</svg>
    <p id="mxq-receipt" role="status"></p>
    <div class="mxq-wallet-controls"><button id="mxq-undo" aria-label="Отменить последнюю скидку">←</button>
    <button class="primary" id="mxq-cut"></button></div>`);
   const svg=$('coins'),cut=$('cut'),back=$('undo');
   let stage=0;
   const more=guess===0?'Можно ли сложить 20 % и 20 %? ':guess===2?'64 % осталось заплатить. ':'';
   function display(next){
    stage=next;
    const price=[100,80,64][stage],saved=100-price;
    svg.setAttribute('aria-label',`По рублю за монету. К оплате ${price} ₽. Сэкономили ${saved} ₽.`);
    svg.querySelectorAll('[data-batch]').forEach(c=>{
     const group=+c.dataset.batch;
     c.classList.toggle('mxq-stash',group>0&&group<=stage)
    });
    $('pay').textContent=price+' ₽';$('save').textContent=saved+' ₽';
    $('moved').textContent=['','20 ₽','16 ₽'][stage];
    $('receipt').textContent=stage===0?'Каждая монета — один рубль. Примени первую скидку.':
     stage===1?more+'В кошельке уже 20 ₽. От какой суммы возьмём вторые 20 %?':
     (guess===1?'Верно! ':'')+'Вторая скидка — 20 % от 80 ₽, то есть 16 ₽. Сэкономили 20 + 16 = 36 ₽ из 100 ₽. Это 36 %.';
    cut.textContent=['Первая скидка −20 %','Ещё скидка −20 %','↻ Повторить'][stage];
    back.disabled=stage===0;
   }
   cut.onclick=()=>display((stage+1)%3);
   back.onclick=()=>display(Math.max(0,stage-1));
   display(0);
   // Commit the original grid before the first coin flight.
   svg.getBoundingClientRect();
   display(1)
  }

  function portions(yes){
   put(bitTitle(yes?'Верно! Теперь взвесим.':'А если одна плитка тяжелее?')+`<p>Подбери массу Ваниной плитки так, чтобы порции стали равны.</p>
   <div id="mxq-chocolateScale"></div>
   <label class="control">Плитка Вани<input id="mxq-weight" type="range" min="40" max="160" step="10" value="120" aria-label="Масса целой плитки Вани в граммах"><output id="mxq-grams" for="mxq-weight"></output></label><p id="mxq-portions" class="center" role="status"></p>`);
   function draw(){
    const w=+$('weight').value,tilt=(w/2-40)*.75;
    const tray=(x,d,w,n,name,color)=>{
     const y=110+d,width=w*.79;
     const pieces=Array.from({length:n/2},(_,i)=>{
      const k=width/n;
      return `<g transform="translate(${x-width/4+i*k} ${y-33})">
       <rect x=".7" width="${k-1.4}" height="31" rx="3" fill="#70331d" stroke="#ffd093" stroke-width=".8"/>
       <path d="M3 26V4H${k-3}L${k-5} 8H5V24Z" fill="#dda169"/>
       <rect x="4" y="8" width="${Math.max(1,k-8)}" height="15" rx="1.4" fill="#a45a30"/></g>`
     }).join('');
     return `<g><path d="M${x} ${y-60}l-67 60h134Z" stroke="${color}" fill="none" stroke-width="1.5"/>
      <path d="M${x-69} ${y}h138l-10 7H${x-59}Z" fill="${color}"/>${pieces}
      <text x="${x}" y="${y-39}" fill="#fffce9" font-size="17" font-weight="bold">${w/2} г</text>
      <text x="${x}" y="${y+27}" fill="${color}" font-size="14">${name} · ${n===2?"½":"2/4"} от ${w} г</text></g>`
    };
    $('grams').textContent=w+' г';
    $('chocolateScale').innerHTML=`<svg role="img" aria-label="Аня взяла 40 г, Ваня ${w/2} г" viewBox="0 0 360 176">
     <rect width="360" height="176" rx="14" fill="#0b393a"/>
     <g font-family="system-ui" font-weight="650" text-anchor="middle">
     <path d="M180 48V145M154 149H206" stroke="#b0d9cc" stroke-width="8" stroke-linecap="round"/>
     <path d="M82 ${50-tilt}L278 ${50+tilt}" stroke="#ffce74" stroke-width="6" stroke-linecap="round"/>
     <circle cx="180" cy="50" r="10" fill="#ffce74" stroke="#724623" stroke-width="2"/>
     ${tray(82,-tilt,80,2,'Аня','#ffd48a')}${tray(278,tilt,w,4,'Ваня','#b8dcff')}
     <text x="180" y="26" fill="#fff7de" font-size="24">${w===80?'=':w>80?'&lt;':'&gt;'}</text></g></svg>`;
    $('portions').textContent=w===80?'Поровну! Половина и две четверти от 80 г — это по 40 г.':(w>80?'У Вани':'У Ани')+' на '+Math.abs(w/2-40)+' г больше.'
   }
   $('weight').oninput=draw;draw()
  }

  function rootTeaser(){
   return `<svg viewBox="0 0 360 86" role="img" aria-label="Обе части уравнения x в квадрате равно семи икс разделили на x и получили x равно семи."
    style="display:block;width:100%;max-height:99px" xmlns="http://www.w3.org/2000/svg">
    <rect width="360" height="86" rx="15" fill="#103e40"/>
    <g font-family="Georgia,serif" font-size="37" font-weight="bold" fill="#f5fff8" text-anchor="middle">
     <text x="74" y="56"><tspan fill="#79ebca">x²</tspan> = <tspan fill="#ffce75">7x</tspan></text>
     <text x="177" y="31" font-size="24">: x</text>
     <text x="274" y="56">x = 7</text>
     <text x="335" y="56" fill="#ffce75" transform="rotate(9 335 44)">?</text>
    </g>
    <path d="M145 46 Q172 42 209 46 M197 37 L210 46 196 54" fill="none" stroke="#f5fff8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M228 66q38 -4 86 0" fill="none" stroke="#ffce75" stroke-width="2.4" stroke-linecap="round"/>
   </svg>`;
  }
  function showZero(yes){
   put(bitTitle(yes?'Верно, ноль тоже корень!':'Куда исчез ноль?')+
    '<div id="mxq-rootPlot"></div><p id="mxq-rootNote" role="status"></p>'+
    '<button type="button" id="mxq-divideRoot" class="primary" aria-controls="mxq-rootPlot mxq-rootNote"></button>');
   let divided=false;
   const button=$('divideRoot');
   function draw(){
    const board='#103e40', mint='#79ebca', gold='#ffce75', white='#f5fff8';
    // A change of vertical scale keeps the surviving intersection aligned with x = 7.
    const y7=divided?7:49;
    const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="${white}" opacity=".17"/>
      <circle cx="${x}" cy="${y}" r="6" fill="${white}" stroke="${board}" stroke-width="2"/>`;
    const hole=y=>`<circle cx="52" cy="${y}" r="5.4" stroke="#ffab9d" stroke-width="2.4" fill="${board}"/>`;
    const desc=divided?'При x, не равном нулю, прямые y = x и y = 7 пересекаются при x = 7. Две пустые точки показывают, что x = 0 исключён.':
     'Парабола y = x² и прямая y = 7x пересекаются в точках (0, 0) и (7, 49).';
    $('rootPlot').innerHTML=`<svg viewBox="0 0 360 183" role="img" aria-label="${desc}" xmlns="http://www.w3.org/2000/svg"
      style="display:block;width:100%;max-height:218px">
      <rect width="360" height="183" rx="15" fill="${board}"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
       <path d="M25 30H268 M25 58H268 M25 86H268 M25 114H268 M25 156H268 M25 23V156 M79 23V156 M106 23V156 M133 23V156 M160 23V156 M187 23V156 M214 23V156 M241 23V156 M268 23V156" stroke="#518180" opacity=".34"/>
       <path d="M13 142H278l-7 -4m7 4 -7 4 M52 156V14l-4 7m4 -7 4 7" stroke="#bbd8d6" stroke-width="1.7"/>
       <path d="M52 44H241V142" stroke="${white}" stroke-width="1.45" stroke-dasharray="4 5" opacity=".74"/>
       <path d="${divided?'M25 156L268 30':'M11.5 137.5Q139.75 166 268 14'}" stroke="${mint}" stroke-width="3.6"/>
       <path d="${divided?'M38 44H269':'M25 156L268 30'}" stroke="${gold}" stroke-width="3.6"/>
      </g>
      <g font-family="system-ui,sans-serif" font-size="17" text-anchor="middle" font-weight="650" fill="${white}">
       <text x="35" y="22">y</text><text x="291" y="148">x</text>
       <text x="24" y="50">${y7}</text><text x="241" y="170">7</text>
       <text x="52" y="174" fill="${divided?'#ffab9d':white}">0</text>
       <text x="317" y="64" fill="${mint}">${divided?'y = x':'y = x²'}</text>
       <text x="317" y="92" fill="${gold}">${divided?'y = 7':'y = 7x'}</text>
       ${divided?'<text x="317" y="120" fill="#ffab9d">x ≠ 0</text>':''}
      </g>
      ${dot(241,44)}${divided?hole(44)+hole(142):dot(52,142)}
    </svg>`;
    $('rootNote').innerHTML=divided?
     'Делить на x можно только при <b>x ≠ 0</b>. Пустые кружки показывают, что ноль исключён. Остался один корень, <b>x = 7</b>.':
     'В точках пересечения обе части равны. При <b>x = 0</b> получаем 0² = 7 · 0 = 0, а при <b>x = 7</b> получаем 7² = 7 · 7 = 49.';
    button.textContent=divided?'Вернуть x² = 7x':'Разделить на x';
   }
   button.onclick=()=>{divided=!divided;draw()};
   draw();
  }

  function raceLanes(){
   const car=(paint,trim,number)=>`<svg class="mx-racer" viewBox="0 0 78 38" aria-hidden="true">
    <ellipse cx="40" cy="33" rx="36" ry="3" fill="#041721" opacity=".65"/>
    <path d="M9 20 5 8h11l3 12" fill="${trim}"/><path d="M2 6h17v4H2z" fill="${paint}"/>
    <path d="M6 26v-9l15-4 9-8h17l11 10 13 3q5 1 5 9l-4 2H7Z" fill="${paint}" stroke="#0b2636" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M25 14l7-7h5v7zm15 0V7h6l8 7z" fill="#11364b"/><path d="M42 8h4l5 5h-3z" fill="#94d5ed"/>
    <path d="M7 22h68v5H7z" fill="${trim}"/><path d="M7 17h8v3H7z" fill="#ff5956"/>
    <path d="M65 18l8 2 1 2h-7z" fill="#fffbd8"/>
    <circle cx="39" cy="22" r="7" fill="#fff"/><text x="39" y="25.5" font-size="10" font-weight="900" text-anchor="middle" fill="#143548">${number}</text>
    ${[19,60].map(x=>`<circle cx="${x}" cy="27" r="8" fill="#071d2b" stroke="#a3bac5"/><circle cx="${x}" cy="27" r="4" fill="#dbe9ed"/><circle cx="${x}" cy="27" r="2" fill="#3d566d"/>`).join('')}
   </svg>`;
   const lane=(op,id,paint,trim,n)=>`<div class="mx-lane" style="--car-color:${paint}"><b>${op}</b>
    <div class="mx-road" aria-hidden="true"><div class="bar" style="--at:1.5625%"><i></i>${car(paint,trim,n)}</div></div>
    <b id="mxq-race${id}">1</b></div>`;
   return '<div id="mxq-bars" class="mx-racetrack">'+lane('+10','A','#ffbc49','#ce4d28',1)+lane('×2','B','#57ecdf','#167bce',2)+'</div>';
  }
  function raceTeaser(){
   return '<p>Обе машины стартуют с 1. На каждом шаге первая прибавляет 10, вторая удваивает своё число.</p>'+raceLanes();
  }
  function raceExperiment(guess){
   put(bitTitle('Гонка чисел')+`<div class="mx-race-score"><b id="mxq-turnNo"></b><span id="mxq-raceGuess"></span></div>
    ${raceLanes()}
    <div class="mx-race-controls">
     <button type="button" id="mxq-raceBack" aria-label="На шаг назад">←</button>
     <button type="button" id="mxq-racePlay">Пауза</button>
     <button type="button" id="mxq-raceStep" aria-label="На шаг вперёд">→</button>
     <button type="button" id="mxq-raceStart">Старт с 2</button>
    </div><p id="mxq-lead"></p>`);
   const board=$('bars'),play=$('racePlay'),back=$('raceBack'),step=$('raceStep'),change=$('raceStart');
   const lanes=board.querySelectorAll('.bar');
   let startValue=1,turn=0,timer;
   const finish=()=>startValue===1?6:5;
   function pause(){
    clearInterval(timer); timer=null;
    play.textContent=turn===finish()?'Ещё раз':'Пуск';
   }
   function paint(){
    const a=startValue+10*turn,b=startValue*2**turn;
    $('turnNo').textContent='Шаг '+turn;
    $('raceGuess').textContent=startValue===1?'Прогноз · '+['+10','×2','ничья'][guess]:'Старт с 2';
    $('raceA').textContent=a;$('raceB').textContent=b;
    lanes[0].style.setProperty('--at',a/64*100+'%');
    lanes[1].style.setProperty('--at',b/64*100+'%');
    back.disabled=turn===0;step.disabled=turn===finish();
    if(!timer||turn===finish())pause();
    $('lead').textContent=!turn?'На старте поровну. Следи за расстоянием между машинами.':
     turn<finish()?`Впереди +10. Отрыв — ${a-b}.`:
     startValue===1?'На 5-м шаге 51 > 32. На 6-м уже 61 < 64. Удвоение вырывается вперёд!':
     'На 4-м шаге 42 > 32. На 5-м уже 52 < 64. Обгон на шаг раньше!';
   }
   function run(){
    if(turn===finish())turn=0;
    paint();play.textContent='Пауза';
    timer=setInterval(()=>{if(!board.isConnected){dispose();return}turn++;paint()},950);
   }
   function dispose(){pause();observer.disconnect();window.removeEventListener('pagehide',dispose)}
   const observer=new MutationObserver(()=>{if(!board.isConnected)dispose()});
   observer.observe($('play'),{childList:true});
   window.addEventListener('pagehide',dispose);
   play.onclick=()=>timer?pause():run();
   back.onclick=()=>{pause();turn--;paint()};
   step.onclick=()=>{pause();turn++;paint()};
   change.onclick=()=>{
    pause();startValue=3-startValue;turn=0;
    change.textContent='Старт с '+(3-startValue);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)paint();else run();
   };
   if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)paint();else run();
  }

  function signTeaser(){
    return `<div class="mx-powers"><div class="mx-power-question" role="img" aria-label="Слева минус перед квадратом трёх. Справа минус три в скобках в квадрате.">
      <span><span class="mx-negative">−</span>3²</span>
      <span class="mx-power-mystery">?<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M48 8C23-2 1 17 5 39S41 67 55 48Q68 27 48 12Q42 8 32 8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
      </svg></span>
      <span><span class="mx-grouped">(<span class="mx-negative">−</span>3)</span>²</span>
    </div></div>`;
  }

  function signExperiment(guess){
    const title = guess===2 ? 'Верно, правое число больше!' :
      guess===1 ? 'Почему числа разные?' : 'Почему справа больше?';
    const minus = '<span class="mx-negative">−</span>';
    const grouped = '<span class="mx-grouped">('+minus+'3)</span>';
    function working(power){
      const cube = power===3, exponent = cube?'³':'²';
      const product = x => Array(power).fill(x).join('<span class="mx-times">·</span>');
      const amount = cube?'27':'9';
      return `<div class="mx-power-work">
        <span>${minus}3${exponent}</span><span>=</span><span>${minus}(${product('3')})</span><span>=</span><span class="mx-power-result mx-negative">−${amount}</span>
        <span>${grouped}${exponent}</span><span>=</span><span>${product(grouped)}</span><span>=</span><span class="mx-power-result ${cube?'mx-negative':'mx-grouped'}">${cube?'−':'+'}${amount}</span>
      </div>
      <p>${cube?'Два минуса дают плюс, а третий снова меняет знак. Оба числа равны.':'Слева в квадрат возводим 3, а минус ставим потом. Справа в квадрат возводим −3.'}</p>`;
    }
    put(bitTitle(title)+`<div class="mx-power-switch" id="mxq-powers" role="group" aria-label="Выбери степень">
      <button type="button" data-power="2" aria-pressed="true">Квадрат · 2</button>
      <button type="button" data-power="3" aria-pressed="false">Куб · 3</button>
    </div><div class="mx-powers" id="mxq-powerWork">${working(2)}</div>`);
    $('powers').onclick = e=>{
      const btn = e.target.closest('button[data-power]');
      if(!btn || btn.getAttribute('aria-pressed')==='true')return;
      const power = +btn.dataset.power;
      for(const b of $('powers').children)b.setAttribute('aria-pressed',String(b===btn));
      $('play').querySelector('h2').textContent = power===3?'Три минуса дадут плюс или минус?':title;
      $('powerWork').innerHTML = working(power);
    };
  }

  area.addEventListener('click',e=>{
   const choice=e.target.closest('button[data-try]');
   if(!choice)return;
   const guess=+choice.dataset.try,yes=guess===p.right;
   $('again').hidden=false;
   if(idx===0)wallet(guess);
   if(idx===1)portions(yes);
   if(idx===2)signExperiment(guess);
   if(idx===3)showZero(yes);
   if(idx===4)raceExperiment(guess)
  });

  start(0,false);

  function cubeSVG(step) {
    // Вершины и пересечения храним в сотых, чтобы совпадения на рёбрах были точными.
    const corners = Array.from({length:8}, (_,i) => [i&1, i>>1&1, i>>2&1].map(v=>100*v));
    const cuts = new Map(), back = [], front = [], trails = [];
    const critical = step === 100 || step === 200;
    const contractingFace = step < 150 ? 100 : 0;
    const approaching = step !== 150 && step >= 100 && step <= 200;
    const a = 31*Math.PI/180, b = 20*Math.PI/180;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    function project([x,y,z]) {
      x -= 50; y -= 50; z -= 50;
      return [160 + 1.07*(ca*x-sa*y), 87 + 1.07*(sb*(sa*x+ca*y)-cb*z)];
    }
    const xy = p => project(p).map(v=>v.toFixed(2)).join(',');
    for (let i=0;i<8;i++) for (let d=0;d<3;d++) {
      const bit = 1<<d;
      if (i & bit) continue;
      const p = corners[i], q = corners[i+bit];
      (i===0 ? back : front).push('M'+xy(p)+'L'+xy(q));
      const u = step - p[0] - p[1] - p[2];
      if (u<0 || u>100) continue;
      const point = p.slice();
      point[d] = u;
      cuts.set(point.join(','),point);
      // Each pair moves on two edges toward a single vertex of the cube.
      // The six edges between levels 100 and 200 are distinct.
      if (approaching && p[0]+p[1]+p[2] === 100) {
        const target = step < 150 ? p : q;
        const start = critical ? (step < 150 ? q : p) : point;
        trails.push('M'+xy(start)+'L'+xy(target));
      }
    }
    const [cx,cy] = project([step/3,step/3,step/3]);
    const angle = p => {const [x,y]=project(p); return Math.atan2(y-cy,x-cx);};
    const points = [...cuts.values()].sort((p,q)=>angle(p)-angle(q)), n = points.length;
    const face = (ids,color,opacity) => '<polygon points="'+ids.map(i=>xy(corners[i])).join(' ')+'" fill="'+color+'" fill-opacity="'+opacity+'"/>';
    let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 174" role="img" aria-label="Сечение куба. Число вершин — '+n+'">'+
      '<ellipse cx="159" cy="156" rx="74" ry="11" fill="#514787" opacity=".06"/>'+
      '<ellipse cx="159" cy="156" rx="58" ry="7" fill="#514787" opacity=".08"/>'+
      face([4,5,7,6],'#ffffff',.78)+face([1,3,7,5],'#7054b4',.22)+face([2,3,7,6],'#a09ae3',.19)+
      '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
      '<path d="'+back.join('')+'" stroke="#24345b" stroke-width="1.45" stroke-dasharray="4 4" opacity=".62"/>'+
      '<polygon points="'+points.map(xy).join(' ')+'" fill="#ffaf39" fill-opacity=".68"/>';
    if (approaching) {
      svg += '<path d="'+trails.join('')+'" stroke="#684eb0" stroke-width="4" opacity=".55"/>';
    }
    points.forEach((p,i)=>{
      const q = points[(i+1)%n];
      const far = p.some((v,d)=>v===0 && q[d]===0);
      const shrinks = n===6 && approaching && p.some((v,d)=>v===contractingFace && q[d]===v);
      const line = 'M'+xy(p)+'L'+xy(q);
      if (shrinks) svg += '<path d="'+line+'" stroke="#fffbf4" stroke-width="6.5"/>';
      svg += '<path d="'+line+'" stroke="'+(shrinks?'#ac1045':'#a1470c')+'" stroke-width="'+(shrinks?4.5:2.4)+'"'+(far?' stroke-dasharray="5 4"':'')+'/>';
    });
    svg += '<path d="'+front.join('')+'" stroke="#24345b" stroke-width="2.15"/></g>';
    // The three rings coincide exactly with the corners at the transition.
    if (approaching) for (const p of corners) {
      if (p[0]+p[1]+p[2] !== (step<150?100:200)) continue;
      const [x,y] = xy(p).split(',');
      svg += '<circle cx="'+x+'" cy="'+y+'" r="8.1" stroke="#ac1045" fill="none" stroke-width="'+(critical?2.8:1.8)+'"'+(critical?'':' stroke-dasharray="3 3"')+'/>';
    }
    for(const p of points) {
      const [x,y] = xy(p).split(',');
      svg += '<circle cx="'+x+'" cy="'+y+'" r="4.4" fill="#fff9e7" stroke="#883d0c" stroke-width="1.8"/><circle cx="'+x+'" cy="'+y+'" r="2.2" fill="#f48420"/>';
    }
    return {svg:svg+'</svg>',n};
  }

  function waveSVG(deg,rad) {
    const cx=59, cy=83, r=48, left=129, span=172;
    const angle=d=>d*Math.PI/180, X=d=>left+span*d/360, Y=d=>cy-r*Math.sin(angle(d));
    const f=x=>x.toFixed(2), x=f(cx+r*Math.cos(angle(deg))), y=f(Y(deg)), u=f(X(deg));
    // Полная и пройденная части строятся по одним и тем же точкам через 1°.
    const curve=Array.from({length:361},(_,d)=>f(X(d))+','+f(Y(d)));
    const labels=rad?['0','π/2','π','3π/2','2π']:['0°','90°','180°','270°','360°'];
    const mark=z=>'<circle cx="'+z+'" cy="'+y+'" r="5.2" fill="#ffaf39" stroke="#753b1b" stroke-width="1.6"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 174" role="img" aria-label="Угол '+deg+'°. Высоты точек на окружности и графике синуса равны.">'+
      '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
      '<circle cx="59" cy="83" r="48" fill="#fff" fill-opacity=".56" stroke="#7054b4" stroke-width="2.2"/>'+
      '<path d="M129 35H301 M129 131H301 M172 35V131 M215 35V131 M258 35V131 M301 35V131" stroke="#7054b4" stroke-opacity=".27" stroke-dasharray="3 4"/>'+
      '<path d="M5 83H113 M59 137V27 M129 137V20 M123 83H313 M125 25L129 20L133 25 M308 79L313 83L308 87" stroke="#24345b" stroke-width="1.3" opacity=".77"/>'+
      ($('guessSign').hidden?'<polyline points="'+curve.join(' ')+'" stroke="#7054b4" opacity=".23" stroke-width="2.5"/>':'')+
      '<polyline points="'+curve.slice(0,deg+1).join(' ')+'" stroke="#6644b4" stroke-width="3.6"/>'+
      '<path d="M59 83L'+x+' '+y+'" stroke="#47377c" stroke-width="2.6"/>'+
      '<path d="M'+x+' 83V'+y+' M'+u+' 83V'+y+'" stroke="#c36419" stroke-width="2.6"/>'+
      '<path d="M'+x+' '+y+'H'+u+'" stroke="#a74c0d" stroke-dasharray="4 4" stroke-width="1.7"/>'+
      '<circle cx="59" cy="83" r="3" fill="#24345b"/>'+mark(x)+mark(u)+'</g>'+
      '<g font-family="system-ui,sans-serif" font-size="12" font-weight="600" text-anchor="middle" fill="#41316d">'+
      labels.map((s,i)=>'<text x="'+X(90*i)+'" y="156">'+s+'</text>').join('')+
      '<text x="114" y="21">y</text><text x="312" y="69">x</text></g></svg>';
  }

  (()=>{
    const el=$, box=el('circle'), slider=el('alpha');
    const O=[160,87], R=61, rad=Math.PI/180, green='#006c5e', orange='#b94e11';
    const pt=(t,r=R)=>[160+r*Math.sin(t*rad),87-r*Math.cos(t*rad)];
    const xy=p=>p.map(v=>v.toFixed(2)).join(' ');
    const tabs=document.createElement('div');
    tabs.className='tabs';
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','На какой дуге находится точка C?');
    tabs.style.justifyContent='center';
    tabs.innerHTML='<button type="button" id="mxq-majorArc">C на большой</button>'+
      '<button type="button" id="mxq-minorArc">C на малой</button>';
    box.before(tabs);
    let c=-34, drag=null, minor=false;
    // Считаем смещение от середины выбранной дуги. A и B не могут быть вершиной C.
    const limit=()=>minor ? Number(slider.value)/2-16 : 158-Number(slider.value)/2;
    const clamp=t=>Math.max(-limit(),Math.min(limit(),t));
    box.tabIndex=0;
    box.setAttribute('role','slider');
    box.style.userSelect='none';
    function sector(o,a,b,r,color,fill){
      function along(p){
        const k=r/Math.hypot(p[0]-o[0],p[1]-o[1]);
        return [o[0]+k*(p[0]-o[0]),o[1]+k*(p[1]-o[1])];
      }
      const curve=xy(along(a))+' A'+r+' '+r+' 0 0 1 '+xy(along(b));
      return '<path d="M'+xy(o)+' L'+curve+'Z" fill="'+fill+'"/><path d="M'+curve+'" stroke="'+color+'" stroke-width="2.2"/>';
    }
    function render(){
      const alpha=Number(slider.value), end=180-alpha/2;
      c=clamp(c);
      const theta=minor?180-c:c;
      const A=pt(-end), B=pt(end), C=pt(theta);
      const arc=minor?360-alpha:alpha;
      // На узкой дуге маркер вписанного угла не выходит за ближайшую хорду.
      const radius=Math.min(19,Math.hypot(C[0]-A[0],C[1]-A[1])-5,
        Math.hypot(C[0]-B[0],C[1]-B[1])-5);
      const angleC=minor ? sector(C,A,B,radius,green,'#85d9bf') : sector(C,B,A,radius,green,'#85d9bf');
      // Для подписи центра выбираем свободный промежуток между радиусами и хордами.
      const lines=[[C,A],[C,B],[O,A],[O,B]];
      function space(p){
        return Math.min(...lines.map(([[x,y],[u,v]])=>{
          const dx=u-x,dy=v-y,k=Math.max(0,Math.min(1,((p[0]-x)*dx+(p[1]-y)*dy)/(dx*dx+dy*dy)));
          return Math.hypot(p[0]-x-dx*k,p[1]-y-dy*k);
        }));
      }
      let labelO, best=-Infinity;
      for(let t=-90;t<=90;t+=5){
        const p=pt(t,16), score=Math.min(12,space(p))-.008*Math.abs(t);
        if(score>best){best=score;labelO=p;}
      }
      const dot=(p,color,r)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+color+'" stroke="#fff8ed" stroke-width="1.6"/>';
      const letter=(p,l)=>'<text x="'+p[0]+'" y="'+(p[1]+5)+'">'+l+'</text>';
      box.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 174" aria-hidden="true">'+
        '<circle cx="160" cy="87" r="61" fill="#fffaf4" stroke="#916c51" stroke-width="1.6"/>'+
        '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
        '<path d="M'+xy(B)+' A61 61 0 '+(minor?'1 0':'0 1')+' '+xy(A)+'" stroke="#e88b36" stroke-width="5"/>'+
        (alpha===90 ? '<path d="M169 96 L160 105 L151 96" fill="none" stroke="'+orange+'" stroke-width="2.2"/>' : sector(O,B,A,19,orange,'#ffc384'))+angleC+
        '<path d="M'+xy(A)+' L160 87 L'+xy(B)+'" stroke="'+orange+'" stroke-width="2.1"/>'+
        '<path d="M'+xy(A)+' L'+xy(C)+' L'+xy(B)+'" stroke="'+green+'" stroke-width="2.4"/></g>'+
        dot(O,orange,4.2)+dot(A,'#263e41',4.5)+dot(B,'#263e41',4.5)+
        '<g font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="#142e32" text-anchor="middle" stroke="#fff6e9" stroke-width="3" paint-order="stroke">'+
        letter(pt(-end,76),'A')+letter(pt(end,76),'B')+letter(labelO,'O')+letter(pt(theta,76),'C')+'</g>'+
        '<g font-family="system-ui,sans-serif" font-size="14" text-anchor="middle" fill="#93400c">'+
        '<text x="38" y="70">Дуга AB</text><text x="38" y="88">без C</text>'+
        '<text x="38" y="110" font-weight="700" font-size="18">'+arc+'°</text></g>'+
        '<g class="grip">'+dot(C,green,radius<14?5.4:7)+'<circle cx="'+C[0]+'" cy="'+C[1]+'" r="18" fill="transparent" pointer-events="all"/></g></svg>';
      el('majorArc').setAttribute('aria-pressed',String(!minor));
      el('minorArc').setAttribute('aria-pressed',String(minor));
      box.setAttribute('aria-label','Положение C на '+(minor?'малой':'большой')+' дуге. Двигай стрелками.');
      box.setAttribute('aria-valuemin',-limit());
      box.setAttribute('aria-valuemax',limit());
      box.setAttribute('aria-valuenow',c);
      box.setAttribute('aria-valuetext',(c===0?'Середина дуги':Math.abs(c)+'° '+(c<0?'влево':'вправо')+
        ' от середины дуги')+'. Угол ACB равен '+arc/2+'°.');
      el('alphaOut').textContent=alpha+'°';
      el('angles').innerHTML='<span style="color:'+orange+'">∠AOB = '+alpha+'°</span> · <span style="color:'+green+'">∠ACB = '+arc/2+'°</span>';
      el('arc').innerHTML='Вписанный угол равен половине градусной меры <b>дуги AB без точки C</b>. Она выделена оранжевым. '+
        (minor ? 'Теперь это большая дуга. Из 360° вычитаем '+alpha+'° и получаем '+arc+'°. ' :
          'Это малая дуга. Её мера равна углу AOB. ')+
        '<b>∠ACB = '+arc+'° : 2 = '+arc/2+'°.</b> Пока C движется по одной дуге, угол не меняется.';
    }
    box.addEventListener('pointerdown',e=>{
      if(drag!==null||e.button!==0||!e.target.closest('.grip'))return;
      e.preventDefault();drag=e.pointerId;box.setPointerCapture(drag);
      box.focus({preventScroll:true});
    });
    box.addEventListener('pointermove',e=>{
      if(e.pointerId!==drag)return;
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(box.querySelector('svg').getScreenCTM().inverse());
      if(Math.hypot(p.x-160,p.y-87)<4)return;
      const t=Math.round(Math.atan2(p.x-160,minor?p.y-87:87-p.y)/rad);
      c=Math.abs(t)>limit()&&Math.abs(c)===limit()?c:clamp(t);
      render();
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(name,e=>{
      if(drag===e.pointerId)drag=null;
    });
    box.addEventListener('keydown',e=>{
      const step=limit()<15?1:5;
      const k={ArrowLeft:c-step,ArrowDown:c-step,ArrowRight:c+step,ArrowUp:c+step,Home:-limit(),End:limit()};
      if(!Object.hasOwn(k,e.key))return;
      e.preventDefault();c=clamp(k[e.key]);render();
    });
    function chooseArc(next){
      if(minor===next)return;
      minor=next;
      c=0;
      render();
    }
    el('majorArc').addEventListener('click',()=>chooseArc(false));
    el('minorArc').addEventListener('click',()=>chooseArc(true));
    el('moveC').addEventListener('click',()=>{
      const shift=Math.round(limit()*.8);
      c=c<0?0:c===0?shift:-shift;
      render();
    });
    slider.addEventListener('input',render);
    render();
  })();

  workshop.querySelectorAll('[data-why]').forEach(b=>{
   const panel=$(b.dataset.why),label=b.textContent;
   b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded','false');
   b.addEventListener('click',()=>{panel.hidden=!panel.hidden;b.textContent=panel.hidden?label:'Скрыть';b.setAttribute('aria-expanded',String(!panel.hidden))})
  });
  function square(n){
   const scale=Math.min(29,148/n), x0=160-scale*n/2, y0=86-scale*n/2;
   let cells='';
   const fills=['#164f52','#3c8d7f','#89c8ad','#b5dfbf','#519599','#41776a','#81bb9a','#b6d8c3','#58a891'];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=Math.max(i,j),last=k===n-1;
    cells+=`<rect x="${x0+i*scale+.95}" y="${y0+j*scale+.95}" width="${scale-1.9}" height="${scale-1.9}" rx="${Math.min(3.8,scale/6)}" fill="${last?'#ffb353':fills[k]}" stroke="${last?'#b4611b':'#1d554f'}" stroke-opacity="${last ? .7 : .3}" stroke-width=".9"/>`
   }
   const last=2*n-1,edge=x0+n*scale;
   $('squares').innerHTML=`<svg viewBox="0 0 320 174" role="img" aria-label="Квадрат ${n} на ${n}. В новом слое ${last} кл. Угловая клетка выделена фиолетовым.">${cells}
   <path d="M${edge-scale+2} ${y0+(n-1)*scale+2}h${scale-4}v${scale-4}h-${scale-4}Z" fill="#643994" stroke="#472266" stroke-width="1" stroke-linejoin="round"/>
   <g stroke="#a3511e" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
   <path d="M${edge+5} 84 q13 -20 29 -17 M${edge+5} 84 l1 -9 M${edge+5} 84 l9 -2"/></g>
   <text x="${edge+35}" y="57" font-weight="700" font-size="21" font-family="Georgia,serif" font-style="italic" text-anchor="middle" fill="#964213">+${last}</text></svg>`;
   const nums=Array.from({length:n},(_,i)=>i*2+1);
   $('sum').textContent=(n===1?'1':n<=5?nums.join(' + '):'1 + 3 + … + '+last)+' = '+n+'² = '+n*n;
   $('sizeOut').textContent=n;
   $('grow').textContent=n===10?'Начать с одной клетки':'Ещё уголок';
   $('corner').innerHTML=`Новый слой · ${n-1} + <b>1</b> + ${n-1} = ${last}`;
   $('proof').innerHTML=(n===1?'Пока есть только угловая клетка. ':'Справа и снизу по '+(n-1)+' кл. без угла. Фиолетовую клетку считаем один раз. ')+
    'Для квадрата со стороной n новый слой содержит <b>(n − 1) + 1 + (n − 1) = 2n − 1</b> клеток. Поэтому сумма первых n нечётных натуральных чисел равна n².'
  }
  $('size').oninput=()=>square(+$('size').value);
  $('grow').onclick=()=>{$('size').value=+$('size').value%10+1;square(+$('size').value)};
  square(+$('size').value);
  function sliceCube() {
    const step = +$('level').value;
    const {svg,n} = cubeSVG(step);
    const critical = step === 100 || step === 200;
    const middle = step === 150;
    const title = middle ? 'Правильный шестиугольник' :
      n===6 ? 'Шестиугольник · 6 вершин' : 'Треугольник · 3 вершины';
    const caption = middle ? 'Сдвинь плоскость к вершине куба. Какие стороны станут короче?' :
      critical ? 'В каждом колечке две вершины сечения слились в одну.' :
      n===6 ? 'Три малиновые стороны укорачиваются по пути к вершине куба.' :
      'Плоскость пересекает три ребра куба. Найди их общую вершину.';
    const why = middle ?
      'Плоскость проходит через <b>середины шести рёбер</b> куба. Получились шесть равных сторон и шесть равных углов.' :
      critical ?
      'Плоскость проходит через <b>три вершины куба</b>. В каждой сходятся три ребра. Плоскость касается всех девяти рёбер, но точек пересечения только три. Каждая короткая сторона сжалась в точку.' :
      n===6 ?
      'Фиолетовые отрезки показывают путь шести точек вдоль рёбер куба. Двигай ползунок ' +
      (step<150?'влево':'вправо') + '. Когда концы каждой малиновой стороны встретятся в кольце, <b>вместо шести вершин останется три</b>.' :
      'Теперь на каждом из трёх рёбер, выходящих из ближайшей вершины куба, лежит по одной вершине сечения. Соедини их попарно и получишь <b>треугольник</b>.';
    $('cube').innerHTML = svg;
    $('cubePart').querySelector('.prompt').textContent = caption;
    $('section').innerHTML = why;
    $('vertices').textContent = title;
    $('level').setAttribute('aria-valuetext', title+' · '+caption);
    $('slice').textContent = n===6 || critical ? 'К вершине' : 'К центру';
  }
  $('level').oninput=sliceCube;
  $('slice').onclick = () => {
    // Mirror the stops so movement on either side of the centre stays on that side.
    const step = +$('level').value;
    const distance = Math.min(step,300-step);
    const next = distance>120 ? 120 : distance>100 ? 100 : distance===100 ? 60 : 150;
    $('level').value = step>150 ? 300-next : next;
    sliceCube();
  };
  sliceCube();
  let showRad=false,frame=null;
  function gcd(a,b){return b?gcd(b,a%b):a}
  function radian(d){
   if(!d)return '0';
   const k=gcd(d,180), m=d/k, n=180/k;
   return (m===1?'':String(m))+'π'+(n===1?'':'/'+n)
  }
  function drawSin(){
   const d=+$('turn').value,angle=showRad?radian(d):d+'°',v=Math.round(1000*Math.sin(d*Math.PI/180))/1000;
   $('wave').innerHTML=waveSVG(d,showRad);
   $('sine').textContent='sin('+angle+')'+(d%30===0&&d%180!==60&&d%180!==120?' = ':' ≈ ')+String(v).replace('.',',').replace('-','−');
   $('fromDeg').textContent=showRad?'0':'0°';$('toDeg').textContent=showRad?'2π':'360°';
   $('turn').setAttribute('aria-valuetext',angle);
   $('mode').textContent=showRad?'В градусах':'В радианах'
  }
  function pause(){
   if(frame!==null)cancelAnimationFrame(frame);
   frame=null;$('spin').textContent=!$('guessSign').hidden?'Проверить на рисунке':+$('turn').value===360?'Сначала':'Пуск'
  }
  $('spin').onclick=()=>{
   if(frame!==null){pause();return}
   if(!$('guessSign').hidden){predict('');return}
   if(+$('turn').value===360)$('turn').value=0;
   const first=+$('turn').value,t=performance.now();
   $('spin').textContent='Пауза';
   function tick(now){
    const d=Math.min(360,first+Math.floor(Math.max(0,now-t)*.045));
    if(d!==+$('turn').value){$('turn').value=d;drawSin()}
    if(d===360)pause();else frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
  };
  $('turn').oninput=()=>{
   if(!$('guessSign').hidden){
    $('guessSign').hidden=true;
    $('prediction').textContent='Поверни радиус в III четверть. Где окажется точка относительно оси x?';
    $('prediction').hidden=false
   }
   pause();drawSin()
  };
  $('mode').onclick=()=>{showRad=!showRad;drawSin()};
  function selectSenior(wave){
   pause();$('wavePart').hidden=!wave;$('cubePart').hidden=wave;
   $('toWave').setAttribute('aria-pressed',String(wave));$('toCube').setAttribute('aria-pressed',String(!wave));
   $('seniorLink').href=root+(wave?'/ege-profil/trainers/trigonometry.html#sine-wave':$('seniorLink').dataset.to);
   $('seniorLink').textContent=wave?'Окружность и синусоида':'Построить сечение';
   if(wave)drawSin()
  }
  $('toWave').onclick=()=>selectSenior(true);$('toCube').onclick=()=>selectSenior(false);
  function predict(sign){
   const note=$('prediction');
   const result=sign==='−'?'Верно! ':sign==='0'?'При 180° синус равен нулю. ':sign==='+'?'Проверь знак. ':'';
   note.textContent=result+'В III четверти точка ниже оси x, поэтому синус отрицателен.';
   $('guessSign').hidden=true;
   note.hidden=false;
   $('turn').value=225;
   pause();
   drawSin();
   $('spin').focus({preventScroll:true})
  }
  $('guessSign').onclick=e=>{
   const btn=e.target.closest('button');
   if(btn)predict(btn.dataset.sign)
  };
  selectSenior(true);
  window.addEventListener('pagehide',pause);
  window.addEventListener('hashchange',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

})();
