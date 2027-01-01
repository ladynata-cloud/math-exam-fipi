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
  // Keep at most one live exercise while the pupil looks back at the gallery.
  // Reopening a different lesson, leaving the gallery or reloading discards it.
  let parkedExercise = null;
  let requestedPath = null;
  const isWorkshop = link => link?.matches('#mx-discover .mx-paths > .mx-practice[id]') &&
    link.pathname === '/trainers/discovery-workshop.html';
  function sameExercise(link) {
    if (!link?.matches('#mx-discover .scene .mx-practice')) return false;
    try {
      const here = stage.firstElementChild?.contentWindow?.location;
      if (!here || here.origin !== location.origin) return false;
      // The first four lessons can change step anchors. A workshop must
      // still match its exact topic and entry mode, even on the same path.
      return isWorkshop(link) ? here.href === link.href :
        here.pathname === link.pathname && here.search === link.search;
    } catch { return false; }
  }
  viewerBack.previousElementSibling.textContent = '← Все темы';
  viewerBack.previousElementSibling.setAttribute('aria-label','К выбору тренажёра');
  viewerLink.textContent = 'В новой вкладке ↗';
  viewerLink.setAttribute('aria-label','Открыть в новой вкладке');

  for (const [index, link] of links.entries()) {
    // Let the card open the complete practice with same-tab return. A saved
    // #otkryt-21 still opens its original viewer and its full-page link.
    if (link.pathname === '/trainers/oge-task6-fractions.html') continue;
    if (link.origin !== location.origin || link.hasAttribute('data-open-page')) continue;
    // A first experiment opens its own page. For an existing workshop use
    // its mode switch so that both drafts and the record of help survive.
    const explore = isWorkshop(link) ? link.parentElement.querySelector('.mx-explore') : null;
    function open(event) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.currentTarget === explore && (parkedExercise !== link || !sameExercise(link))) return;
      event.preventDefault();
      requestedPath = explore ? event.currentTarget : null;
      location.hash = 'otkryt-' + (index + 1);
    }
    link.addEventListener('click', open);
    explore?.addEventListener('click', open);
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

  function mount(link, path) {
    const topic = link.closest('.picker-topic');
    const fromGallery = gallery.contains(link);
    const title = (link.querySelector('.lesson-title') ?? link).textContent.trim();
    viewerTitle.textContent = title;
    viewerBack.hidden = !topic && !fromGallery;
    viewerBack.textContent = fromGallery ? '← К примерам' : '← ' + (topicNames[topic?.id] || 'К теме');
    const scene = link.closest('#mx-discover .scene');
    viewer.toggleAttribute('data-discovery', !!scene);
    viewerBack.href = '#' + (isWorkshop(link) ? link.id : scene?.id ?? topic?.id ?? gallery.id);
    viewerLink.href = link.href;
    document.body.classList.add('home-view-open');
    viewer.hidden = false;
    if (displayedLink === link) return;
    clearShelf();
    const resume = parkedExercise === link && sameExercise(link);
    parkedExercise = null;
    if (resume) {
      displayedLink = link;
      const frame = stage.firstElementChild;
      viewerTitle.textContent = frame.title;
      if (!isWorkshop(link)) return;
      const back = frame.contentDocument.getElementById('home-link');
      const opener = path || document.getElementById(back?.hash.slice(1));
      const action = opener?.parentElement === link.parentElement ? opener : link;
      viewerBack.href = '#' + action.id;
      viewerLink.href = action.href;
      if (back) back.href = viewerBack.href;
      // A history traversal without a fresh choice resumes the visible mode.
      if (path === action) {
        const mode = frame.contentDocument.getElementById(action === link ? 'choose-practice' : 'choose-discovery');
        if (mode?.getAttribute('aria-pressed') === 'false') mode.click();
      }
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = title;
    if (isCatalog(link)) frame.dataset.mxShelf = 'catalog';
    frame.src = link.href;
    // The site's own home links should leave the viewer, including from the catalog.
    frame.addEventListener('load', () => {
      try {
        const current = frame.contentWindow.location;
        if (isWorkshop(link) && displayedLink === link && current.origin === location.origin &&
            current.pathname === link.pathname) {
          const title = frame.contentDocument.title.split(' · ')[0];
          viewerTitle.textContent = frame.title = title;
          viewerLink.href = current.href;
          const back = frame.contentDocument.getElementById('home-link');
          if (back) {
            back.href = viewerBack.href;
            back.target = '_top';
            back.textContent = '← К карточке';
          }
        }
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
    const path = requestedPath;
    requestedPath = null;
    const route = /^#otkryt-(\d+)$/.exec(location.hash);
    const link = route && links[Number(route[1]) - 1];
    if (link && link.origin === location.origin) {
      // Preserve previously bookmarked picker positions for full-page lessons.
      if (link.hasAttribute('data-open-page')) {
        location.replace(link.href);
        return;
      }
      mount(link, path);
      if (moveFocus) {
        const compact = gallery.contains(link) && viewerTitle.getBoundingClientRect().height < 2;
        (compact ? viewerBack : viewerTitle).focus({ preventScroll: true });
      }
      return;
    }

    clearShelf();
    viewer.hidden = true;
    document.body.classList.remove('home-view-open');
    const target = document.querySelector(':target');
    const previous = displayedLink;
    parkedExercise = gallery.contains(target) && sameExercise(previous) ? previous : null;
    if (!parkedExercise) stage.replaceChildren();
    displayedLink = null;
    if (!moveFocus) return;
    const topic = target?.closest('.picker-topic');
    const section = topic ?? (target && gallery.contains(target) ? gallery : home);
    const opener = isWorkshop(previous) ? document.getElementById(viewerBack.hash.slice(1)) : previous;
    if (opener && section.contains(opener) && opener.getClientRects().length) {
      opener.focus();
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
  <div class="between feet">
    <a id="mxq-schoolPercent" href="/topics/procenty/#change" aria-label="5–6 классы · Задачи на проценты" hidden>5–6 классы</a>
    <a id="mxq-practice" target="_blank" rel="noopener"></a><button class="plain" id="mxq-again">Заново</button>
  </div>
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
  <p>У скидок спросите, что во второй раз принято за 100 %. На весах попросите сделать порции равными, не меняя дробей. В степенях предложите предсказать знак при смене показателя. На графике найдите исчезнувшую точку. В гонке предложите начать с 3, затем с 4. Обязательно ли изменится шаг первого обгона?</p>
  <p>В следующих пяти загадках предложите вернуть часы к трём, изменить ширину клумбы при той же длине забора, найти повторно учтённую пару, снять окрашенные слои куба и узнать, какая часть пруда заросла днём раньше.</p>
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
   <a href="/school-discovery/percent-check.html">Самостоятельно · Задача про воду</a>`;
  const percentRepeat=document.createElement('a');
  percentRepeat.className='mxq-repeat';
  percentRepeat.href='/school-discovery/percent-check.html#week';
  percentRepeat.textContent='Через 5–7 дней · Рюкзак';
  extras.querySelector('.mx-puzzle-guide').append(percentPractice,percentRepeat);
  const fractionLink=original.querySelector('.picker-next-demo');
  if (fractionLink) {
    const next=fold.querySelector('.mx-sixths');
    if(next) next.before(fractionLink);
    else fold.append(fractionLink);
  }
  original.remove();

  const puzzles=[
   {name:'Гонка чисел',href:'/trainers/oge-task14-progressions.html',link:'Прогрессии · ОГЭ № 14',
    title:'Кто впереди после шести шагов?',choices:['+10','×2','Ничья'],right:1,
    teaser:raceTeaser,show:raceExperiment},
   {name:'Две шоколадки',href:'/trainers/oge-basics/fraction-meaning.html?from=chocolate',link:'Часть и целое',
    title:'У кого больше шоколада в граммах?',choices:['У Ани','У Вани','Поровну','Мало данных'],right:3,
    teaser:()=>'<p>Каждый взял часть своей плитки.</p>'+chocolates(),show:guess=>portions(guess===p.right)},
   {name:'Два магазина',href:'/trainers/oge-basics/percentages/percent-change.html#two-changes',link:'ОГЭ · Тренажёр',hash:'#two-shops',
    title:'Какой магазин выгоднее?',choices:['А','Б','Одинаково'],right:0,
    teaser:shopTeaser,show:wallet},
   {name:'Потерянный корень',href:'/trainers/oge-task9-equations.html',link:'Уравнения · ОГЭ № 9',
    title:'Все корни найдены?',choices:['Да','Нет','Не знаю'],right:1,
    teaser:rootTeaser,show:guess=>showZero(guess===p.right)},
   {name:'Минус и скобки',href:'/school/makarychev7/#lesson/p18/2',link:'Степень числа · 7 класс',
    title:'Какое число больше?',choices:['Левое','Равны','Правое'],right:2,
    teaser:signTeaser,show:signExperiment},
   {name:'Часы',href:'/trainers/geometry-7/control-work.html',link:'Углы и треугольники',
    title:'Какой угол между стрелками в 3:30?',choices:['60°','75°','90°'],right:1,
    teaser:()=>clockFace(30,false).picture,show:clockExperiment},
   {name:'Забор и цветы',href:'/trainers/oge-task18-grid.html',link:'Площадь по клеткам',
    title:'Сколько цветов за забором?',choices:['7','15','16'],right:2,
    teaser:gardenTeaser,show:gardenExperiment},
   {name:'Рукопожатия',href:'/trainers/oge-task10-probability.html',link:'Вероятность · ОГЭ № 10',
    title:'Сколько будет рукопожатий?',choices:['6','15','30'],right:1,
    teaser:()=>'<p>Шестеро друзей встретились. Каждый пожал руку каждому ровно один раз.</p>'+web(6,false).picture,show:webExperiment},
   {name:'Окрашенный куб',href:'/trainers/discovery-workshop.html?topic=section&start=practice',link:'Сечения куба',
    title:'Сколько кубиков без краски?',choices:['0','1','6'],right:1,
    teaser:paintTeaser,show:paintExperiment},
   {name:'Кувшинки',href:'/trainers/oge-task14-progressions.html',link:'Прогрессии · ОГЭ № 14',
    title:'Пруд с кувшинками',choices:['10-й','18-й','19-й'],right:2,
    teaser:()=>'<p>Каждый день площадь под кувшинками удваивалась. На 20-й день они покрыли весь пруд. На какой день была занята половина?</p>'+pond(20,false).picture,show:pondExperiment}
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
   if(open){
    const list=$('topicsList'),current=list.querySelector('[aria-current=true]');
    list.scrollTop=current.offsetTop-(list.clientHeight-current.offsetHeight)/2;
    current.focus({preventScroll:true});
   }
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
   $('schoolPercent').hidden=p.hash!=='#two-shops';
   $('again').hidden=true;
   put(bitTitle(p.title)+p.teaser()+opts(p.choices,'try'),focus);
  }
  function shopTeaser(){
    const storefront=(x,label,offer,paper,ink,stripe)=>`<g transform="translate(${x} 1)">
      <rect x="9" y="20" width="154" height="79" rx="9" fill="#002c2b" opacity=".6"/>
      <rect x="9" y="16" width="154" height="79" rx="9" fill="${paper}" stroke="${ink}" stroke-width="2"/>
      <path d="M17 48H155M18 85H154" stroke="${ink}" opacity=".44" stroke-width="1.6" stroke-dasharray="4 4"/>
      ${Array.from({length:7},(_,i)=>{
        const a=12+21*i,b=2+24*i;
        return `<path d="M${a} 8h21L${b+24} 28v3a12 10 0 0 1-24 0v-3Z" fill="${i%2?paper:stripe}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>`;
      }).join('')}
      <circle cx="86" cy="25" r="21" fill="${ink}" stroke="${paper}" stroke-width="2.5"/>
      <text x="86" y="34" font-size="26" fill="#fff">${label}</text>
      <text x="86" y="75" font-size="${x?21:28}" fill="${ink}">${offer}</text>
    </g>`;
    return `<div class="mxq-shops"><p>У тебя 100 ₽. В обоих магазинах товар стоит 100 ₽ до скидок.</p>
    <svg viewBox="0 0 356 102" role="img" aria-label="В магазине А скидка 40 процентов. В магазине Б сначала скидка 20 процентов, затем ещё 20 процентов." font-family="system-ui,sans-serif" text-anchor="middle" font-weight="750">
      ${storefront(0,'А','−40%','#fff0c5','#733512','#ffb940')}
      ${storefront(184,'Б','−20% → −20%','#efe8ff','#4b317d','#b698ff')}
    </svg></div>`;
  }

  function wallet(guess){
    // In each shop, one coin represents one rouble of the original 100.
    function shop(id,letter,x,paper,ink){
      const left=id==='A',coins=[];
      for(let row=0;row<10;row++)for(let col=0;col<10;col++){
        const group=left ? (row>=6?1:0) : row>=8?1:row===7 || (row===6 && col<6)?2:0;
        const slot=left?row-6:row>=8?row-8:row===7?2:3;
        const y=39+row*11.5,dy=160+slot*11.5-y;
        const extra=col>=6 && row===(left?9:6);
        coins.push(`<use href="#mxq-coin" x="${23+col*13}" y="${y}" data-batch="${group}" class="mxq-gold${extra?' mxq-four':''}" style="--dy:${dy}px;--lag:${(slot*10+col)*10}ms"/>`);
      }
      return `<g data-shop="${id}" transform="translate(${x} 0)">
        <rect width="172" height="233" rx="14" fill="#052f30"/>
        <rect width="172" height="29" rx="10" fill="${paper}"/>
        <g fill="${ink}" font-size="18" font-weight="750">
          <text x="20" y="21" text-anchor="middle">${letter}</text>
          <path d="M38 5V24" stroke="${ink}" opacity=".45"/>
          <text x="49" y="21">Цена</text><text id="mxq-pay${id}" x="161" y="21" text-anchor="end"></text>
        </g>
        <rect x="5" y="150" width="162" height="79" rx="10" fill="#17605b" stroke="#63afa1"/>
        <path d="M9 203H163" stroke="#b1ecde" stroke-width="1.3" stroke-dasharray="4 3" opacity=".66"/>
        <g font-weight="700" font-size="18" fill="#ffdf94">
          <text x="14" y="223">Сдача</text><text id="mxq-save${id}" x="157" y="223" text-anchor="end"></text>
        </g>
        ${coins.join('')}
        <g class="mxq-difference" fill="none" stroke-width="2">
          <rect x="94" y="${left?187:100.5}" width="53" height="15" rx="7" stroke="#fff9d8"/>
          ${left?'':'<rect x="94" y="187" width="53" height="15" rx="7" stroke="#ffdf94" stroke-dasharray="3 3"/>'}
        </g>
      </g>`;
    }
    put(bitTitle('Сколько сдачи получишь?')+`<svg id="mxq-coins" viewBox="0 0 356 233" role="img" font-family="system-ui,sans-serif">
      <defs>
        <linearGradient id="mxq-metal" x2=".4" y2="1"><stop stop-color="#fffcc4"/><stop offset=".48" stop-color="#ffda73"/><stop offset="1" stop-color="#ff9b21"/></linearGradient>
        <linearGradient id="mxq-rose" x2=".4" y2="1"><stop stop-color="#ffe5cf"/><stop offset=".48" stop-color="#ff978f"/><stop offset="1" stop-color="#ef4b59"/></linearGradient>
        <g id="mxq-coin">
          <circle r="5.1" cy=".9" fill="#b3681b"/><circle r="4.9" stroke="#fff0ad" stroke-width=".55" style="fill:var(--mxq-face,url(#mxq-metal))"/>
          <path d="M-3 0Q-2.9 -3 .6 -3" stroke="#fffce4" fill="none" stroke-linecap="round" stroke-width="1.2"/>
        </g>
      </defs>
      ${shop('A','А',0,'#ffda87','#653307')}${shop('B','Б',184,'#e3d5ff','#492f71')}
    </svg><p id="mxq-receipt"></p>
    <div class="mxq-wallet-controls"><button type="button" id="mxq-undo" aria-label="На шаг назад">←</button>
      <div id="mxq-base" role="group" aria-label="От какой цены берём вторую скидку в магазине Б?">
        <button type="button" data-base="100">От 100 ₽</button>
        <button type="button" data-base="80">От 80 ₽</button>
      </div>
      <button type="button" id="mxq-cut" class="primary"></button>
      <a id="mxq-discount" class="primary" href="/school-discovery/percent-check.html#skidki">Решить задачу</a>
    </div>`);
    const svg=$('coins'),cut=$('cut'),back=$('undo');
    const title=$('play').querySelector('h2');
    let stage=0;
    function display(next){
      stage=next;
      const a=stage?60:100,b=[100,80,64][stage];
      svg.dataset.stage=String(stage);
      svg.setAttribute('aria-label',`Каждая монета — рубль. Магазин А, цена ${a} ₽, сдача ${100-a} ₽. Магазин Б, цена ${b} ₽, сдача ${100-b} ₽.`);
      svg.querySelectorAll('[data-batch]').forEach(coin=>{
        const group=+coin.dataset.batch;
        coin.classList.toggle('mxq-stash',group>0 && group<=stage);
      });
      $('payA').textContent=a+' ₽';
      $('payB').textContent=b+' ₽';
      $('saveA').textContent=(100-a)+' ₽';
      $('saveB').textContent=(100-b)+' ₽';
      title.textContent=stage===2?(guess===0?'Верно! ':'')+'В магазине А на 4 ₽ дешевле':
        stage===1?'Вторая скидка в магазине Б':'Сколько сдачи получишь?';
      const clue=guess===2?'Оба раза скидка 20 %.':'Первую скидку в магазине Б уже вычли.';
      $('receipt').textContent=[
        'В каждом магазине начинаем со 100 ₽. Одна монета стоит 1 ₽.',
        clue+' От какой цены берём вторые 20 %?',
        'Вторая скидка — 20 % от 80 ₽, то есть 16 ₽. Четыре монеты в рамке магазин А вернёт тебе, а магазин Б оставит в кассе.'
      ][stage];
      $('base').hidden=stage!==1;
      $('discount').hidden=stage!==2;
      cut.hidden=stage===1;
      cut.textContent=stage===0?'Применить скидки':'↻';
      cut.title=stage===0?'Применить скидки':'Вернуть обе цены к 100 ₽';
      cut.setAttribute('aria-label',cut.title);
      cut.classList.toggle('primary',stage===0);
      back.disabled=stage===0;
    }
    $('base').onclick=e=>{
      const choice=e.target.closest('button[data-base]');
      if(!choice)return;
      if(choice.dataset.base==='100'){
        $('receipt').textContent='100 ₽ — цена до первой скидки. Посмотри на ценник Б. От какой суммы теперь нужно взять 20 %?';
        return;
      }
      display(2);
      title.focus({preventScroll:true});
    };
    cut.onclick=()=>{
      display(stage===0?1:0);
      if(stage===1)$('base').querySelector('button').focus({preventScroll:true});
    };
    back.onclick=()=>{
      display(Math.max(0,stage-1));
      if(stage===0)cut.focus({preventScroll:true});
    };
    display(0);
    svg.getBoundingClientRect();
    display(1);
  }

  function portions(yes){
   put(bitTitle(yes?'Верно! Теперь взвесим.':'А если одна плитка тяжелее?')+`<p>Массы плиток в задаче неизвестны. Уравняй порции, меняя массу Ваниной плитки.</p>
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
   return '<p>Старт с 1. За шаг жёлтая машина прибавляет 10, синяя удваивает своё число.</p>'+raceLanes();
  }
  function raceExperiment(guess){
   const choices=(key,first)=>Array.from({length:5},(_,i)=>{
    const n=i+first, start=key==='start';
    const attrs=start?'aria-pressed="'+(n===1)+'"'+(n===2?' id="mxq-raceStart"':''):'';
    return '<button type="button" data-race-'+key+'="'+n+'" '+attrs+' aria-label="'+
     (start?'Старт с '+n:'Шаг '+n)+'">'+n+'</button>';
   }).join('');
   put(bitTitle('Гонка чисел')+`<div class="mx-race-score"><b id="mxq-turnNo"></b><span id="mxq-raceGuess"></span></div>
    ${raceLanes()}
    <div class="mx-race-controls" id="mxq-raceControls">
     <button type="button" id="mxq-raceBack" aria-label="На шаг назад">←</button>
     <button type="button" id="mxq-racePlay">Пауза</button>
     <button type="button" id="mxq-raceStep" aria-label="На шаг вперёд">→</button>
    </div>
    <p id="mxq-lead" role="status" aria-atomic="true"></p>
    <div id="mxq-raceStarts" class="mx-race-choices" role="group" aria-label="Выбери общее стартовое число" hidden>
     <span>Старт</span>${choices('start',1)}
    </div>
    <div id="mxq-raceBets" hidden>
     <p>На каком шаге ×2 впервые обгонит +10?</p>
     <div class="mx-race-choices" role="group" aria-label="Предскажи шаг первого обгона">
      <span>Шаг</span>${choices('guess',2)}
     </div>
    </div>`);
   const board=$('bars'), play=$('racePlay'), back=$('raceBack'), step=$('raceStep');
   const lanes=board.querySelectorAll('.bar'), starts=$('raceStarts'), bets=$('raceBets');
   const controls=$('raceControls'), lead=$('lead'), motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   let startValue=1, turn=0, prediction=null, timer=null;
   const linear=n=>startValue+10*n, doubled=n=>startValue*2**n;
   // Стоп-кадр именно при первом строгом обгоне. У обеих дорожек общая шкала 0…64.
   function overtaken(){return doubled(turn)>linear(turn)}
   function pause(){
    clearInterval(timer);timer=null;
    play.textContent=overtaken()?'Ещё раз':'Пуск';
   }
   function verdict(){
    let note;
    if(prediction===null){
     note=['+10 уступает.','Точно!','Разница — '+(doubled(turn)-linear(turn))+'.'][guess];
    }else if(prediction===turn)note='Точно!';
    else if(prediction<turn)note='На шаге '+prediction+' ещё '+linear(prediction)+' > '+doubled(prediction)+'.';
    else note='Обгон случился раньше!';
    return note+' На шаге '+turn+' удвоение впервые вырвалось вперёд.';
   }
   function paint(){
    const a=linear(turn), b=doubled(turn), done=overtaken();
    $('turnNo').textContent='Шаг '+turn;
    $('raceGuess').textContent=!bets.hidden?'Старт с '+startValue:
     'Прогноз · '+(prediction===null?['+10','×2','ничья'][guess]:'шаг '+prediction);
    $('raceA').textContent=a;$('raceB').textContent=b;
    lanes[0].style.setProperty('--at',a/64*100+'%');
    lanes[1].style.setProperty('--at',b/64*100+'%');
    board.classList.toggle('mx-finish',done);
    back.disabled=turn===0;step.disabled=done;
    if(!timer||done)pause();
    if(done)starts.hidden=false;
    lead.textContent=done?verdict():turn===0?
     (motion.matches&&!timer?'Иди по шагам кнопкой → или нажми «Пуск».':'На старте поровну. Следи за отрывом.') :
     'Впереди +10. Отрыв — '+(a-b)+'.';
    if(done){
     const comparison=document.createElement('b');
     comparison.textContent=linear(turn-1)+' > '+doubled(turn-1)+' → '+a+' < '+b;
     lead.append(' ',comparison);
    }
   }
   function run(){
    if(overtaken())turn=0;
    timer=setInterval(()=>{if(!board.isConnected){dispose();return}turn++;paint()},900);
    play.textContent='Пауза';paint();
   }
   function launch(){
    controls.hidden=lead.hidden=false;bets.hidden=true;
    if(motion.matches)paint();else run();
   }
   function dispose(){
    pause();observer.disconnect();
    window.removeEventListener('pagehide',pause);
    motion.removeEventListener?.('change',pause);
   }
   const observer=new MutationObserver(()=>{if(!board.isConnected)dispose()});
   observer.observe($('play'),{childList:true});
   window.addEventListener('pagehide',pause);
   motion.addEventListener?.('change',pause);
   play.onclick=()=>timer?pause():run();
   back.onclick=()=>{pause();turn--;paint()};
   step.onclick=()=>{pause();turn++;paint()};
   starts.onclick=e=>{
    const btn=e.target.closest('[data-race-start]');
    if(!btn)return;
    pause();startValue=+btn.dataset.raceStart;turn=0;
    for(const b of starts.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===btn));
    controls.hidden=lead.hidden=true;bets.hidden=false;
    paint();
   };
   bets.onclick=e=>{
    const btn=e.target.closest('[data-race-guess]');
    if(!btn)return;
    prediction=+btn.dataset.raceGuess;
    launch();play.focus({preventScroll:true});
   };
   launch();
  }

  function signTeaser(){
    return `<div class="mx-powers"><svg class="mx-power-question" viewBox="0 0 372 104" role="img"
      aria-label="Слева минус перед квадратом трёх. Справа минус три в скобках в квадрате.">
      <g text-anchor="middle" font-size="56" font-weight="700" fill="#fffdf1">
        <text x="82" y="73"><tspan fill="#ffae8e">−</tspan><tspan fill="#9cf5d1">3</tspan>²</text>
        <text x="186" y="65" fill="#ffda89" font-size="40" transform="rotate(-8 186 52)">?</text>
        <text x="295" y="73"><tspan fill="#9cf5d1">(</tspan><tspan fill="#ffae8e">−</tspan><tspan fill="#9cf5d1">3)</tspan>²</text>
      </g>
      <g fill="none" stroke-width="3.1" stroke-linecap="round">
        <path stroke="#9cf5d1" d="M75 83q13 -3 23 0M236 84q49 -5 95 0"/>
        <path class="mx-power-ring" stroke="#ffda89" d="M198 26C163 12 140 63 173 77S234 37 194 27L184 26"/>
      </g>
    </svg></div>`;
  }

  function signExperiment(guess){
    const title = guess===2 ? 'Верно! (−3)² больше' :
      guess===1 ? 'Почему знаки разные?' : 'Где минус останется?';
    let power=2, paired=true;
    const red='#ffab8a', pale='#fffcf2', mint='#9ff7cd', ink='#0e3736';
    function working(){
      const amount=3**power, exponent=['','','²','³','⁴'][power];
      const odd=power%2===1, result=(odd?'−':'+')+amount;
      const factor=p=>Array(power).fill(p).join(' · ');
      const signs=odd?'Пара минусов даёт плюс, а третий минус остаётся.':
        power===2?'Два минуса при умножении дают плюс.':'У каждой пары знак «+». При умножении двух плюсов снова получаем плюс.';
      const desc='Минус перед степенью. −3'+exponent+' = −('+factor('3')+') = −'+amount+
        '. Минус внутри скобок. (−3)'+exponent+' = '+factor('(−3)')+' = '+result+'.';
      // Keep the minus on the lock in exactly the same place for each exponent.
      let factors='', coins='';
      const dx=power===4?48:56;
      const pos=i=>186+(i-(power-1)/2)*dx;
      function coin(x,plus,cls,offset,lag){
        return `<g transform="translate(${x} 150)"><g class="${cls}" style="--mx-dx:${offset}px;--mx-lag:${lag}ms">
          <circle cy="2" r="15" fill="${ink}"/>
          <circle r="15" fill="${plus?mint:red}" stroke="${plus?'#c8ffe6':'#ffd7ae'}" stroke-width="1.4"/>
          <path d="M-7 0H7${plus?'M0 -7V7':''}" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/>
        </g></g>`;
      }
      for(let i=0;i<power;i++){
        const x=pos(i), solo=odd&&i===power-1, delay=i<2?0:270;
        factors+=`<text x="${x}" y="103" font-size="20">(<tspan fill="${red}">−</tspan>3)</text>`;
        if(i)factors+=`<text x="${x-dx/2}" y="104" fill="#ffd17c" font-size="21">·</text>`;
        if(paired&&!solo&&i%2===0){
          const middle=x+dx/2;
          coins+=`<path d="M${x-5} 113 Q${x-5} 122 ${middle} 130 Q${x+dx-5} 122 ${x+dx-5} 113" stroke="#a7f4d3" fill="none" stroke-width="1.8" stroke-linecap="round"/>`;
          coins+=coin(x,false,'mx-power-merge',dx/2,delay)+coin(x+dx,false,'mx-power-merge',-dx/2,delay);
          coins+=coin(middle,true,'mx-power-plus',0,delay);
          if(power>2&&i===0)coins+=`<circle class="mx-power-product" cx="${(middle+(odd?pos(2):pos(2)+dx/2))/2}" cy="150" r="2.5" fill="#ffda89"/>`;
        }else if(!paired||solo){
          coins+=`<path d="M${x-5} 113L${x} 129" stroke="${red}" stroke-width="2" stroke-linecap="round"/>`;
          coins+=coin(x,false,'mx-power-single',0,0);
          if(!paired&&i)coins+=`<circle cx="${x-dx/2}" cy="150" r="2.5" fill="#ffda89"/>`;
        }
      }
      return `<svg class="mx-power-work" viewBox="0 0 372 174" role="img" aria-label="${desc}" text-anchor="middle" font-weight="700" font-size="25" fill="${pale}">
        <text x="37" y="45"><tspan fill="${red}">−</tspan>3${exponent}</text>
        <text x="78" y="45">=</text>
        <g class="mx-power-lock" transform="translate(110 37)">
          <path d="M-8 -8V-14a8 8 0 0 1 16 0V-8" fill="none" stroke="#ffdc9a" stroke-width="4"/>
          <rect x="-15" y="-10" width="30" height="24" rx="6" fill="#833e27"/>
          <rect x="-15" y="-12" width="30" height="24" rx="6" fill="${red}" stroke="#ffdfac" stroke-width="1.4"/>
          <path d="M-7 0H7" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/>
        </g>
        <text x="204" y="45" font-size="23">(${factor('3')})</text>
        <text x="294" y="45">=</text>
        <text class="mx-power-result" x="338" y="46" fill="${red}" font-size="29">−${amount}</text>
        <path d="M8 68H364" stroke="#b7f5de" opacity=".33" stroke-dasharray="3 5"/>
        <text x="37" y="105" font-size="23">(<tspan fill="${red}">−</tspan>3)${exponent}</text>
        <text x="78" y="105">=</text>${factors}
        <text x="294" y="105">=</text>
        <text class="mx-power-result" x="338" y="106" fill="${odd?red:mint}" font-size="29">${result}</text>
        ${coins}
      </svg>
      <p>Сверху возводим в степень только 3. Замок держит минус снаружи. ${paired?signs:'Сколько пар минусов в нижней строке?'}</p>`;
    }
    put(bitTitle(title)+`<div class="mx-power-switch" id="mxq-powers" role="group" aria-label="Показатель степени">
      <button type="button" data-power="2" aria-label="2, квадрат" aria-pressed="true">2</button>
      <button type="button" data-power="3" aria-label="3, куб" aria-pressed="false">3</button>
      <button type="button" data-power="4" aria-label="4, четвёртая степень" aria-pressed="false">4</button>
      <button type="button" id="mxq-pairSigns" aria-controls="mxq-powerWork">Разъединить</button>
    </div><div class="mx-powers" id="mxq-powerWork">${working()}</div>`);
    $('powers').onclick = e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      if(btn===$('pairSigns'))paired=!paired;
      else{
        power=+btn.dataset.power;
        paired=true;
        for(const b of $('powers').querySelectorAll('[data-power]'))b.setAttribute('aria-pressed',String(b===btn));
      }
      $('pairSigns').textContent=paired?'Разъединить':'Собрать пары';
      $('play').querySelector('h2').textContent=power===2?title:power===3?'Почему теперь поровну?':'Четыре минуса. Какой знак?';
      $('powerWork').innerHTML=working();
    };
  }

  // Shared frame for the four experiments that vary one quantity at a time.
  function sceneSVG(drawing,description,height=174){
   return `<svg class="mxq-scene" viewBox="0 0 360 ${height}" role="img" aria-label="${description}">${drawing}</svg>`
  }
  function label(x,y,t,size=20,fill='#f9ffef'){
   return `<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="700">${t}</text>`
  }
  function sliderScene(guess,title,subject,min,max,step,initial,draw){
   const forecast=p.choices[guess];
   put(bitTitle(title)+`<div id="mxq-exhibit"></div>
     <label class="control" for="mxq-adjust">${subject}<input id="mxq-adjust" type="range" min="${min}" max="${max}" step="${step}" value="${initial}"><output for="mxq-adjust" id="mxq-setting"></output></label>
     <p class="mxq-answer" id="mxq-note" role="status"></p>`);
   const input=$('adjust');
   function update(){
    const n=+input.value;
    const {picture,value,remark}=draw(n);
    $('exhibit').innerHTML=picture;
    $('setting').textContent=value;
    input.setAttribute('aria-valuetext',value);
    const response=guess===p.right?'Верно! ':'Твой прогноз — '+forecast+'. ';
    $('note').textContent=(n===initial?response:'')+remark;
   }
   input.oninput=update;
   update()
  }

  function polar(deg,r){
   const angle=deg*Math.PI/180;
   return [Math.sin(angle)*r,-Math.cos(angle)*r].map(x=>Math.round(x*100)/100)
  }
  function clockFace(minutes,answer){
   const h=90+minutes/2,m=minutes*6;
   const diff=(m-h+540)%360-180, angle=Math.abs(diff);
   const asDegrees=a=>String(a).replace('.',',')+'°';
   const time=minutes===60?'4:00':'3:'+String(minutes).padStart(2,'0');
   const ticks=Array.from({length:60},(_,i)=>`<path d="M0 -72v${i%5?3:7}" transform="rotate(${6*i})" stroke="${i%5?'#648e92':'#e9fff3'}" stroke-width="${i%5?1:2.4}"/>`).join('');
   const numerals=Array.from({length:12},(_,i)=>{
    const [x,y]=polar(i*30,57);
    return label(x,y+5,i||12,15)
   }).join('');
   const sector=answer?`<path d="M0 0 L${polar(h,39)} A39 39 0 0 ${diff>0?1:0} ${polar(m,39)}Z" fill="#ffcf6952" stroke="#ffe08c" stroke-width="1.5"/>`:'';
   const right=angle===90?`<path d="M0 -12h12v12" fill="none" stroke="#fff" stroke-width="2"/>`:'';
   const picture=sceneSVG(`<g transform="translate(97 86)">
     <circle r="78" fill="#0f3041" stroke="#e8b467" stroke-width="5"/>
     ${ticks}${numerals}${sector}
     <g stroke-linecap="round"><path d="M0 0L${polar(h,32)}" stroke="#ffc167" stroke-width="7"/>
     <path d="M0 0L${polar(m,44)}" stroke="#83ffde" stroke-width="4"/></g>
     ${right}<circle r="5" fill="#fffceb"/></g>
     ${label(266,57,time,28)}${label(266,91,'Меньший угол',16,'#c5e3dc')}
     ${label(266,138,answer?asDegrees(angle):'?',39,'#ffcf78')}`,time+(answer?', меньший угол '+asDegrees(angle):', найди меньший угол'));
   return {picture,value:time,remark:minutes===30?
    'За полчаса короткая стрелка ушла от тройки на 15°. Осталось 90° − 15° = 75°.':
    'Считаем от 12 по часовой стрелке. Короткая стрелка прошла '+asDegrees(h)+', длинная — '+asDegrees(m)+'. Меньший угол равен '+asDegrees(angle)+'.'}
  }
  function clockExperiment(guess){
   sliderScene(guess,'Часовая стрелка тоже идёт','Время',0,60,5,30,n=>clockFace(n,true))
  }

  function garden(width,answer){
   const length=8-width,count=length*width;
   const cell=31,x=180-length*cell/2,y=87-width*cell/2;
   const flowers=Array.from({length:count},(_,k)=>{
    const col=k%length,row=Math.floor(k/length);
    const flower=`<g transform="translate(15.5 15.5)"><g class="mxq-bloom" style="--delay:${k*25}ms">
     ${Array.from({length:6},(_,j)=>`<ellipse cy="-5.6" rx="3.2" ry="5" transform="rotate(${j*60})" fill="${(row+col)%2?'#fda693':'#fffae1'}"/>`).join('')}
     <circle r="4" fill="#ffb935"/></g></g>`;
    return `<g transform="translate(${col*cell} ${row*cell})"><rect width="31" height="31" stroke="#75bc86" fill="#236650"/>${flower}</g>`
   }).join('');
   const boundary=`<rect width="${length*cell}" height="${width*cell}" stroke="#ffce82" fill="none" stroke-width="4"/>
    <path d="M0 8H8V0" stroke="#fff" stroke-width="1.5" fill="none"/>`;
   return {picture:sceneSVG(`<g transform="translate(${x} ${y})">${flowers}${boundary}</g>
    ${label(180,y-7,length+' м',16,'#ffdc9e')}${label(x-29,92,width+' м',16,'#ffdc9e')}
    ${answer?label(180,y+width*cell+21,count+' м²',19):''}`,
    'Клумба '+width+' на '+length+' метров'+(answer?', площадь '+count+' м²':'')),
    value:width+' м',remark:width===4?'Получился квадрат! На тех же 16 м забора поместилось 16 цветов вместо 7.':
     'Длина забора прежняя. Сейчас '+width+' × '+length+' = '+count+' м². Попробуй сделать клумбу шире.'}
  }
  function gardenTeaser(){
   return '<p>Из 16 м забора сделаем прямоугольную клумбу. По цветку на 1 м². Сколько цветов поместится максимум?</p>'+garden(1,false).picture
  }
  function gardenExperiment(guess){
   sliderScene(guess,'Один забор, разные площади','Ширина',1,4,1,4,n=>garden(n,true))
  }

  function web(n,all){
   const locations=Array.from({length:n},(_,i)=>polar(i*360/n,65));
   const lines=[],dots=[];
   locations.forEach(([x,y],i)=>{
    for(let j=i+1;j<(all?n:Math.min(n,2));j++){
     lines.push(`<path class="mxq-cord" d="M${x} ${y}L${locations[j]}" pathLength="1" style="--delay:${lines.length*48}ms" stroke="${i%2?'#ffc66d':'#69ead5'}" fill="none" stroke-width="2"/>`)
    }
    dots.push(`<circle cx="${x}" cy="${y}" r="14" fill="${i%2?'#ffcb76':'#8cf2cf'}" stroke="#103646" stroke-width="2"/>`+label(x,y+5,i+1,15,'#113444'))
   });
   const total=n*(n-1)/2;
   return {picture:sceneSVG(`<g transform="translate(103 87)">${lines.join('')}${dots.join('')}</g>
    ${label(265,48,n+' друзей',21)}${label(265,98,all?total:'?',42,'#ffcd78')}
    ${label(265,128,(total===21?'рукопожатие':'рукопожатий'),16,'#c1f6e7')}`,n+' друзей. '+(all?total+(total===21?' пара':' пар'):'Показана первая пара')),
    value:n+' чел.',remark:'У каждого по '+(n-1)+' '+(n===5?'рукопожатия':'рукопожатий')+'. Каждую пару посчитали дважды. '+n+' · '+(n-1)+' : 2 = '+total+'.'}
  }
  function webExperiment(guess){
   sliderScene(guess,'Одна линия — одна пара','Друзья',5,9,1,6,n=>web(n,true))
  }

  function pond(day,answer){
   const cells=2**(day-16), fraction=day===20?'Весь пруд':'1/'+(16/cells);
   const leaves=Array.from({length:cells},(_,i)=>{
    const x=i%4*37,y=Math.floor(i/4)*37;
    return `<g transform="translate(${x} ${y})"><g class="mxq-leaf" style="--delay:${i*27}ms">
     <rect width="37" height="37" fill="${i%3?'#187961':'#23775c'}"/>
     <g transform="translate(18.5 18.5) rotate(${i*73})">
     <path d="M0 0L16 -5A17 17 0 1 0 16 5Z" fill="${i%2?'#9ddb70':'#76c976'}" stroke="#247757" stroke-width="1.2"/>
     <path d="M-14 0H0M-7 0l-4 -7M-6 0l-4 8" fill="none" stroke="#398764"/>
     ${i%3===0?'<path d="M-1 -12Q11 -4 0 8Q-10 0 -1 -12M-12 -5Q1 -5 0 8Q-11 9 -12 -5M12 -5Q1 -5 0 8Q11 9 12 -5" fill="#ffe5f3"/><circle cy="3" r="4" fill="#ffbd48"/>':''}</g></g></g>`
   }).join('');
   const waves=Array.from({length:4},(_,i)=>`<path d="M8 ${22+37*i}q8 -6 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke="#63ccd4" fill="none"/>`).join('');
   return {picture:sceneSVG(`<g transform="translate(24 13)"><rect width="148" height="148" fill="#126183"/>${waves}${leaves}
    <rect width="148" height="148" fill="none" stroke="#b6f7e6" stroke-width="2"/>
    <path d="M0 9H9V0" stroke="white" fill="none" stroke-width="1.6"/></g>
    ${label(261,53,'День '+day,20)}${label(261,95,fraction,27,'#ffda84')}
    ${label(261,128,answer?cells+' из 16':'А половина?',17,'#bcf9ec')}`,
    'День '+day+', занято '+cells+' из 16 равных участков воды'),
    value:day+'-й',remark:day===19?'Удвои половину — получишь целое. Передвинь ползунок на день вперёд.':
    day===20?'Сегодня занят весь пруд. Какую часть пруда занимали кувшинки вчера?':
    'Занято '+fraction+' пруда. Сдвинь ползунок на один день вправо и посмотри, как удвоится площадь.'}
  }
  function pondExperiment(guess){
   sliderScene(guess,'Отмотаем на сутки назад','День',16,20,1,19,n=>pond(n,true))
  }

  function paintTeaser(){
    const cube=`<path d="M0 -60L52 -30 0 0 -52 -30Z" fill="#98ebff"/>
      <path d="M-52 -30L0 0V60L-52 30Z" fill="#46bde9"/>
      <path d="M52 -30L0 0V60L52 30Z" fill="#287cd8"/>`;
    const cuts=[1,2].map(i=>{
      const w=52*i/3,h=10*i;
      return `<path d="M${w} ${h-60}l-52 30v60 M${-w} ${h-60}l52 30v60 M-52 ${2*h-30}l52 30 52 -30"/>`;
    }).join('');
    return `<p>Куб покрасили со всех сторон, а потом разрезали на 27 одинаковых кубиков.</p>
      <svg class="mx-paint-teaser" viewBox="0 0 360 139" role="img" aria-label="Слева куб, покрашенный снаружи. Справа тот же куб после разрезания. Вдоль каждого ребра три кубика.">
      <g stroke="#092e3d" stroke-width="1.8" stroke-linejoin="round">
        <g transform="translate(80 69)">${cube}</g>
        <g transform="translate(280 69)">${cube}<g stroke-width="2.3" fill="none">${cuts}</g></g>
      </g>
      <g transform="translate(68 25) rotate(29)" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-25 0H-31V18H0V30" stroke="#224c6a" stroke-width="4" fill="none"/>
        <rect x="-25" y="-9" width="51" height="18" rx="4" fill="#2384d8" stroke="#143e63" stroke-width="2"/>
        <path d="M-21 -5H20" stroke="#9de7ff" stroke-width="3"/>
        <rect x="-5" y="26" width="10" height="25" rx="4" fill="#ffbc57" stroke="#713a1e" stroke-width="2"/>
      </g>
      <path d="M148 75Q181 68 212 75M202 64L214 75 199 83" stroke="#ffda86" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="180" y="55" text-anchor="middle" fill="#fffdeb" font-size="20" font-weight="700">3×3×3</text></svg>`;
  }

  function paintExperiment(guess){
    let n=3, open=true;
    const title=['Что спрятано в центре?','Верно, один в центре!','У куба шесть граней. А внутри?'][guess];
    put(bitTitle(title)+`<div id="mxq-paintStage"></div>
      <div id="mxq-paintTools" role="group" aria-label="Число кубиков вдоль ребра">
        ${[3,4,5].map(k=>`<button type="button" data-paint-size="${k}" aria-label="${k} вдоль ребра">${k}</button>`).join('')}
        <button type="button" id="mxq-paintToggle" aria-controls="mxq-paintStage"></button>
      </div><p id="mxq-paintNote"></p>`);
    const stage=$('paintStage'), toggle=$('paintToggle'), tools=$('paintTools');
    // Project three equal orthogonal edges at 30°, 150° and −90°.
    // Increasing x+y+z paints pieces from the far corner towards the viewer.
    function block(side,depth,step,ox,oy,shell){
      const h=step/Math.sqrt(3), cubes=[];
      for(let z=0;z<depth;z++)for(let y=0;y<side;y++)for(let x=0;x<side;x++){
        const a=x-y,b=x+y-side+1-2*z+depth-1;
        const dx=a*step, dy=b*h;
        const skin=shell&&[x,y,z].some(v=>v===0||v===side-1);
        const top=shell&&z===depth-1, left=shell&&y===side-1, right=shell&&x===side-1;
        const cls=skin?'mx-paint-skin':shell?'mx-paint-core':'mx-paint-slice';
        const motion=skin?` style="--px:${dx*.40}px;--py:${dy*.38}px;--wait:${(3*side-3-x-y-z)*32}ms"`:'';
        cubes.push({order:x+y+z,svg:`<g transform="translate(${ox+dx} ${oy+dy})"><g class="${cls}"${motion}>
          <path d="M0 ${-2*h}l${step} ${h}L0 0 ${-step} ${-h}Z" fill="${top?'#98ebff':'#ffe197'}"/>
          <path d="M0 0l${-step} ${-h}v${2*h}L0 ${2*h}Z" fill="${left?'#46bde9':'#ffb54c'}"/>
          <path d="M0 0l${step} ${-h}v${2*h}L0 ${2*h}Z" fill="${right?'#287cd8':'#e98539'}"/>
        </g></g>`});
      }
      return cubes.sort((a,b)=>a.order-b.order).map(c=>c.svg).join('');
    }
    function draw(){
      const k=n-2, total=k**3, rowH=181/k;
      const width=Math.min(47,rowH*.73*k/(k+1));
      const slices=Array.from({length:k},(_,i)=>{
        const y=99+(i-(k-1)/2)*rowH;
        return `<g class="mx-paint-layer" style="--delay:${i*90}ms">
          ${block(k,1,width/k,257,y,false)}
          <text x="327" y="${y+7}" stroke="none" fill="#fff9df" font-size="23" text-anchor="middle" font-weight="700">${i?'+ ':''}${k*k}</text>
        </g>`;
      }).join('');
      stage.innerHTML=`<svg viewBox="0 0 360 198" role="img" aria-label="Куб ${n} на ${n} на ${n}. Внутри ${k} × ${k} × ${k}. Справа внутренние кубики по слоям.">
        <g stroke="#0b3640" stroke-width="1.55" stroke-linejoin="round">
          <path d="M89 14L162.6 56.5V141.5L89 184 15.4 141.5V56.5Z M89 184V99L15.4 56.5M89 99L162.6 56.5 M89 14V99L15.4 141.5M89 99L162.6 141.5"
            stroke="#a4e2f4" opacity=".72" stroke-dasharray="4 4" fill="none"/>
          ${block(n,n,73.61/n,89,99,true)}
          <path d="M176 99H202l-8 -7M202 99l-8 7" stroke="#ffda86" stroke-width="3" fill="none" stroke-linecap="round"/>
          ${slices}
        </g>
      </svg>
      <div class="mx-paint-total"><span>${n} × ${n} × ${n}</span><span>Без краски · ${k}³ = <b id="mxq-paintCount">${total}</b></span></div>`;
      for(const b of tools.querySelectorAll('[data-paint-size]'))b.setAttribute('aria-pressed',String(+b.dataset.paintSize===n));
      $('play').querySelector('h2').textContent=n===3?title:'А если по '+n+' вдоль ребра?';
      $('paintNote').textContent='Снимаем наружный слой. Внутри '+(k===1?'один кубик.':k===2?'два слоя по 4 кубика.':'три слоя по 9 кубиков.');
      state();
    }
    function state(){
      stage.classList.toggle('mx-paint-open',open);
      toggle.textContent=open?'Собрать куб':'Снять слой';
    }
    tools.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      if(btn===toggle){open=!open;state();return}
      n=+btn.dataset.paintSize;open=true;draw();
    };
    draw();
  }

  area.addEventListener('click',e=>{
   const choice=e.target.closest('button[data-try]');
   if(!choice)return;
   $('again').hidden=false;
   p.show(+choice.dataset.try);
  });

  function openPuzzleLink(){
    const index=puzzles.findIndex(item=>item.hash===location.hash);
    if(index<0)return false;
    start(index,false);
    $('play').querySelector('h2').focus({preventScroll:true});
    $('riddle').scrollIntoView({block:'start'});
    return true;
  }
  if(!openPuzzleLink())start(0,false);
  window.addEventListener('hashchange',openPuzzleLink);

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
      'Плоскость проходит через <b>три вершины куба</b>. В каждой сходятся три ребра. У плоскости с девятью из двенадцати рёбер всего три общие точки. Каждая короткая сторона сжалась в точку.' :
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
