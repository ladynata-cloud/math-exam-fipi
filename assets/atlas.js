// Enhance existing links, including their in-page handlers and private cabinet target.
(() => {
  'use strict';
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const body = document.body;
  if ((path!=='/catalog/' && new URLSearchParams(location.search).has('exam')) || !body || path.startsWith('/lessons/') || self !== top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
      window.OgeCourseSharedMode || window.MathExamLearning?.managed || body.dataset.profileBoard ||
      body.dataset.mxShelf || new URLSearchParams(location.search).size && [...new URLSearchParams(location.search).keys()]
        .some(key => /^(?:embed|embedded|board|print|preview|offline|room|teacher|learning|groupLesson|g7-board|private|homework|edition|mode|wl|projector)$/i.test(key))) return;

  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const href = (url, text) => {
    const el = node('a', text);
    el.href = url;
    return el;
  };
  const set = '/school-discovery/class-set.html';
  // Keep the public shortcut in handouts compatible with the old shop anchor.
  const classroom=new URLSearchParams(location.search).get('c');
  if (path==='/' && location.hash==='#two-shops' && /^1[qs][01][0-9a-z]abc$/.test(classroom)) {
    location.replace(set+'?c='+classroom+'#two-shops');
    return;
  }
  const route = '/#learning-journey';
  const exam = path === '/' ? '#ekzameny' : '/#ekzameny';
  const parent = '/lessons/diagnostika/';
  const workshop = '/pedagogam/';
  const week = '/trainers/oge-1-5-trainers/practice-1-5-map.html#week';
  const style = '/assets/atlas.css';
  if (!document.querySelector('link[href="' + style + '"]')) {
    const link = node('link');
    link.rel = 'stylesheet';
    link.href = style;
    document.head.append(link);
  }
  body.dataset.atlas = /^(?:\/|\/(?:pedagogam|vpr|oge|ege-baza|ege-profil|topics|novinki|lessons|books|courses|trainers|foundations|geometry-course)\/)$/.test(path)
    || path.startsWith('/topics/') ? 'hub' : 'lesson';

  function navigation() {
    const menu = document.querySelector('header.site-header .container > nav.site-nav');
    if (path.startsWith('/trainers/') && path !== '/trainers/' && !menu?.closest('#mx-shell')) return;
    if (!menu || menu.classList.contains('atlas-menu') || !menu.querySelector('a') ||
        menu.querySelector('button, input, select') || menu.querySelector(':scope > :not(a, .mx-hub-more)')) return;
    // A native return must remain a single, visible link even when the menu closes.
    const homeLink=menu.querySelector('a[data-mathexam-home-link][href="/"]');
    if (homeLink) {
      const logo=menu.parentElement.querySelector(':scope > a.logo[href="/"]');
      if (!logo) return;
      homeLink.setAttribute('aria-label','MathExam · '+homeLink.textContent.trim());
      homeLink.className=logo.className;
      homeLink.replaceChildren(...logo.childNodes);
      logo.replaceWith(homeLink);
    }
    const saved = new Map([...menu.querySelectorAll('a[href]')].map(a => [a.getAttribute('href'),a]));
    const cabinet = 'https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route';
    const groups = [
      [['/trainers/','Темы и классы'],['/catalog/','Единый каталог · все форматы'],['/praktika/','Практикум'],['/#laboratoriya','Загадки и открытия'],['/courses/','По учебнику и классу'],['/topics/','Разборы по темам'],
        ['/foundations/','Основы математики · 5–8 классы'],['/novinki/','Новинки'],['/books/','Книги']],
      [[exam,'ОГЭ и ЕГЭ'],['/oge/','ОГЭ по математике'],['/zadaniya/','Все задания по номерам'],[week,'Неделя ОГЭ · № 1–5'],
        ['/ege-baza/','ЕГЭ · база'],['/ege-profil/','ЕГЭ · профиль'],['/vpr/','ВПР'],['/mcko/','МЦКО']],
      [[workshop,'Учителям'],[workshop+'web-coding/','Мастерская веб-кодинга'],
        [workshop+'diagnostika/','Задачи на типичные ошибки'],[workshop+'konstruktor/','Свой тренажёр без кода'],
        [set,'Собрать пятиминутку'],[workshop+'50-trenazherov/','50 тренажёров'],
        [workshop+'deepseek/','Курс веб-кодинга с DeepSeek'],[workshop+'#materialy','Материалы и файлы']],
      [[route,'Мой маршрут'],['/progress/','Мой прогресс · перенос'],[parent,'Диагностика из 4 задач'],['/likbez/rentgen-scheta.html','Рентген счёта · 8 примеров'],[cabinet,'Мой кабинет']],
      [['/lessons/','Занятия с автором'],[parent+'#parents','Родителям · с чего начать'],
        ['/lessons/#formats','Форматы и цены']]
    ];
    const used = new Set(groups.flat().map(([url])=>url));
    for (const [url,a] of saved) if (!used.has(url)) groups[0].push([url,a.textContent.trim()]);
    const sections = groups.map((entries, index) => {
      const block = node('div');
      block.className = 'atlas-section';
      const panel = node('div');
      panel.className = 'atlas-panel';
      panel.id = 'atlas-section-' + index;
      panel.hidden = true;
      const toggle = node('button');
      toggle.type = 'button';
      toggle.setAttribute('aria-controls', panel.id);
      toggle.setAttribute('aria-label','Развернуть раздел «' + entries[0][1] + '»');
      toggle.setAttribute('aria-expanded','false');
      entries.forEach(([url,title], j) => {
        const a = saved.get(url) || href(url,title);
        a.textContent = title;
        if (url === path) a.setAttribute('aria-current','page');
        if (url === cabinet) {
          a.target='_blank';
          a.rel='noopener noreferrer';
          a.setAttribute('aria-label','Мой кабинет (в новой вкладке)');
        }
        if (!j) block.append(a,toggle,panel);
        else panel.append(a);
        if (a.getAttribute('aria-current') === 'page') block.classList.add('active');
      });
      return {block,panel,toggle};
    });
    let current;
    function close() {
      if (!current) return;
      current.panel.hidden = true;
      current.toggle.setAttribute('aria-expanded','false');
      current = null;
    }
    for (const item of sections) {
      item.toggle.addEventListener('click',() => {
        const opened = current === item;
        close();
        if (opened) return;
        current = item;
        item.toggle.setAttribute('aria-expanded','true');
        item.panel.hidden = false;
      });
    }
    const header = menu.closest('header');
    const wrap = menu.parentElement;
    let mobile = wrap.querySelector('.mx-menu-toggle');
    if (!mobile) {
      mobile = node('button','Разделы');
      mobile.className = 'mx-menu-toggle';
      mobile.type = 'button';
      menu.id ||= 'mx-sections';
      mobile.setAttribute('aria-expanded','false');
      mobile.setAttribute('aria-controls',menu.id);
      menu.before(mobile);
      mobile.addEventListener('click',() => {
        mobile.setAttribute('aria-expanded',String(mobile.getAttribute('aria-expanded') !== 'true'));
      });
    }
    header.classList.add('atlas-header');
    menu.classList.add('atlas-menu');
    menu.replaceChildren(...sections.map(s=>s.block));
    header.addEventListener('keydown',e => {
      if (e.key !== 'Escape') return;
      if (current) {
        current.toggle.focus();
        close();
      } else if (mobile.getAttribute('aria-expanded') === 'true') {
        mobile.setAttribute('aria-expanded','false');
        mobile.focus();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    },true);
    document.addEventListener('click',e => {
      if (current && (!current.block.contains(e.target) || e.target.closest('a'))) close();
      if (!header.contains(e.target) || menu.contains(e.target) && e.target.closest('a')) mobile.setAttribute('aria-expanded','false');
    });
    document.addEventListener('focusin',e => {
      if (current && !current.block.contains(e.target)) close();
      if (!header.contains(e.target)) mobile.setAttribute('aria-expanded','false');
    });
  }
  window.MathExamAtlasMenu = navigation;
  // School search enriches the header once on these five hubs. Integrate afterwards.
  const search = document.getElementById('mx-school-script');
  if (search && ['catalog','courses','teacher','topics','vpr'].includes(body.dataset.mxSchool) &&
      !document.querySelector('.mx-hub-nav')) {
    search.addEventListener('load',navigation,{once:true});
    search.addEventListener('error',navigation,{once:true});
  } else navigation();

  // Authored exercise layouts retain the original first screen. Reuse the
  // existing, isolated home-return strip instead of floating over the diagram.
  const home = document.getElementById('mathexam-home-navigation');
  if (!home || document.getElementById('atlas-tools')) return;
  const tools = node('div');
  tools.id = 'atlas-tools';
  // Reserve the bottom edge for the school navigator on a short screen.
  const assistant=document.getElementById('maxexam-public-assistant');
  if (assistant) tools.dataset.launcher='present';
  tools.style.cssText = home.style.cssText;
  const shadow = tools.attachShadow({mode:'open'});
  const nav = node('nav');
  nav.setAttribute('aria-label','По школе и для урока');
  shadow.append(nav);
  // The roads sheet mounts after the home link on DOMContentLoaded.
  // Keep the lesson tools in the footer so variant controls stay in view.
  if ((body.dataset.practicalPage === 'roads-grid' || body.dataset.atlasTools === 'footer') && home.parentElement === body) {
    body.append(tools);
  } else {
    home.after(tools);
  }
  nav.dataset.atlas = 'school';
  const sheet = node('style',`
    :host{color-scheme:light}*{box-sizing:border-box}
    @media print{:host{display:none!important}}
    nav[data-atlas] a{display:inline-flex;align-items:center;text-decoration:none}
    nav[data-atlas]{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 12px;
      background:#fcfaf5;color:#122e42;padding:16px 12px;border-block:1px solid #d5ded9}
    :host([data-launcher]) nav[data-atlas]{padding-bottom:calc(100px + env(safe-area-inset-bottom,0px))}
    nav[data-atlas] :is(a,button){font:600 15px/1.3 system-ui,sans-serif;cursor:pointer;margin:0;border:0;
      background:none;color:#125867;min-height:44px;border-radius:9px;padding:10px;max-width:100%}
    nav[data-atlas] a:first-child,nav[data-atlas] button{background:#e4f1eb;color:#086457}
    nav[data-atlas] :is(a,button):hover{background:#d8eae8}
    nav[data-atlas] button:focus-visible{outline:3px solid #a64710}
    @media(max-width:560px){nav[data-atlas]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(112px,40%)),1fr));gap:5px;overflow-wrap:anywhere}nav[data-atlas] a{justify-content:center;text-align:center}}
  `);
  shadow.append(sheet);
  nav.append(href('/trainers/','Темы и классы'),href('/#ekzameny','ОГЭ и ЕГЭ'),
    href(workshop,'Учителям'),href(route,'Мой маршрут'),href(parent+'#parents','Родителям'),href('/lessons/','Занятия с автором'));
  if (body.dataset.atlas === 'lesson' || /^(?:\/oge|\/ege-baza|\/ege-profil|\/foundations|\/pedagogam)\/$/.test(path)) {
    const launch = node('button','Для урока · QR и доска');
    launch.type='button';
    nav.prepend(launch);
    launch.addEventListener('click',async () => {
      launch.disabled = true;
      try {
        if (!window.MathExamAids) await new Promise((resolve,reject) => {
          const script = node('script');
          script.src = '/assets/atlas-aids.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
        window.MathExamAids.lesson(launch);
      } catch { launch.textContent = 'Повторить загрузку инструментов'; }
      finally { launch.disabled = false; }
    });
  }
})();
