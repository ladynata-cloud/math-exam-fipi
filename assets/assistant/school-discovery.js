/* One search engine, several entrances. Catalogue matches can be accompanied by
   fixed local teaching tools. Never modify grades, attempts or book state. */
(function () {
  'use strict';
  const page = document.body.dataset.mxSchool;
  const pending = page === 'home' && document.querySelector('#vybor .mx-find-pending');
  const api = window.MathExamPublicAssistantData;
  if (!page || !api || !Array.isArray(api.catalogue) || typeof api.respond !== 'function') return;
  const one = selector => document.querySelector(selector);
  function node(tag, type, text) {
    const n = document.createElement(tag);
    if (type) n.className = type;
    if (text) n.textContent = text;
    return n;
  }
  function button(type, label) {
    const b = node('button', type, label);
    b.type = 'button';
    return b;
  }
  // The loader also runs the search in the embedded catalogue. Its parent
  // already has navigation. Do not add header controls to that catalogue.
  const hub = ['catalog','courses','topics','teacher','vpr'].includes(page);
  const menu = one(page === 'vpr' ? 'header.vpr-header .vpr-wrap > nav'
    : 'header.site-header .container > nav.site-nav');
  function publicHeader() {
    if (window.self !== window.top || document.body.dataset.mxShelf ||
        window.MathExamBookEdition || window.OgeCourseSharedMode ||
        window.MathExamLearning?.managed || document.body.dataset.profileBoard) return false;
    const params = new URLSearchParams(location.search);
    return !['embed','embedded','board','print','preview','offline','room','teacher',
      'learning','groupLesson','g7-board','exam','private','homework'].some(key => params.has(key));
  }
  function schoolSections(nav) {
    const existing = new Map([...nav.querySelectorAll(':scope > a[href]')].map(a => [a.getAttribute('href'), a]));
    const account = existing.has('/learning/') ? '/learning/' : api.catalogue.find(cabinet)?.url;
    if (!account) return;
    const sections = [
      ['/trainers/', 'Все тренажёры'], ['/courses/', 'По учебнику'], ['/#ekzameny', 'Экзамены'],
      ['/pedagogam/', 'Учителям'], [account, 'Мой кабинет'], ['/lessons/', 'Репетитор']
    ];
    const main = sections.map(([url, title]) => {
      const a = existing.get(url) || node('a');
      existing.delete(url);
      a.href = url;
      a.textContent = title;
      if (url === location.pathname.replace(/\/index\.html$/, '/')) a.setAttribute('aria-current','page');
      if (url === account && url !== '/learning/') {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', 'Мой кабинет (откроется в новой вкладке)');
      }
      return a;
    });
    // Keep the original local routes, including the board and the individual
    // exam courses. The native disclosure is part of the same navigation.
    const more = node('details', 'mx-hub-more');
    const summary = node('summary', '', 'Ещё');
    const group = node('div', 'mx-hub-links');
    for (const [url, title] of [['/topics/', 'Разборы тем'], ['/vpr/', 'ВПР'], ['/mcko/', 'МЦКО']]) {
      if (existing.has(url)) continue;
      const a = node('a','',title);
      a.href = url;
      existing.set(url,a);
    }
    group.append(...existing.values());
    more.append(summary,group);
    if (page === 'vpr') {
      const hero = one('.vpr-hero');
      if (hero && !hero.querySelector('a[href="/mcko/"]')) {
        const link = node('a', '', 'МЦКО по математике · 4–11 классы →');
        link.href = '/mcko/';
        hero.append(link);
      }
      nav.closest('header').classList.add('site-header');
      nav.parentElement.classList.add('container');
      nav.classList.add('site-nav');
    }
    nav.classList.add('mx-hub-nav');
    nav.replaceChildren(...main,more);
    more.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !more.open) return;
      event.preventDefault();
      event.stopPropagation();
      more.open = false;
      summary.focus();
    });
    document.addEventListener('click', event => {
      if (more.open && !more.contains(event.target)) more.open = false;
    });
    more.addEventListener('focusout', event => {
      if (event.relatedTarget && !more.contains(event.relatedTarget)) more.open = false;
    });
  }
  if (menu && (hub ? publicHeader() : ['home','basics','percent'].includes(page))
      && !menu.parentElement.querySelector('button, [aria-controls]')) {
    if (hub) schoolSections(menu);
    const toggle = button('mx-menu-toggle','Разделы');
    menu.id ||= 'mx-sections';
    toggle.setAttribute('aria-controls',menu.id);
    toggle.setAttribute('aria-expanded','false');
    menu.before(toggle);
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded') !== 'true'));
    });
    menu.parentElement.addEventListener('keydown',event => {
      if (event.key === 'Escape' && toggle.offsetWidth && toggle.getAttribute('aria-expanded') === 'true') {
        event.preventDefault();
        toggle.setAttribute('aria-expanded','false');
        toggle.focus();
      }
    });
  }
  function cabinet(entry) {
    return entry && entry.id === 'cabinet' &&
      entry.url === 'https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route';
  }
  function safe(entry) {
    if (cabinet(entry)) return true;
    // The identity of a lesson is its reviewed URL including the query/hash,
    // never a URL taken from the search input or an assistant message.
    if (!entry || !/^\/(?!\/)/.test(entry.url) || /[\\\s\u0000-\u001f]/.test(entry.url)) return false;
    try { return new URL(entry.url, location.href).origin === location.origin; }
    catch (_) { return false; }
  }
  const entries = new Map(api.catalogue.filter(safe).map(row => [row.url, row]));
  const byID = new Map([...entries.values()].map(row => [row.id, row]));
  function link(entry, title) {
    const a = node('a', 'mx-route ym-disable-tracklink ym-disable-clickmap');
    a.href = entry.url;
    if (entry.ref) a.dataset.bookRef = JSON.stringify(entry.ref);
    if (cabinet(entry)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', entry.title + ' (откроется в новой вкладке)');
    }
    a.append(node('span', '', title || entry.title));
    const arrow = node('span', 'mx-arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    a.append(arrow);
    return a;
  }
  function destination(key) { return entries.get(key) || byID.get(key); }
  function getAnswer(text, dialog) {
    if (!text || text.length > 400) return;
    try { return api.respond({ text, pathname: location.pathname, dialog }); }
    catch (_) { return; }
  }
  // Keep the shared assistant's safety and exam decisions. Load the public
  // textbook index only on demand. A failed request leaves the usual links.
  async function resolve(text, dialog) {
    const answer = getAnswer(text, dialog);
    if (!answer || dialog || !['home','catalog','courses'].includes(page) ||
        ['privacy','cabinet','teacher-materials','tutor','progress','parent-progress'].includes(answer.kind)) return answer;
    if (!['textbook','textbooks','unknown','clarify'].includes(answer.kind) &&
        !/мерзляк|виленкин|петерс[ое]н|дорофеев|макарычев|никольск|симметри|§|№|номер|пункт|п\.|стр\.|с\./i.test(text))
      return answer;
    try {
      const {searchBooks} = await import('./book-search.js?v=20261226');
      return await searchBooks(text) || answer;
    } catch { return answer; }
  }
  function entryFor(row,answer) {
    if (answer.kind==='book-match') return safe(row) && row;
    return entries.get(row.url);
  }
  // The school return helper records the selected filter on document.click.
  // At window level enrich that entry only with fixed public index positions.
  function backToBook(restore) {
    const nav = window.navigation;
    const state = () => nav?.currentEntry?.getState?.() || (!nav && history.state);
    window.addEventListener('click',event=>{
      const clicked=event.target.closest?.('a');
      // A filtered catalogue card can be the same destination as a suggestion.
      const a=clicked?.hasAttribute('data-book-ref') ? clicked :
        clicked?.closest('#catalog,#library') && [...document.querySelectorAll('.mx-picks:not([hidden]) a[data-book-ref],.mx-match:not([hidden]) a[data-book-ref]')].find(row=>row.href===clicked.href);
      if (!a || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey) return;
      try {
        const previous=state();
        if (previous && !previous.mathExamReturn) return;
        const book=JSON.parse(a.dataset.bookRef);
        if (!Array.isArray(book) || book.length>41 || !book.every(Number.isSafeInteger)) return;
        const next={...previous,mathExamReturn:{...previous?.mathExamReturn,book}};
        if(nav?.updateCurrentEntry) nav.updateCurrentEntry({state:next});
        else if(!nav) history.replaceState(next,'');
      } catch { /* The link works with restricted history. */ }
    });
    try {
      const ref=state()?.mathExamReturn?.book;
      if(ref && performance.getEntriesByType('navigation')[0]?.type==='back_forward')
        import('./book-search.js?v=20261226').then(m=>m.bookLabel(ref)).then(text=>{if(text)restore(text);}).catch(()=>{});
    } catch { /* No restoration on this browser. */ }
  }
  function inputBox(label, example) {
    const area = node('div', 'mx-find ym-hide-content ym-disable-clickmap');
    area.setAttribute('role','search');
    area.setAttribute('aria-label', label);
    const bar = node('div','mx-find-bar');
    const field = node('input','mx-input ym-disable-keys');
    field.id = 'mx-school-query';
    field.type = 'search';
    field.autocomplete = 'off';
    field.maxLength = 400;
    field.placeholder = example;
    field.setAttribute('aria-label', label);
    field.setAttribute('enterkeyhint', 'search');
    const send = button('mx-go', 'Найти');
    const labelNode = node('label', 'mx-search-label', label);
    labelNode.htmlFor = field.id;
    const live = node('div','mx-match');
    live.id = 'mx-school-answer';
    live.tabIndex = -1;
    live.setAttribute('role', 'region');
    live.setAttribute('aria-label', 'Подходящие материалы');
    live.hidden = true;
    field.setAttribute('aria-controls', live.id);
    const hint = node('p','mx-status');
    hint.setAttribute('role','status');
    bar.append(field,send);
    area.append(labelNode,bar,hint,live);
    let dialog, revision = 0;
    function clear() {
      revision++;
      live.hidden = true;
      live.replaceChildren();
      field.value = '';
      dialog = undefined;
      hint.textContent = '';
    }
    async function submit(value, follow) {
      const text = value.trim();
      if (!text) {
        clear();
        hint.textContent = 'Напиши тему, класс или фамилию автора учебника.';
        field.focus();
        return;
      }
      const current = ++revision;
      const answer = await resolve(text, follow ? dialog : undefined);
      if (current!==revision) return;
      // A slow lookup must not close a newly opened class or family menu on the home page.
      const focusHere = page !== 'home' || area.contains(document.activeElement) ||
        (document.activeElement === document.body && !document.querySelector('.at-choices details[open]'));
      if (!answer || answer.kind === 'privacy') {
        clear();
        hint.textContent = answer?.kind === 'privacy' ? 'Оставь только тему, без личных данных.' :
          'Открой каталог по ссылке «Все тренажёры».';
        if (focusHere) field.focus();
        return;
      }
      hint.textContent = '';
      field.value = text;
      dialog = answer.dialog;
      live.replaceChildren();
      const top = node('div','mx-match-top');
      const close = button('mx-reset', 'Очистить');
      close.addEventListener('click', () => { clear(); field.focus(); });
      top.append(node('p','mx-help',answer.text),close);
      live.append(top);
      const seen = new Set();
      for (const row of answer.links || []) {
        const entry = entryFor(row,answer);
        if (!entry || seen.has(entry.url) || entry.url === location.pathname) continue;
        seen.add(entry.url);
        live.append(link(entry, row.title));
      }
      // Attach only to this reviewed result in the teacher's search. Never
      // infer a URL from a free-form query or override privacy/exam decisions.
      if (page === 'teacher' && seen.has(destination('fraction-common')?.url)) {
        const resources = [
          {url:'/praktika/domashka/#fraction-common',title:'Общий знаменатель · готовая домашняя работа'},
          {url:'/trainers/fractions-to-equations.html#teacher',title:'От дробей до уравнений · лист и ответы для учителя'}
        ];
        for (const resource of resources) {
          if (safe(resource) && !seen.has(resource.url)) live.append(link(resource));
        }
      }
      if (!seen.size && !(answer.actions || []).length && entries.has('/trainers/')) {
        live.append(link(entries.get('/trainers/')));
      }
      const choices = node('div','mx-choices');
      for (const action of (answer.actions || []).slice(0,3)) {
        const b = button('mx-choice',action.label);
        b.addEventListener('click', () => submit(action.text, true));
        choices.append(b);
      }
      if (choices.childElementCount) live.append(choices);
      if (!focusHere) {
        // Keep the exercise in place. The same results are available on return.
        field.addEventListener('focus', () => {
          if (current === revision) live.hidden = false;
        }, {once:true});
        return;
      }
      live.hidden = false;
      live.focus({preventScroll:true});
      live.scrollIntoView({block:live.offsetHeight > innerHeight / 2 ? 'start':'nearest'});
    }
    send.addEventListener('click', () => submit(field.value, false));
    field.addEventListener('keydown', event => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        submit(field.value, false);
      }
    });
    area.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.isComposing) {
        event.preventDefault();
        clear();
        field.focus();
      }
    });
    field.addEventListener('input', () => {
      revision++;
      live.hidden = true;
      hint.textContent = '';
      if (!field.value) clear();
    });
    if (page==='home' || page==='courses') backToBook(text=>{if (!revision && !field.value) submit(text,false);});
    window.addEventListener('pagehide', event=>{
      if(!event.persisted || live.hidden || !live.querySelector('a[data-book-ref]')) clear();
      else if (!live.querySelector('a[data-book-ref^="[-2,"]')) field.value='';
    });
    return area;
  }

  function catalog() {
    const search = one('#search');
    if (!search) return;
    search.classList.add('ym-disable-keys','ym-hide-content');
    const picks = node('div', 'mx-picks ym-hide-content');
    picks.setAttribute('aria-label', 'Подходящие занятия');
    picks.setAttribute('role','region');
    picks.setAttribute('aria-live','polite');
    picks.hidden = true;
    (search.closest('.search-box') || search).after(picks);
    backToBook(text=>{
      if(!search.value) {
        search.value=text;
        search.dispatchEvent(new Event('input',{bubbles:true}));
      }
    });
    let timer, revision = 0;
    function update(section) {
      const current = ++revision;
      // The catalogue already filters individual materials for named
      // searches. Keep the same distinction when a search is cleared.
      const extra = one('#college');
      if (extra) extra.hidden = section === 'Все' && !search.value.trim();
      clearTimeout(timer);
      delete document.body.dataset.mxMatches;
      picks.hidden = true;
      picks.replaceChildren();
      const q = search.value.trim();
      const bookQuery = section === 'По учебникам';
      if (q.length < 3 || (section !== 'Все' && !bookQuery)) return;
      timer = setTimeout(async () => {
        const r = await resolve(q);
        if (current!==revision) return;
        if (!r || ['unknown','privacy','navigation-only','cabinet','difficulty'].includes(r.kind)) return;
        const books = r.kind === 'book-match';
        const targets = (r.links || []).map(row => entryFor(row,r)).filter(row => row && row.url !== '/trainers/' && (books || !bookQuery || /^(?:edition-(?:mz|n11|list|t7|t10)|merzlyak|nikolsky|stats-)/.test(row.id)));
        if (!targets.length) return;
        // Keep the filtered list as the source of course cards. Add a direct
        // lesson or edition lookup when the list itself has no such link.
        if (!books && bookQuery && one('#empty')?.hidden && !/^(?:edition-(?:mz[5-9]|n11)p\d+|stats-11[34]-\d+)$/.test(targets[0].id)) return;
        picks.append(node('strong','mx-picks-title',books?r.text:'С чего начать'));
        for (const entry of targets) picks.append(link(entry));
        picks.hidden = false;
        document.body.dataset.mxMatches = 'true';
        // Keep all of the suggestions above the mobile launcher, if they fit.
        if (document.activeElement === search && window.innerWidth <= 600) {
          const overflow = picks.getBoundingClientRect().bottom + 74 - window.innerHeight;
          const room = search.getBoundingClientRect().top - 16;
          if (room > 0 && overflow > 0) window.scrollBy(0, Math.min(overflow,room));
        }
      }, 150);
    }
    document.addEventListener('mathexam:catalog-filter', e => update(e.detail.section));
    search.addEventListener('input', () => update(one('#chips .active')?.dataset.filter || 'Все'));
    update(one('#chips .active')?.dataset.filter || 'Все');
    function showExtra() {
      if(location.hash !== '#college') return;
      const chip=one('#chips .chip[data-filter="Дополнительно"]');
      if (!chip) return;
      search.value='';
      chip.click();
      one('#college')?.scrollIntoView({block:'start'});
    }
    showExtra();
    window.addEventListener('hashchange',event=>{
      if(location.hash==='#college') showExtra();
      else if(new URL(event.oldURL).hash==='#college') one('#chips .chip[data-filter="Все"]')?.click();
    });
    window.addEventListener('pagehide', () => clearTimeout(timer));
  }

  function recommendations(anchor, title, keys, existing) {
    if (!anchor) return;
    const block = node('div','mx-recommend');
    const items = node('div','mx-related');
    for (const key of keys) {
      const entry = destination(key);
      if (entry && !existing?.querySelector('a[href="' + entry.url + '"]')) items.append(link(entry));
    }
    if (!items.childElementCount) return;
    block.append(node('strong','mx-picks-title',title), items);
    anchor.after(block);
  }

  // A small transfer after the original fraction demonstration. No stored result.
  function sixths() {
    const fold = one('.picker-fold');
    if (!fold || !one('.picker-strips')) return;
    const task = node('div','mx-sixths');
    const text = node('p','mx-help','Закрась столько же шестыми. Где закончится половина полоски?');
    const grid = node('div','mx-sixths-grid');
    const amount = node('span','fraction');
    const n = node('span','','0');
    amount.append(n,node('span','','6'));
    amount.setAttribute('aria-hidden','true');
    const group = node('div','mx-cells');
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Сколько шестых составляют половину?');
    const answer = node('p','mx-six-feedback');
    answer.setAttribute('role','status');
    for (let i = 1; i <= 6; i++) {
      const b = button('mx-cell', String(i));
      b.setAttribute('aria-label','Закрасить ' + i + ' из 6 частей');
      b.setAttribute('aria-pressed','false');
      b.addEventListener('click', () => {
        n.textContent = String(i);
        [...group.children].forEach((cell, j) => {
          cell.classList.toggle('mx-filled', j < i);
          cell.setAttribute('aria-pressed', String(j + 1 === i));
        });
        answer.textContent = i + '/6. ' + (i === 3 ?
          'Края совпали! В каждой половине по три шестых.' :
          i < 3 ? 'Пока короче половины. Где заканчивается верхняя закраска?' :
          'Ты перешёл за середину. Попробуй оставить по обе стороны поровну.');
      });
      group.append(b);
    }
    grid.append(amount,group);
    task.append(text, grid, answer);
    if (entries.has('/foundations/fraction-studio.html')) {
      const next = link(entries.get('/foundations/fraction-studio.html'), 'Продолжить с дробями');
      next.hash = 'ribbon-play';
      task.append(next);
    }
    fold.append(task);
  }
  // A cached copy of the previous home has no early header or reserved search row.
  function legacyHeader(choices) {
    const front = one('#vybor .picker-intro');
    if (front) front.textContent = 'Разберись на примере. Затем реши похожую задачу без подсказки.';
    const access = node('nav','mx-school-roles');
    access.setAttribute('aria-label','Как будете заниматься');
    for (const [url,label] of [
      ['/courses/','По учебнику'],['/topics/','По теме'],['/#ekzameny','ОГЭ и ЕГЭ'],['/pedagogam/','Учителю'],
      ['/pedagogam/deepseek/','Создать тренажёр']
    ]) {
      const a = node('a','',label);
      if (url === '/pedagogam/deepseek/') {
        a.className='mx-web-course';
        a.replaceChildren(node('span','','Веб-кодинг'),node('span','',label));
      }
      a.href = url;
      access.append(a);
    }
    const account = menu?.querySelector('a[href$="/learning/#route"]');
    if(account) {
      const shortcut = account.cloneNode(true);
      shortcut.className='mx-account';
      access.querySelector('.mx-web-course')?.before(shortcut);
    }
    one('#vybor .picker-introduction')?.before(access);

    const placement = window.matchMedia('(max-width:760px)');
    const firstPanel = one('#vybor .picker-introduction');
    function placeTopics() {
      // The six topic links keep their DOM reading order on a phone.
      const teacher = firstPanel?.querySelector('.picker-teacher');
      if (placement.matches && teacher) teacher.before(choices);
      else firstPanel?.after(choices);
    }
    placement.addEventListener?.('change',placeTopics);
    placeTopics();
    const fold = one('#mission .mission-principles');
    const heading = one('#mission-title');
    if (fold && heading && window.matchMedia) {
      const compact = window.matchMedia('(max-width:760px)');
      const control = button('mx-mission-button',heading.textContent);
      const name = node('span','mx-mission-name',heading.textContent);
      fold.id ||= 'mx-principles';
      control.setAttribute('aria-controls',fold.id);
      control.setAttribute('aria-expanded','false');
      function refresh() {
        control.hidden = !compact.matches;
        name.hidden = compact.matches;
        fold.hidden = compact.matches && control.getAttribute('aria-expanded') !== 'true';
      }
      heading.replaceChildren(name,control);
      control.addEventListener('click',() => {
        control.setAttribute('aria-expanded',String(control.getAttribute('aria-expanded') !== 'true'));
        refresh();
      });
      compact.addEventListener?.('change',refresh);
      refresh();
    }
  }
  function schoolFront() {
    const choices = one('#vybor .choices');
    if (!choices) return;
    if (!pending) legacyHeader(choices);
    const topics = {
      drobi:['Дроби','Доли, общий знаменатель, десятичные дроби','Сравни части целого на рисунке. Попробуй показать одну и ту же долю двумя способами.'],
      schet:['Вычисления','Таблица умножения, столбик, деление уголком','Можно повторить одно действие. Если в столбике потерялся разряд, вернись к шагу, на котором остановился.'],
      uravneniya:['Уравнения','Найти неизвестное, раскрыть скобки','Начни с одного действия или проверь на весах, как сохранить равенство.'],
      procenty:['Проценты','От долек шоколадки до задач с пропорциями','Впервые видишь проценты? Начни с шоколадки. Если уже знаешь, что такое 1%, переходи к задачам.'],
      geometriya:['Геометрия','Первые чертежи, углы и доказательства','Сначала найди на рисунке то, что дано. Какое свойство позволяет сделать первый вывод?'],
      ekzameny:['ОГЭ, ЕГЭ и ВПР','Задания по номерам, разборы и варианты','Выбери экзамен. Если споткнёшься о вычисление, его можно повторить отдельно.']
    };
    for (const [id,[name,note,step]] of Object.entries(topics)) {
      const card = choices.querySelector('a[href="#'+id+'"]');
      const pane = document.getElementById(id);
      const title = pane?.querySelector('.picker-title');
      if (!card || !title) continue;
      card.querySelector('.card-title').textContent = name;
      card.querySelector('.card-note').textContent = note;
      const back = pane.querySelector('.picker-back');
      back.textContent = '← Все темы';
      back.setAttribute('aria-label','К выбору тренажёра, все темы');
      title.textContent = name;
      title.after(node('p','mx-topic-step',step));
    }
    const practice = [
      ['drobi','Собрать дробь на ленте',['fraction-studio']],
      ['uravneniya','Продолжить по шагам',['linear-lab','equation-both','equation-brackets','equation-fractions']],
      ['geometriya','С первых понятий',['first-point','geometry-angles','triangle-sum']]
    ];
    for (const [id,label,keys] of practice) {
      const topic = document.getElementById(id);
      recommendations(topic?.querySelector('.picker-primary'),label,keys,topic);
    }
  }
  const options = {
    '5':['edition-mz5','/courses/vilenkin-5/','peterson5','vilenkin5-part1','foundations','vpr-g5'],
    '6':['edition-mz6','/courses/vilenkin-6/','peterson6','percent-intro','/trainers/motion-grade6/','vpr-g6'],
    '7':['edition-mz7','edition-p7-1','edition-p7-2','edition-p7-3','grade7','first-point','linear-lab','makarychev7','/trainers/muravin7/','atanasyan','merzlyak','pogorelov','vpr-g7','vpr-g7u'],
    '8':['edition-mz8','makarychev8','/trainers/merzlyak8-2022/','atanasyan','merzlyak','pogorelov','vpr-g8','vpr-g8u'],
    '9':['edition-mz9','makarychev9','/trainers/makarychev9-2017/','/trainers/merzlyak9-2014/','atanasyan','merzlyak','pogorelov','oge'],
    '10–11':['alimov','nikolsky','edition-n11','/school/nelin/','stereo','merzlyak10','vpr-g10','/ege-baza/','ege-profile']
  };

  // One explicit bookmark, never an automatic log of pages opened or work
  // attempted. Resolve the id against the same grade list on every render.
  const gradeIds = new Map();
  for (const key of Object.values(options).flat()) {
    const item=destination(key);
    if (item && !cabinet(item)) gradeIds.set(item.id,item);
  }
  let pinnedId = '', savedBar, pinFeedback;
  const pinKey='mathExam.publicLesson.v1';
  function openPinned() {
    try {
      // Earlier catalogues generated these two year-course IDs from the sitemap.
      const stored=localStorage.getItem(pinKey);
      const year=/^catalog-courses-vilenkin-([56])$/.exec(stored);
      pinnedId=(gradeIds.get(stored)||(year&&gradeIds.get('edition-v'+year[1]+'-year')))?.id || '';
    }
    catch { pinnedId=''; }
    drawPinned();
  }
  function updatePin(id) {
    if (id && !gradeIds.has(id)) return;
    try {
      if (id) localStorage.setItem(pinKey,id);
      else localStorage.removeItem(pinKey);
      pinnedId=id;
      pinFeedback.textContent=id
        ? 'На главной сохранена ссылка «'+gradeIds.get(id).title+'».'
        : 'Закладка убрана. Ответы в тренажёре не изменились.';
      drawPinned();
      return true;
    } catch {
      pinFeedback.textContent='Не получилось изменить закладку. В этом браузере хранение данных может быть отключено. Можно открыть занятие по ссылке.';
      return false;
    }
  }
  function stylePin(button) {
    const current=button.dataset.pin===pinnedId;
    const label=current?'Убрать с главной':pinnedId?'Заменить закладку на главной':'Оставить на главной';
    button.setAttribute('aria-label',label+' · '+gradeIds.get(button.dataset.pin).title);
    button.setAttribute('aria-pressed',String(current));
    button.title=label;
    button.querySelector('path').setAttribute('fill',current?'currentColor':'none');
  }
  function bookmark(entry) {
    const row=node('div','mx-grade-row');
    const mark=button('mx-bookmark ym-disable-clickmap','');
    mark.dataset.pin=entry.id;
    mark.innerHTML='<svg aria-hidden="true" width="20" height="23" viewBox="0 0 20 23"><path d="M4 2h12a1 1 0 0 1 1 1v17l-7-5-7 5V3a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/></svg>';
    stylePin(mark);
    mark.addEventListener('click',()=>updatePin(entry.id===pinnedId?'':entry.id));
    row.append(link(entry),mark);
    return row;
  }
  function drawPinned() {
    if(!savedBar)return;
    const entry=gradeIds.get(pinnedId);
    savedBar.replaceChildren();
    savedBar.hidden=!entry;
    if (entry) {
      const action=link(entry);
      if(entry.id==='foundations' && entry.url==='/foundations/')action.href='/foundations/#course-5-6';
      const label=node('span','mx-pin-heading','Моя закладка');
      const remove=button('mx-unpin ym-disable-clickmap','Убрать');
      remove.setAttribute('aria-label','Убрать закладку с главной');
      remove.addEventListener('click',()=>{
        if(updatePin('')) {
          const next=one('.mx-grade [aria-controls="mx-grade-resources"][aria-pressed="true"]') ||
            one('.mx-grade [aria-controls="mx-grade-resources"]') || one('#mx-school-query') || one('.mx-school-roles a');
          next?.focus({preventScroll:true});
        }
      });
      savedBar.append(label,action,remove);
    }
    document.querySelectorAll('#mx-grade-resources .mx-bookmark').forEach(stylePin);
  }
  function mountPinned() {
    const target=page==='home'?one('#vybor .mx-school-roles'):one('.mx-grade .mx-choices');
    if (!target) return;
    const root=node('div','mx-pin-area ym-hide-content');
    pinFeedback=node('div','mx-pin-feedback');
    pinFeedback.setAttribute('role','status');
    savedBar=node('section','mx-pinned');
    savedBar.setAttribute('aria-label','Закладка на этом устройстве');
    root.append(savedBar,pinFeedback);
    target.after(root);
    openPinned();
    window.addEventListener('storage',e=>{if(e.key===pinKey||e.key===null){pinFeedback.textContent='';openPinned()}});
    window.addEventListener('pageshow',e=>{if(e.persisted){pinFeedback.textContent='';openPinned()}});
  }

  function byGrade() {
    const host = one('main > .lead');
    if (!host) return;
    const panel = node('section','mx-grade');
    const caption = node('h2','mx-picks-title','Выбери класс');
    const controls = node('div','mx-choices');
    const explain=node('p','mx-pin-intro','Значок закладки рядом с занятием оставит на главной одну ссылку. Она видна всем, кто пользуется этим браузером.');
    explain.hidden=true;
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','Класс или ступень обучения');
    const routes = node('div','mx-related');
    routes.id = 'mx-grade-resources';
    routes.setAttribute('aria-live','polite');
    const groups = [...document.querySelectorAll('#library .course-group')];
    const clear=button('mx-show-all','Все классы');
    clear.hidden=true;
    clear.addEventListener('click',()=>{
      const current=controls.querySelector('[aria-pressed="true"]');
      current?.click();
      current?.focus({preventScroll:true});
    });
    const matchesGrade=(el,key)=>!key||el.dataset.grades.split(' ').includes(key);
    function change(key) {
      clear.hidden=!key;
      for(const group of groups){
        group.hidden=!matchesGrade(group,key);
        for(const card of group.querySelectorAll('[data-grades]'))card.hidden=!matchesGrade(card,key);
      }
      routes.replaceChildren();
      for (const b of controls.children) b.setAttribute('aria-pressed',String(b.textContent === key));
      for (const id of (options[key] || [])) {
        const entry = destination(id);
        if (entry && gradeIds.has(entry.id)) routes.append(bookmark(entry));
      }
      routes.hidden = !routes.childElementCount;
      explain.hidden=routes.hidden;
    }
    for (const key of Object.keys(options)) {
      const b = button('mx-choice',key);
      b.setAttribute('aria-controls', routes.id);
      b.addEventListener('click', () => {
        const selected=b.getAttribute('aria-pressed') === 'true' ? '' : key;
        change(selected);
        // A restored class is a hint for that entry, not a reason to
        // undo a later choice or bring a dismissed panel back on reload.
        const direct=/^#class-(?:5|6|7|8|9|10-11)$/.test(location.hash);
        try {
          const nav=window.navigation;
          const state=nav?.currentEntry?.getState?.() || (!nav && history.state);
          let next=state;
          if (state?.mathExamReturn) {
            const grade=Object.keys(options).indexOf(selected);
            next={...state,mathExamReturn:{...state.mathExamReturn,grade}};
          }
          if(direct) {
            const fragment=selected?'#class-'+selected.replace('–','-'):'';
            history.replaceState(nav?history.state:next,'',location.pathname+location.search+fragment);
          } else if(!nav && next!==state) history.replaceState(next,'');
          if(nav?.updateCurrentEntry && next!==state)nav.updateCurrentEntry({state:next});
        } catch (_) { /* Picking a class needs neither history nor storage. */ }
      });
      controls.append(b);
    }
    panel.append(caption,controls,clear,explain,routes);
    const fallback=one('#library .chapter-index');
    if(fallback)fallback.hidden=true;
    host.after(panel);
    mountPinned();
    const selectFromLink=()=>{
      const choice=location.hash.match(/^#class-(5|6|7|8|9|10-11)$/)?.[1]?.replace('-','–');
      if (!Object.prototype.hasOwnProperty.call(options,choice))return false;
      change(choice);
      const active=controls.querySelector('[aria-pressed="true"]');
      if (active) { active.focus({preventScroll:true});panel.scrollIntoView({block:'start'}); }
      return true;
    };
    window.addEventListener('hashchange',selectFromLink);
    if(!selectFromLink())change('');
  }

  const percentages = ['percent-intro','percent-guided','percent-words','percent-solo'];
  if (page === 'catalog') catalog();
  if (page === 'home') {
    const box = inputBox('Поиск по всей школе','Мерзляк 8 § 20');
    if (pending) pending.replaceWith(box);
    else one('#vybor .picker-intro')?.after(box);
    schoolFront();
    mountPinned();
    sixths();
    const topic = one('#procenty');
    recommendations(topic?.querySelector('.picker-primary'), 'Потренироваться по шагам или проверить себя', percentages, topic);
    const starters = topic?.querySelector('.mx-recommend');
    if (starters) {
      const entry = destination('percent-intro');
      const intro = entry && topic.querySelector('.lesson-list a[href="' + entry.url + '"]');
      if (intro && !intro.matches('.picker-lesson,[data-home-view],.mx-practice')) {
        // Keep the original anchor. It has no numbered viewer route.
        const item = intro.closest('li');
        intro.removeAttribute('style');
        intro.classList.add('mx-route');
        const arrow = node('span','mx-arrow','→');
        arrow.setAttribute('aria-hidden','true');
        const title = intro.querySelector('.lesson-title');
        if (title) title.textContent = entry.title;
        intro.append(arrow);
        starters.querySelector('.mx-related').prepend(intro);
        if (item && !item.childElementCount) item.remove();
      }
      topic.querySelector('.picker-primary')?.before(starters);
    }
    const older = one('.home-school-links nav > span');
    if (older && entries.has('/courses/')) {
      const full = node('a','','Учебники 10–11 классов');
      full.href = '/courses/';
      older.append(document.createTextNode(' · '),full);
    }
  }
  if (page === 'courses') {
    byGrade();
    one('main > h1')?.after(inputBox('Найти учебник или задание','Виленкин 6, дроби'));
  }
  if (page === 'basics') {
    one('#page-title')?.parentElement.querySelector('.lead')?.after(inputBox('Найти упражнение','Например, деление с остатком'));
    recommendations(one('#course .section-head') || one('#course-title'), 'Новые задачи на проценты', percentages);
  }
  if (page === 'percent') {
    recommendations(one('#practice-title'), 'Выбери задачу', percentages, one('.practice-panel'));
  }
  if (page === 'topics' || page === 'teacher' || page === 'vpr') {
    const area = one(page === 'teacher' ? '.hero-inner' : 'main');
    const intro = area?.querySelector('h1');
    if (intro && !area.querySelector('input[type="search"]')) {
      const prompt = page === 'teacher' ? ['Найти материал для занятия','Рабочий лист по процентам'] :
        page === 'vpr' ? ['Найти занятие','ВПР 7 класс, базовый уровень'] :
        ['Найти объяснение или тренажёр','Например, общий знаменатель'];
      const slot = page === 'teacher' && area.querySelector('.work-search');
      if (slot) slot.append(inputBox(...prompt));
      else intro.after(inputBox(...prompt));
    }
  }
})();
