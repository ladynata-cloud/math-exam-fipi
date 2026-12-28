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
  <p>Попросите ученика объяснить первый выбор вслух. После разбора нажмите «Проверить себя» и предложите решить новую задачу без подсказки. Название загадки можно выбрать в меню над карточкой.</p>
  <p><b>Две скидки.</b> Спросите, какую сумму ученик принял за 100 % во второй раз. В обратной задаче попросите назвать целое ещё до вычислений.</p>
  <p><b>Две шоколадки.</b> Попросите сделать порции равными и затем изменить результат, не меняя дробей. Пусть ученик объяснит, что именно изменил.</p>
  <p><b>Скобки.</b> Спросите, какое число возвели в степень в каждой записи. При переходе к кубу попросите предсказать знак.</p>
  <p><b>Потерянный корень.</b> Прежде чем считать, предложите назвать значение, при котором делитель обращается в ноль, и проверить его подстановкой.</p>
  <p><b>Гонка.</b> Спросите, останется ли момент обгона прежним, если изменить старт. Дайте ученику составить две строки чисел.</p>
  <p>На следующем уроке дайте похожую задачу с новыми числами. Отметьте, что ученик сделал сам, где понадобился вопрос и где понадобился образец.</p>
  </details>
  <details class="mx-puzzle-guide mx-revisit">
  <summary>На следующем уроке · 5 задач без подсказок</summary>
  <p>Реши на бумаге. Объясни своё решение, затем открой разбор.</p>
  <ol>
  <li>Цену повысили на 25 %, а затем снизили на 20 %. Как она изменилась по сравнению с первоначальной?
  <details><summary>Разбор 1</summary><p><b>Цена не изменилась.</b> Если она была 100 ₽, то стала 125 ₽. Скидка составила 25 ₽, и цена вернулась к 100 ₽. Если получилось +5 %, от какой цены ты считал 20 %?</p></details></li>
  <li>Коля съел треть плитки массой 120 г, а Даша — четверть другой плитки. Порции равны по массе. Сколько весила целая плитка Даши?
  <details><summary>Разбор 2</summary><p><b>160 г.</b> Коля съел 120 : 3 = 40 г. У Даши это четверть плитки. Вся плитка весит 40 · 4 = 160 г. Если получилось 40 г или 10 г, объясни, что весит 40 г — четверть или вся плитка?</p></details></li>
  <li>Сравни −2⁴ и (−2)⁴. Какое число больше и на сколько?
  <details><summary>Разбор 3</summary><p><b>(−2)⁴ больше на 32.</b> Слева −16, справа 16. Разность равна 16 − (−16) = 32. Если числа получились равными, в какой записи минус входит в основание степени?</p></details></li>
  <li>Найди все корни уравнения (x + 3)² = 5(x + 3).
  <details><summary>Разбор 4</summary><p><b>−3 и 2.</b> Вынесем общий множитель и получим (x + 3)(x − 2) = 0. Если нашёл только 2, при каком x множитель x + 3 равен нулю?</p></details></li>
  <li>Два числа начинают с 5. На каждом шаге к первому прибавляют 8, второе удваивают. На каком шаге второе впервые станет больше первого? Старт — шаг 0.
  <details><summary>Разбор 5</summary><p><b>На третьем шаге.</b> Получаем 13 и 10, затем 21 и 20, затем 29 и 40. Если ответил «на втором», назови оба числа за шаг до обгона.</p></details></li>
  </ol>
  </details>`;
  links.after(extras);
  extras.prepend(fold);
  summary.textContent='Сравни полоски и покажи половину в шестых долях';
  summary.after(strips);
  const fractionLink=original.querySelector('.picker-next-demo');
  if (fractionLink) {
    const next=fold.querySelector('.mx-sixths');
    if(next) next.before(fractionLink);
    else fold.append(fractionLink);
  }
  original.remove();

  const puzzles=[
   {name:'Две скидки',href:'/trainers/oge-basics/percentages/percent-change.html',link:'Тренажёр по процентам',
   title:'Две скидки подряд. Сколько сэкономишь?',choices:['40 %','36 %','64 %'],right:1,
   transfer:'Верни прежнюю цену',task:'После одной скидки цена упала со 100 до 80 ₽. На сколько процентов нужно поднять цену, чтобы снова получить 100 ₽?',value:25,unit:'%',hint:'Прибавить надо 20 ₽. Сколько стоил товар перед повышением?',calc:'Считаем от 80 ₽. Один процент равен 0,8 ₽. Раздели прибавку 20 ₽ на 0,8 ₽.',why:'Теперь за 100 % принимаем 80 ₽. Четверть от 80 ₽ равна 20 ₽. Значит, цена выросла на 25 %.'},
   {name:'Две шоколадки',href:'/trainers/oge-basics/fraction-meaning.html?from=chocolate',link:'Часть и целое',
   title:'Кому досталось больше граммов шоколада?',choices:['У Ани','У Вани','Поровну','Мало данных'],right:3,
   transfer:'Две равные порции',task:'Аня взяла половину плитки массой 90 г. Ваня взял три четверти другой плитки. Массы порций равны. Сколько весила целая плитка Вани?',value:60,unit:'г',hint:'Узнай массу Аниной порции. У Вани такую же массу составляют три равные дольки из четырёх.',calc:'Половина от 90 г равна 45 г. Три четверти весят 45 г, одна четверть весит 15 г. Теперь возьми четыре такие части.',why:'Половина от 90 г равна 45 г. У Вани это три четверти, поэтому одна четверть весит 15 г, а четыре четверти — 60 г.'},
   {name:'Минус и скобки',href:'/school/makarychev7/#lesson/p18/2',link:'Степень числа · 7 класс',
   title:'Какое число больше?',choices:['Левое','Равны','Правое'],right:2,
   transfer:'А если взять куб?',task:'Сравни числа. Что поставить между ними?',extra:'−3³ &nbsp; ? &nbsp; (−3)³',answers:['<','=','>'],value:'=',hint:'Перемножь три числа (−3), (−3) и (−3). Получится плюс или минус?',calc:'Слева получаем −(3 · 3 · 3), справа (−3) · (−3) · (−3). У обоих результатов один и тот же знак.',why:'Слева −(3 · 3 · 3) = −27. Справа (−3) · (−3) · (−3) = −27. При нечётной степени результаты совпали.'},
   {name:'Потерянный корень',href:'/trainers/oge-task9-equations.html',link:'Уравнения · ОГЭ № 9',
   title:'Все корни найдены?',asked:'Разделили обе части на x и получили x = 7.',choices:['Да','Нет','Не знаю'],right:1,
   transfer:'Кто исчез теперь?',task:'Уравнение разделили на x − 2. Какой корень потеряли?',extra:'(x − 2)² = 7(x − 2)',value:2,unit:'',hint:'При каком x делитель x − 2 обращается в ноль? Проверь это число в исходном уравнении.',calc:'Если x − 2 = 0, то слева 0², справа 7 · 0. Равенство верно. Осталось решить x − 2 = 0.',why:'При x = 2 обе части равны нулю. После деления осталось x − 2 = 7, то есть x = 9. У исходного уравнения два корня, 2 и 9.'},
   {name:'Гонка чисел',href:'/trainers/oge-task14-progressions.html',link:'Прогрессии · ОГЭ № 14',
   title:'Кто впереди после шести шагов?',asked:'Оба начинают с 1. На каждом шаге первый прибавляет 10, второй удваивает число.',choices:['+10','×2','Ничья'],right:1,
   transfer:'Измени старт',task:'Теперь оба стартуют с 2. На каком шаге удвоение впервые обгонит прибавление 10? Считай старт нулевым шагом.',value:5,unit:'',hint:'Посчитай первый шаг для обоих чисел. На каком шаге второе впервые обойдёт первое?',calc:'На четвёртом шаге числа 42 и 32. Прибавь 10 к первому и удвой второе.',why:'После четырёх шагов 42 > 32, а после пяти 52 < 64. При старте с 2 обгон случился на шаг раньше.'}
  ];
  let idx=0,p=puzzles[idx],first;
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
  function formula(l,r){return art(`<rect x="13" y="6" width="137" height="65" rx="16" fill="#fff" fill-opacity=".62"/>
   <rect x="210" y="6" width="137" height="65" rx="16" fill="#fff" fill-opacity=".62"/>
   <g text-anchor="middle" font-family="Georgia,serif" font-size="42" font-weight="bold" fill="#134041">
   <text x="82" y="53">${l}</text><text x="180" y="52" font-size="32" fill="#956126">?</text><text x="278" y="53">${r}</text></g>`,'Сравни минус три в квадрате без скобок и минус три в скобках в квадрате.',78)}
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
   idx=i;p=puzzles[i];first=undefined;menu(false);
   $('topicsList').innerHTML=puzzles.map((v,j)=>`<button data-index="${j}" aria-current="${j===i}">${j+1}. ${v.name}</button>`).join('');
   $('pick').innerHTML=`Загадка ${i+1} из ${puzzles.length} <span aria-hidden="true">▾</span>`;
   $('practice').href=root+p.href;$('practice').textContent=p.link;
   $('again').hidden=true;
   let content;
   if(i===0)content=price();
   if(i===1)content='<p>Каждый взял часть своей плитки.</p>'+chocolates();
   if(i===2)content=formula('−3²','(−3)²');
   if(i===3)content='<div class="symbolic">x² = 7x</div><p>'+p.asked+'</p>';
   if(i===4)content='<p>'+p.asked+'</p><div class="row center seq" style="justify-content:space-around"><b style="color:#006653">1 → 11 → 21 → …</b><b style="color:#774586">1 → 2 → 4 → …</b></div>';
   put(bitTitle(p.title)+content+opts(p.choices,'try'),focus)
  }
  function discountBars(){
   return art(`<g fill="#153e3c" font-size="15" font-weight="600" font-family="system-ui">
   <text x="0" y="19">100 ₽</text><text x="0" y="47">80 ₽</text><text x="0" y="75">64 ₽</text>
   <rect x="60" width="296" y="3" height="21" fill="#006b5b" rx="5"/>
   <rect x="60" width="236.8" y="31" height="21" fill="#006b5b" rx="5"/>
   <rect x="296.8" width="59.2" y="31" height="21" fill="#ffbd65" rx="5"/>
   <rect x="60" width="189.44" y="59" height="21" fill="#006b5b" rx="5"/>
   <rect x="249.44" width="47.36" y="59" height="21" fill="#ffbd65" rx="5"/>
   <text x="326" y="47" text-anchor="middle">−20</text><text x="273" y="75" text-anchor="middle">−16</text>
   <path d="M296.8 25v55M356 25v29" stroke="#664820" stroke-width="1" stroke-dasharray="2 2"/></g>`,'Цена упала со 100 рублей на 20 рублей, а затем с 80 ещё на 16. Осталось 64 рубля.',83)
  }
  const selfButton='<button class="primary" data-go="test">Проверить себя →</button>';
  function solution(title,body){put(bitTitle(title)+body+selfButton)}
  function numberFrom(field,unit){
   const raw=field.value.trim().replace('−','-').replace(',','.').replace(unit==='%'?/\s*%$/:unit==='г'?/\s*г$/i:unit==='₽'?/\s*₽$/:/^$/,'');
   return /^[+-]?\d+(?:\.\d+)?$/.test(raw)?Number(raw):null
  }
  function shortStep(title,context,label,answer,hint,finish){
   const unit=idx===0?'₽':'';
   put(bitTitle(title)+context+`<label for="mxq-stepNum" class="question">${label}</label>
    <form id="mxq-stepForm" class="mxq-entry" autocomplete="off">
    <input id="mxq-stepNum" inputmode="decimal" maxlength="14" placeholder="Ответ"><span class="unit">${unit}</span>
    <button class="primary">Проверить</button></form>
    <p id="mxq-stepHint" class="msg" role="status" hidden></p>
    <button id="mxq-stepHelp" class="plain" hidden>Разобрать вместе</button>`);
   const field=$('stepNum'),message=$('stepHint'),help=$('stepHelp');
   help.onclick=()=>finish(false);
   $('stepForm').onsubmit=e=>{
    e.preventDefault();
    const val=numberFrom(field,unit);
    if(val===answer){finish(true);return}
    message.hidden=false;
    message.textContent=val===null?'Введи число.':hint(val);
    if(val!==null)help.hidden=false;
    field.select()
   }
  }
  function explain(i){
   first=i;$('again').hidden=false;
   const yes=i===p.right;
   if(idx===0){
    const info=i===0?'40 % получится, если сложить 20 % и 20 %. Обе скидки считали от одной цены?':
       i===2?'64 % осталось заплатить. Нам нужна экономия.':'Проверим, как получилась экономия 36 %.';
    shortStep('От какой цены берём вторые 20 %?',`<p>${info.replaceAll(' %',' %')}</p><p>Товар стоил 100 ₽. Первая скидка — 20 %.</p>`,
     'Сколько рублей принимаем за 100 % перед второй скидкой?',80,
     val=>val===20?'Это размер первой скидки. Сколько осталось заплатить?':
      val===64?'Это цена уже после двух скидок. Нужна цена после первой.':
      'Первая скидка равна 20 ₽. Вычти её из начальной цены.',
     solved=>showDiscount(yes&&solved))
   }

   if(idx===1){
    solution(yes?'Верно. Нужна масса плиток.':'А если плитки разной массы?','<p>У каждого половина своей плитки. Анина плитка весит 80 г. Подбери массу целой плитки Вани так, чтобы порции стали равны.</p><div id="mxq-bars"></div><label class="control">Плитка Вани<input id="mxq-weight" type="range" min="40" max="160" step="10" value="120" aria-label="Масса целой плитки Вани в граммах"><output id="mxq-grams" for="mxq-weight"></output></label><p id="mxq-portions" class="center"></p>');
    $('weight').oninput=mass;mass()
   }
   if(idx===2){
    solution(yes?'Верно, правое число больше.':i===1?'Скобки меняют основание степени.':'Что именно возводим в квадрат?',`<div class="math"><em>−</em>3² = <em>−</em>(3 · 3) = <em>−9</em><br><strong>(−3)</strong>² = (−3) · (−3) = <strong>9</strong></div><p>Слева возводим в квадрат число 3, потом ставим минус. Справа умножаем −3 на −3.</p>`);
   }
   if(idx===3){
    shortStep(yes?'Какое число могло исчезнуть?':'Проверим, на что делили.',
     '<div class="math center">x² = 7x</div><p>Обе части разделили на x.</p>',
     'При каком x делитель равен нулю?',0,
     val=>val===7?'На 7 делить можно. Какое значение x оказалось под запретом?':
     'Делитель здесь сам x. Вспомни, на какое число делить нельзя, и проверь его подстановкой.',
     showZero)
   }

   if(idx===4){
    put(bitTitle('Проверь свой прогноз')+`<div class="between"><b>Выбор · ${p.choices[first]}</b><span id="mxq-turnNo"></span></div><div id="mxq-bars"></div><div class="stages"><button data-go="back" aria-label="На шаг назад">−1</button><button data-go="step" class="primary">Шаг +1</button><button data-go="six">На 6-й шаг</button></div><p id="mxq-lead"></p><div id="mxq-transfer" hidden>${selfButton}</div>`);
    race(0)
   }
  }
  function showDiscount(yes){
   solution(yes?'Верно, экономия 36 %.':'Две скидки дали 36 %.',discountBars()+'<p>Вторые 20 % берём от 80 ₽. Это 16 ₽. Всего сэкономили 20 + 16 = 36 ₽ из 100 ₽.</p>')
  }
  function track(name,value,max,alt,unit=''){
   return `<div class="track ${alt?'alt':''}"><span>${name}</span><span class="bar"><i style="width:${100*value/max}%"></i></span><span>${value}${unit}</span></div>`
  }
  function mass(){
   const w=+$('weight').value;
   $('grams').textContent=w+' г';$('bars').innerHTML=track('Аня',40,80,false,' г')+track('Ваня',w/2,80,true,' г');
   $('portions').textContent=w===80?'Поровну! Две четверти и половина от 80 г — это по 40 г.':(w>80?'У Вани':'У Ани')+' на '+Math.abs(w/2-40)+' г больше.'
  }
  let count=0;
  function race(k){
   count=Math.max(0,Math.min(10,k));
   const a=1+count*10,b=2**count,m=Math.max(65,a,b);
   $('turnNo').textContent='Шаг '+count+' из 10';$('bars').innerHTML=track('+10',a,m,false)+track('×2',b,m,true);
   area.querySelector('[data-go="back"]').disabled=count===0;area.querySelector('[data-go="step"]').disabled=count===10;
   $('lead').textContent=count===0?'Оба начинают с единицы.':count<6?'Пока лидирует +10.':count===6?(first===1?'Верно! ':'')+'На пятом шаге 51 > 32. На шестом 61 < 64. Удвоение впервые вышло вперёд.':'Удвоение уже впереди. На шестом шаге было 61 и 64.';
   $('transfer').hidden=count<6
  }
  function showZero(){
   solution('Ноль тоже корень!',art(`<path d="M20 37H340l-9 -5M340 37l-9 5" stroke="#143c3d" stroke-width="2" fill="none"/>
   ${Array.from({length:10},(_,j)=>`<path d="M${36+j*32} 33v8" stroke="#143c3d"/>`).join('')}
   <g fill="#006757" text-anchor="middle" font-size="18" font-weight="650"><circle cx="68" cy="37" r="6"/><circle cx="292" cy="37" r="6"/><text x="68" y="23">0</text><text x="292" y="23">7</text></g>`,'На числовой прямой отмечены два корня, ноль и семь.',49)+'<p>При x = 0 верно 0² = 7 · 0. Деление на x исключило этот случай. Вынесем x за скобки.</p><div class="math center">x(x − 7) = 0<br><strong>x = 0 &nbsp; или &nbsp; x = 7</strong></div>')
  }
  let attempts=0;
  function transfer(){
   attempts=0;
   const input=p.answers?opts(p.answers,'reply'):`<form id="mxq-answerForm" class="mxq-entry" autocomplete="off"><input inputmode="decimal" maxlength="14" id="mxq-num" aria-label="Числовой ответ" placeholder="Ответ"><span class="unit">${p.unit}</span><button class="primary">Проверить</button></form>`;
   const further=idx===4?'<details><summary>Сверить первый шаг</summary><p>2 + 10 = 12, а 2 · 2 = 4. Продолжай оба ряда.</p></details>':'';
   put(bitTitle(p.transfer)+'<p class="question">'+p.task+'</p>'+(p.extra?'<div class="math center">'+p.extra+'</div>':'')+input+'<p id="mxq-response" class="msg" role="status" hidden></p><details class="hint"><summary>Нужна подсказка</summary><p>'+p.hint+'</p>'+further+'</details><div id="mxq-reason"></div><button data-go="solution" class="plain" hidden>Показать решение</button>');
   if($('answerForm'))$('answerForm').onsubmit=e=>{
    e.preventDefault();check(numberFrom($('num'),p.unit))
   }
  }
  function returnBase(){
   const box=$('reason');
   if(box.hasChildNodes())return;
   box.innerHTML=`<label for="mxq-returnBase">Какую цену в рублях принимаем за 100 % при повышении?</label>
    <form class="mxq-entry" autocomplete="off"><input id="mxq-returnBase" inputmode="decimal" maxlength="14" placeholder="Цена"><span>₽</span>
    <button>Сверить</button></form><p class="msg" role="status" hidden></p>`;
   box.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const field=$('returnBase'),v=numberFrom(field,'₽'),msg=box.querySelector('p');
    msg.hidden=false;
    msg.textContent=v===null?'Введи цену числом.':v===80?'Да, 80 ₽. Какую долю этой суммы составляют 20 ₽?':
      v===20?'Это прибавка. Нужна цена до повышения.':'Вспомни, сколько стоил товар сразу после скидки.';
    if(v!==null)area.querySelector('[data-go="solution"]').hidden=false;
    if(v===80){
     box.querySelector('label').remove();box.querySelector('form').remove();$('num').select()
    }else field.select()
   }
  }

  function showTransfer(success){
   const label=p.answers?'Оба числа равны −27.':idx===4?'Обгон на пятом шаге.':'Ответ '+p.value+(p.unit?' '+p.unit:'')+'.';
   put(bitTitle(success?'Верно! '+label:label)+'<p>'+p.why+'</p><button class="primary" data-go="next">Другая загадка →</button>')
  }
  function nextAction(val){
    if(idx===0 && val===20) return 'Прибавить нужно 20 ₽. Составляют ли они 20 % от цены перед повышением?';
    if(idx===0 && val===125) return '125 % — вся новая цена. Вычти 100 %, которые были до повышения.';
    if(idx===1 && val===45) return '45 г весят три четверти. Раздели это число на 3, чтобы найти одну четверть.';
    if(idx===1 && val===15) return 'Столько весит одна четверть. Сколько весят четыре такие части?';
    if(idx===2 && attempts===1) return 'Какой знак у произведения (−3) · (−3) · (−3)? А у числа −3³?';
    if(idx===3 && val===9) return 'Этот корень остался после деления. При каком x делитель x − 2 равен нулю?';
    if(idx===3 && val===0) return 'Подставь x = 0 в делитель x − 2. Получилось −2. А при каком x верно x − 2 = 0?';
    if(idx===4 && val===6) return 'На шестом шаге удвоение уже впереди. Сравни числа на шаг раньше.';
    if(idx===4 && val===4) return 'На четвёртом шаге 42 больше 32. Сделай ещё шаг в обоих рядах.';
    if(idx===0 && $('returnBase'))return p.hint;
    if(idx===4 && attempts===1)return p.hint;
    return attempts===1 && !area.querySelector('details').open ? p.hint : p.calc;
  }
  function check(val){
   if(val===p.value){showTransfer(true);return}
   const el=$('response');el.hidden=false;
   if(val===null){el.textContent='Введи число.';return}
   attempts++;
   el.textContent=nextAction(val);
   area.querySelectorAll('details').forEach(d=>d.open=false);
   if(idx===0)returnBase();
   else area.querySelector('[data-go="solution"]').hidden=false;
   if($('num'))$('num').select()
  }
  area.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   const d=b.dataset;
   if('try' in d)explain(+d.try);
   if('reply' in d)check(p.answers[+d.reply]);
   if(d.go==='test')transfer();if(d.go==='solution')showTransfer(false);if(d.go==='next')start((idx+1)%puzzles.length);
   if(d.go==='back')race(count-1);if(d.go==='step')race(count+1);if(d.go==='six')race(6)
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
