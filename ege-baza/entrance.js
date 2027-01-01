/* Keep a detached copy of the generated catalogue for every return to #map. */
(() => {
  'use strict';
  const source = document.querySelector('.ce-catalog')?.cloneNode(true);
  const copy = selector => source?.querySelector(selector)?.outerHTML || '';
  const formulas = [4,7,9,11,12,13,16,17,18];
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const filters = [
    ['all', 'Все №1–21'], ['quick', 'Быстрый старт и счёт'], ['geometry', 'Геометрия · 5 заданий'],
    ['sheet', 'Есть формула в листе ЕГЭ'], ['review', 'Требует внимания']
  ];
  const status = {needs_review:'Стоит повторить', solved_independent:'Самостоятельно', solved_with_hint:'С помощью'};
  const drills = {
    meter: [1, 'Показания счётчика'],
    capacity: [2, 'Озеро и бак'],
    chart: [3, 'Две команды на диаграмме'],
    denominator: [4, 'Неизвестное в знаменателе'],
    lots: [5, 'Жеребьёвка перед финалом'],
    traffic: [6, 'Пакет минут'],
    hexagon: [10, 'Площадка в форме шестиугольника'],
    tangent: [12, 'Касательная к окружности'],
    rhombus: [12, 'Площадь ромба'],
    sines: [12, 'Описанная окружность по стороне и углу'],
    cosines: [12, 'Стороны и угол между ними'],
    prism: [13, 'Правильная шестиугольная призма'],
    fractions: [14, 'Обыкновенные и десятичные дроби'],
    powers: [14, 'Отрицательная степень десяти'],
    quadrant: [16, 'Знак синуса'],
    double: [16, 'Двойной угол'],
    logs: [16, 'Сумма и разность логарифмов'],
    zero: [17, 'Уравнение с общим множителем'],
    rational: [18, 'Целые решения дробного неравенства'],
    quadratic: [18, 'Целые решения квадратного неравенства'],
    train: [20, 'Поезд у платформы'],
    floors: [21, 'Этаж и подъезд'],
    globe: [21, 'Параллели и меридианы'],
  };
  function extraTopics(pos) {
    const links = Object.entries(drills).filter(([, [n]]) => n === pos);
    if (!links.length) return '';
    return '<div class="drill-links"><h4>Дополнительная практика</h4><ul>' +
      links.map(([key,[,title]]) => '<li><a href="#drill-'+key+'-0">'+esc(title)+'</a></li>').join('') +
      '</ul></div>';
  }
  function drillRoute(id) {
    const match = /^drill-([a-z]+)-([012])$/.exec(id);
    if (!match || !Object.hasOwn(drills,match[1])) return null;
    const [pos,title] = drills[match[1]];
    return { id, pos, title, key:match[1], variant:Number(match[2]) };
  }
  function destination(row) {
    const {id,pos} = row;
    if (drillRoute(id)) return '#' + id;
    if (row.legacy && id.startsWith('v1.')) return row.href;
    if (/^path-[a-z0-9-]+$/.test(id)) return 'path/index.html#lesson=' + id.slice(5);
    if (id.startsWith('discovery-')) return 'discovery/' + pos + '/?resume=1';
    if (id.startsWith('diag_')) return 'diagnostics/?resume=1&focus=' + encodeURIComponent(id);
    if (id.startsWith('proportion-')) return 'proportions/?mode=' + (['blind','audit'].includes(row.mode)?row.mode:'pairs') + '&item=' + Number(row.index || 0) + '&set=' + Number(row.seed || 0);
    if (id.startsWith('reverse-')) return '/exam-lab/base21.html#'+encodeURIComponent(id.slice(8));
    if (pos === 7) return 'contrast-7/' + (id.startsWith('match-')?'?mode=match':id.startsWith('audit-')?'?mode=audit':'');
    if (pos === 2 || pos === 18) return 'kim/?task=' + pos;
    return '#task?pos=' + pos;
  }
  function summary(rows) {
    const tried = rows.filter(r => status[r.status]);
    if (!tried.length) return '';
    return '<section class="base-history"><h2>Последние результаты по темам</h2><p>Здесь видны отдельные попытки. Один верный ответ ещё не означает, что освоен весь номер.</p><ul>' +
      tried.map(row => '<li><a href="' + esc(destination(row)) + '">№' + row.pos + ' · ' +
        esc(row.title || 'Открыть задание') + '</a><span>' + status[row.status] +
        (row.legacy && row.review && row.status === 'solved_independent' ? ' · стоит повторить' : '') +
        '</span></li>').join('') + '</ul></section>';
  }
  function hero(rows, j) {
    const intro = source.querySelector('.exam-copy').cloneNode(true);
    const last = rows.find(r => r.lastAttemptAt) || rows.find(r => r.legacy && r.id.startsWith('v1.'));
    const next = j.recommendation;
    const saved = j.lines.some(line => line.items.some(i => i.independent || i.status === 'completed' || i.resume || i.status === 'guided'));
    const links = window.EgeProgress?.legacyDrafts() || [];
    if (last || saved) {
      const href = last ? destination(last) : '#today';
      // An unfinished diagnostic opens at the saved question, not a stale
      // report from the previous run of the same diagnostic.
      if (!links.some(link => href.startsWith(link.href+'&focus='))) {
        links.unshift({href, title:last?.title || (last ? '№' + last.pos : next.title)});
      }
    }
    const actions = intro.querySelector('.exam-actions');
    for (const link of links.reverse()) {
      const a = document.createElement('a');
      a.className = 'resume-course';
      a.href = link.href;
      a.textContent = 'Продолжить · ' + link.title;
      actions.after(a);
    }
    return intro.outerHTML;
  }
  function tools() {
    return '<div class="catalogue-tools" id="catalogue" tabindex="-1"><h2>Все задания №1–21</h2>' +
      '<input type="search" placeholder="Номер или тема" aria-label="Поиск по номеру или теме">' +
      '<div role="group" aria-label="Отбор заданий">' + filters.map(([id,label]) =>
        '<button type="button" data-filter="'+id+'" aria-pressed="'+(id==='all')+'">'+label+'</button>').join('') +
      '</div><p role="status" class="filter-result"></p></div>';
  }
  function details(pos, rows) {
    const attempts = rows.filter(row => row.pos === pos);
    const total = type => attempts.filter(r => r.status === type).length;
    const review = attempts.filter(row => row.status === 'needs_review' || row.status === 'solved_with_hint' ||
      (row.legacy && row.review)).length;
    return '<div class="topic-summary" data-review="'+review+'">' +
      '<span>'+([2,7,18].includes(pos)?'Соответствие':pos===8?'Выбор утверждений':'Краткий ответ')+'</span>'+
      (formulas.includes(pos)?'<button type="button" data-kim="'+pos+'">Формулы КИМ</button>':'')+
      '</div><p class="base-count">Самостоятельно · '+total('solved_independent')+' / С помощью · '+total('solved_with_hint')+'</p>'+
      '<details class="topic-fold"><summary>Темы и разборы</summary>'+copy('#task-'+pos+' [data-topic-list]')+extraTopics(pos)+'</details>';
  }
  function more(pos) { return copy('[data-more-pos="'+pos+'"]'); }
  function openDiagnostic() {
    const modal = document.createElement('dialog');
    modal.className = 'base-choice';
    modal.setAttribute('aria-label','Выбери диагностику');
    modal.innerHTML = '<form method="dialog"><button>Закрыть</button></form><h2>С чего начать?</h2>' +
      '<a href="diagnostics/?mode=base"><b>Экспресс-разведка основы</b>10 задач · 12–15 минут. От округления до задачи на смекалку.</a>'+
      '<a href="diagnostics/?mode=grade5"><b>Разведка на 5</b>8 задач · 15–18 минут. Геометрия, алгебра и задачи №19–21.</a>'+
      '<a href="path/index.html#diagnostic">Проверить все 21 задание</a>';
    if (window.EgeClassroom.active) {
      for(const a of modal.querySelectorAll('a')) {
        const url = new URL(a.href);
        if (url.pathname === '/ege-baza/path/index.html') url.pathname = '/ege-baza/path/';
        if(url.searchParams.has('mode'))url.searchParams.set('set',url.searchParams.get('mode'));
        url.searchParams.set('mode','class');
        a.href=url.href;
      }
    }
    document.body.append(modal);
    modal.addEventListener('close',()=>modal.remove(),{once:true});
    modal.showModal();
  }
  function mount(main) {
    const bar = main.querySelector('.catalogue-tools');
    if (!bar) return;
    const input = bar.querySelector('input');
    const cards = [...main.querySelectorAll('[data-exam-position]')];
    let filter = 'all';
    const normalize = t => t.toLowerCase().replaceAll('ё','е').replace(/^№\s*/,'').trim();
    function update() {
      const query = normalize(input.value);
      let found = 0;
      for (const card of cards) {
        const n = +card.dataset.examPosition;
        const relevant = filter === 'all' || (filter === 'quick' && (n <= 6 || [14,15,19,20,21].includes(n))) ||
          (filter === 'geometry' && n>=9 && n<=13) || (filter === 'sheet' && formulas.includes(n)) ||
          (filter === 'review' && +card.querySelector('[data-review]').dataset.review>0);
        const fold = card.querySelector('.topic-fold');
        const matches = /^\d+$/.test(query) ? n === +query : normalize(card.textContent).includes(query);
        card.hidden = !relevant || !matches;
        if (!card.hidden) found++;
        fold.open = !!query && !card.hidden;
      }
      bar.querySelector('[role=status]').textContent = found === 21 ? '' : found ? 'Найдено номеров · ' + found :
        filter === 'review' && !query ? 'Пока нет заданий с ошибками или подсказками.' : 'Ничего не найдено. Выбери все номера или измени запрос.';
    }
    input.oninput = update;
    bar.onclick = e => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      filter = b.dataset.filter;
      if (filter === 'all') input.value = '';
      bar.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
      update();
    };
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const btn = event.target.closest('[data-kim],[data-diagnose],a[href="#catalogue"]');
    if (!btn) return;
    if (btn.hasAttribute('data-diagnose')) { event.preventDefault(); openDiagnostic(); }
    else if (btn.hasAttribute('data-kim') && window.EgeKim) {
      event.preventDefault(); window.EgeKim.open(+btn.dataset.kim || 4);
    } else if (btn.hash === '#catalogue') {
      event.preventDefault();
      document.getElementById('catalogue')?.focus({preventScroll:true});
      document.getElementById('catalogue')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  });
  window.BaseEntrance = {extraTopics, drillRoute, hero, tools, details, more, mount, summary, examples:copy('.quick-ideas')};
})();
