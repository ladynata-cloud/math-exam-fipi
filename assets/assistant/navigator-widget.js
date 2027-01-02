/* Shared home return. Also bundled verbatim at the start of navigator-widget.js. */
(function (root) {
  'use strict';
  function mountHomeLink() {
    const document = root.document;
    if (root.self !== root.top || !document.body || document.getElementById('mathexam-home-navigation')) return;
    const pathname = root.location.pathname;
    if (pathname === '/' || pathname === '/index.html' || /^\/(?:book|b|learning|board-server|assistant-service|downloads|docs|tools|assets)\//.test(pathname)) return;
    const params = new URLSearchParams(root.location.search);
    if (['embed', 'embedded'].some(key => /^(?:1|true)$/.test(params.get(key) || ''))) return;
    const host = document.createElement('div');
    host.id = 'mathexam-home-navigation';
    // Shadow styles keep existing trainer button/nav rules away from this link.
    host.style.cssText = 'display:block;flex:none;grid-column:1 / -1;align-self:stretch;box-sizing:border-box;width:100%;max-width:100%;min-width:0;';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = ':host{color-scheme:light}*{box-sizing:border-box}nav{display:block;margin:0;padding:6px 12px;background:#f5f8f5;border-bottom:1px solid #d9e5dd;text-align:left;font:600 14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}a{display:inline-flex;align-items:center;gap:7px;min-height:44px;max-width:100%;padding:8px 12px;border:1px solid #b7cebf;border-radius:10px;background:#fff;color:#175d42;text-decoration:none;touch-action:manipulation}a:hover{background:#e8f3ed}a:focus-visible{outline:3px solid #176d49;outline-offset:2px}@media print{:host{display:none!important}}';
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Переход на главную');
    const link = document.createElement('a');
    link.href = '/';
    link.target = '_self';
    link.setAttribute('aria-label', 'На главную MathExam');
    link.textContent = '← На главную';
    nav.append(link);
    shadow.append(style, nav);
    // Keep authored first-screen conditions, diagrams and videos at their
    // existing coordinates. The return follows the content in document flow,
    // and stays inside the sole content column of a centered flex-row shell.
    let container = document.body;
    const bodyStyle = root.getComputedStyle(document.body);
    if (bodyStyle.display === 'flex' && /^row/.test(bodyStyle.flexDirection)) {
      container = document.body.querySelector('main') || Array.from(document.body.children).find(node => /^(?:DIV|ARTICLE|SECTION)$/.test(node.tagName)) || document.body;
    }
    container.append(host);
  }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', mountHomeLink, { once: true });
  else mountHomeLink();
})(window);

/* Shared public tools. No runtime changes to readers, teacher rooms, offline or embedded lessons. */
(function (root) {
  'use strict';
  function start() {
    const {pathname,search,protocol} = root.location;
    if (root.self !== root.top || !/^https?:$/.test(protocol) || root.MathExamBookEdition ||
        root.OgeCourseSharedMode || root.MathExamLearning?.managed || document.body.dataset.profileBoard ||
        /^\/(?:book|b|learning|board-server|assistant-service|downloads|docs|tools|assets|lessons\/diagnostika)\//.test(pathname) ||
        !document.getElementById('mathexam-home-navigation') || search ||
        document.querySelector('script[src="/assets/atlas.js"]')) return;
    function add(name) {
      const script = document.createElement('script');
      script.src = '/assets/atlas' + name + '.js';
      document.head.append(script);
    }
    add('');
    if (/^\/(?:trainers|ege-(?:profil|baza)\/trainers)\//.test(pathname)) add('-keys');
    if (/^\/trainers\/oge-task(?:20-equations|21-word-problems|22-functions-graphs|23-geometry-calculations|24-proofs|25-geometry)\.html$/.test(pathname) ||
        /^\/ege-profil\/part-two\/(?:index\.html)?$/.test(pathname)) add('-family');
  }
  if (document.readyState === 'complete') start();
  else root.addEventListener('DOMContentLoaded',start,{once:true});
})(window);

// Load the same masthead used by standalone pages.
(function () {
  if (self !== top || !/^https?:$/.test(location.protocol) ||
      /(?:^|[?&])(?:embed|embedded|print|board)=(?:1|true)(?:&|$)/.test(location.search) ||
      document.querySelector('script[src="/learning/site-return.js"]')) return;
  const script = document.createElement('script');
  script.dataset.mxSiteReturn = '';
  script.src = '/learning/site-return.js';
  document.head.append(script);
})();
// End of online masthead.

// Three existing public exercises share a workspace. The printed editions,
// embedded boards, other school lessons and self-tests keep their own UI.
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || window.self !== window.top ||
      window.MathExamBookEdition || window.MathExamLearning?.managed || window.OgeCourseSharedMode) return;
  const path = location.pathname.replace(/index\.html$/, '');
  const school = path === '/school/';
  const fractions = path === '/trainers/oge-task6-fractions.html';
  if (!school && !fractions && path !== '/trainers/oge-task15-triangles.html') return;
  const params = new URLSearchParams(location.search);
  if (['board','learning','embed','embedded','room','groupLesson','exam','print','offline','preview','selftest','g7-board']
    .some(key => params.has(key)) || params.get('mode') === 'exam') return;

  const shared = ['projector','class'].includes(params.get('mode')) ||
    params.get('wl') === '1' || params.get('projector') === '1';
  if (!school && shared && window.__oge15 && typeof CP !== 'undefined') {
    // The frozen page exposes its course record adapter before deferred
    // navigation runs. Detach it before the first classroom interaction.
    const skip = () => {};
    Object.assign(CP, {RO:true, readAll:()=>({}), saveRec:skip, solvedOne:skip,
      finishQuiz:skip, mlog:skip, openTypes:()=>[]});
    st = loadSt();
    updStats();
  }
  function load() {
    if (school && location.hash !== '#lesson/v5f-division-column') return;
    window.removeEventListener('hashchange', load);
    if (document.querySelector('script[data-mx-workspace]')) return;
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/assets/lesson-workspace.css?v=20270102b';
    const script = document.createElement('script');
    script.dataset.mxWorkspace = school ? 'division' : fractions ? 'fractions' : 'triangle';
    script.dataset.shared = String(shared);
    script.src = '/assets/lesson-workspace.js?v=20270102b';
    document.head.append(style, script);
  }
  if (school) window.addEventListener('hashchange', load);
  load();
})();

/* Frozen course pages share their HTML with printed and offline editions.
   Mount classroom controls only on the public site, outside those editions. */
(function () {
  'use strict';
  const {pathname, protocol, search} = window.location;
  if (!/^https?:$/.test(protocol) || window.self !== window.top || window.MathExamBookEdition ||
      window.OgeCourseSharedMode || window.MathExamLearning?.managed || document.body?.dataset.profileBoard) return;
  const plots = '/trainers/oge-1-5-trainers/';
  const map = pathname === plots + 'practice-1-5-map.html';
  const signs = pathname === '/trainers/oge-basics/negative-add-subtract.html';
  const params = new URLSearchParams(search);
  const notebook = pathname.startsWith('/trainers/oge-basics/') &&
    (params.get('mode') === 'projector' ||
      (params.get('mode') === 'class' && params.get('view') === 'notebook'));
  const explicit = notebook || params.get('wl') === '1' || params.get('mode') === 'class';
  // Extra practice from the teacher's collection, only for a direct class link.
  const workshop = explicit && (
    /^\/trainers\/oge-basics\/(?:(?:multiplication-division|percentages)\/)?[a-z0-9-]+\.html$/.test(pathname) ||
    /^\/trainers\/(?:grade6-no[dk]|desyatichnye-drobi-level-1|motion-grade6\/river-lab|like-terms-trainer|equations-builder|linear-inequalities-stepwise|inequalities-number-line-reader|quadratic-inequalities-visual|grade8-(?:square-roots|roots-pythagoras)|geometry-area-repair|formuly-sokrashchennogo-umnozheniya-trainer)\.html$/.test(pathname) ||
    pathname === '/oge/geometry/task-15-external-angle.html' ||
    /^\/ege-baza\/(?:work-rate|topics\/upakovki-okruglenie)\/(?:index\.html)?$/.test(pathname)
  );
  if (document.querySelector('script[src*="/classroom.js"]')) return;
  if (!signs && !workshop && !/^\/ege-profil\/(?:start|part-two|azbuka-metodov)\/(?:index\.html)?$/.test(pathname) &&
      !/^\/trainers\/(?:delenie-ugolkom|umnozhenie-stolbikom|obyknovennye-drobi|otricatelnye-chisla|tablica-umnozheniya)-trainer\.html$/.test(pathname) &&
      !/^\/trainers\/oge-1-5-trainers\/(?:practice-1-5-[a-z0-9-]+|percent-table-trainer)\.html$/.test(pathname)) return;
  // Two practical trainers install ?v=N before this deferred script runs.
  // Keep the variant and recover only explicit classroom flags on the same page.
  if (pathname === plots + 'practice-1-5-land-plots.html' || pathname === plots + 'practice-1-5-tariffs.html') {
    const first = window.performance?.getEntriesByType?.('navigation')?.[0]?.name;
    const url = first && new URL(first);
    if (url && url.origin === location.origin && url.pathname === pathname &&
        (url.searchParams.get('wl') === '1' || url.searchParams.get('mode') === 'class')) {
      params.set('wl','1');
      if (url.searchParams.get('projector') === '1') params.set('projector','1');
      history.replaceState(history.state, '', pathname + '?' + params + location.hash);
    }
  }
  if (['board','learning','embed','embedded','groupLesson','room','exam','teacher'].some(k => params.has(k))) return;
  const lesson = explicit;
  if (!lesson && !map && !signs) return;
  if (lesson) {
    document.documentElement.dataset.viewMode = 'class';
    // Hide outgoing links until both the class styles and link filter are ready.
    const curtain = document.createElement('style');
    curtain.textContent = 'html[data-view-mode="class"] a[href]:not([href^="#"]),html[data-view-mode="class"] :is(.site-header,.download-panel,#maxexam-public-assistant,#mathexam-home-navigation){visibility:hidden!important}';
    curtain.id = 'mx-class-pending';
    document.head.append(curtain);
  }
  else {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.classShare = '';
    button.hidden = true;
    button.textContent = 'Выдать классу · QR';
    if (signs) document.querySelector('main.wrap')?.prepend(button);
    else document.querySelector('header.head h1')?.after(button);
  }
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = notebook ? '/shared/classroom-mode.css' : '/learning/classroom.css';
  const script = document.createElement('script');
  script.src = notebook ? '/shared/classroom-mode.js' : '/learning/classroom.js';
  style.onload = () => {
    if (document.querySelector('.mx-classbar')) document.getElementById('mx-class-pending')?.remove();
  };
  document.head.append(style, script);
})();

/* Public navigation, worked examples and lesson contacts. */
(function (root) {
  'use strict';
  const HOST_ID = 'maxexam-public-assistant';
  const CSS = '/assets/assistant/widget.css?v=20261227routes';
  const SITE = 'https://mathexam.space';
  const CABINET = 'https://mathexam-board-ladynata.msk1.amvera.tech';
  const privateClasses = 'ym-hide-content ym-disable-clickmap';
  const boardShells = new Set([
    '/trainers/atanasyan-7-9.html', '/trainers/peterson6.html', '/trainers/merzlyak-10-base.html',
    '/trainers/ege-baza-11.html', '/trainers/ege-baza-13.html',
    ...['planimetry', 'vectors', 'stereometry', 'probability', 'random-variables', 'expressions', 'equations']
      .map(name => '/trainers/ege-profile-' + name + '.html')
  ]);
  // These public courses already have a task-aware helper. Keep its launcher,
  // current-step explanations and assistance accounting as the only helper UI.
  const taskHelpPages = new Set([
    '/school/peterson6/', '/school/peterson6/index.html',
    '/trainers/maxim-peterson6/', '/trainers/maxim-peterson6/index.html'
  ]);
  function permittedPath(pathname) {
    let path;
    try { path = decodeURIComponent(pathname).toLowerCase(); } catch (_) { return false; }
    if (!path.startsWith('/') || /[\\\u0000-\u001f\u007f]/.test(path)) return false;
    if (/(?:^|\/)(?:learning|assistant-service|board-server|video-worker|tools|tests?|fixtures?|docs|assets|sources?|src|private|archives?|archive-5-weeks|drafts|downloads?|exports?|admin|accounts?)(?:\/|$)/.test(path)) return false;
    if (/(?:^|\/)(?:[^/]*[-_.])?(?:board|teacher|parent|student|login|invite|preview|offline|export|print|testing-hub|404)(?:[-_.][^/]*)?(?:\.html)?$/.test(path)) return false;
    if (/\/(?:yandex_[a-z0-9]+|google[a-z0-9]+)\.html$/.test(path) || boardShells.has(path) || taskHelpPages.has(path) || path === '/video-lessons/studio.html') return false;
    return path !== '/courses/vilenkin-6-part-1/' && path !== '/courses/vilenkin-6-part-1/index.html';
  }
  function element(tag, text, attributes = {}) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = String(text);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    return node;
  }
  function safeLink(value) {
    if (typeof value !== 'string' || value.length > 600 || /[\\\u0000-\u0020\u007f]/.test(value)) return null;
    if (!value.startsWith('/') && !value.startsWith('https://')) return null;
    if (value.startsWith('//')) return null;
    try {
      const url = new URL(value, SITE);
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
      if (url.origin === SITE && !url.pathname.startsWith('//')) return url.pathname + url.search + url.hash;
      if (url.origin === CABINET && url.pathname === '/learning/' && !url.search && url.hash === '#route') return url.href;
    } catch (_) { /* Ignore malformed destinations; keep the existing page usable. */ }
    return null;
  }
  // An operator can set an HTTPS service origin here or in the site's own page metadata.
  const DIALOGUE_ORIGIN = '';
  function loadDialogueClient() {
    if (root.SiteDialogueClient?.enabled || document.getElementById('mathexam-site-dialogue-client')) return;
    const configured = document.querySelector('meta[name="site-assistant-origin"]')?.content || DIALOGUE_ORIGIN;
    if (!configured) return;
    let origin;
    try { origin = new URL(configured); } catch (_) { return; }
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
    if (origin.protocol !== 'https:' && !(origin.protocol === 'http:' && loopback)) return;
    if (origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) return;
    const script = element('script', undefined, {
      id: 'mathexam-site-dialogue-client', src: origin.origin + '/client.js', referrerpolicy: 'no-referrer'
    });
    document.head.append(script);
  }
  function loadDivisionDialogue() {
    const entries = ['/trainers/long-division-stepwise.html', '/trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html'];
    if (!entries.includes(root.location.pathname) || !document.getElementById('guided-division') ||
        document.getElementById('mathexam-division-dialogue-script')) return;
    document.head.append(element('script', undefined, {
      id: 'mathexam-division-dialogue-script', src: '/assets/assistant/division-dialogue.js'
    }));
  }
  function mount() {
    if (root.self !== root.top || !permittedPath(root.location.pathname) || document.getElementById(HOST_ID)) return;
    const data = root.MathExamPublicAssistantData;
    if (!data || typeof data.welcome !== 'function' || typeof data.respond !== 'function' || !document.body) return;
    if (/^https?:$/.test(root.location.protocol)) {
      loadDialogueClient();
      loadDivisionDialogue();
    }
    let pending = null, serverState = null;
    let open = false, greeted = false, difficultyCount = 0, referralShown = false;
    let dialog = null, welcomeCard = null;
    const host = element('div', undefined, { id: HOST_ID, class: privateClasses, 'data-nosnippet': '' });
    if (document.body.classList.contains('math-home') || document.querySelector('header.showcase-header')) {
      host.setAttribute('data-small-launcher','');
    }
    const shadow = host.attachShadow({ mode: 'open' });
    const stylesheet = element('link', undefined, { rel: 'stylesheet', href: CSS });
    const launcherLabel = document.body.classList.contains('math-home')
      ? 'Навигатор. Найти тему или учебник'
      : 'Открыть навигатор по MathExam';
    const launcher = element('button', undefined, {
      type: 'button', class: 'launcher ym-disable-clickmap', 'aria-label': launcherLabel,
      'aria-expanded': 'false', 'aria-controls': 'maxexam-public-panel',
      title: 'Найти тему, тренажёр или учебник на MathExam'
    });
    launcher.append(element('span', '∑', { class: 'launcher-mark', 'aria-hidden': 'true' }));
    const launcherText = element('span', undefined, { class: 'launcher-label', 'data-nosnippet': '' });
    launcherText.append(element('strong', 'Навигатор'), ' ', element('span', 'Найти тему или учебник'));
    launcher.append(launcherText);
    const panel = element('section', undefined, {
      id: 'maxexam-public-panel', class: 'panel ' + privateClasses, role: 'dialog', 'aria-modal': 'false',
      'data-nosnippet': '', hidden: ''
    });
    const header = element('header', undefined, { class: 'header' });
    const title = element('div');
    title.append(element('h2', 'Навигатор MathExam', { id: 'maxexam-public-title' }), element('p', 'Поиск по учебникам и тренажёрам', { class: 'role-label' }));
    const close = element('button', '×', { type: 'button', class: 'icon-button', 'aria-label': 'Закрыть помощника' });
    header.append(title, close);
    const log = element('div', undefined, {
      class: 'log ' + privateClasses, role: 'log', 'aria-label': 'Разговор с навигатором', 'aria-live': 'polite',
      'aria-relevant': 'additions', tabindex: '0'
    });
    const form = element('form', undefined, { class: 'form ym-disable-submit ' + privateClasses, autocomplete: 'off' });
    const label = element('label', 'Что хотите найти?', { for: 'maxexam-public-question' });
    const input = element('textarea', undefined, {
      id: 'maxexam-public-question', name: 'navigation-question', rows: '2', maxlength: '400',
      placeholder: 'Например, проценты в 6 классе', autocomplete: 'off', spellcheck: 'false',
      class: 'ym-disable-keys ' + privateClasses
    });
    const submit = element('button', 'Найти материал', { type: 'button', class: 'send' });
    const controls = element('div', undefined, { class: 'form-controls' });
    controls.append(element('small', 'Без имени и контактов'), submit);
    const status = element('p', '', { role: 'status', class: 'status', 'aria-live': 'polite' });
    const useService = element('input', undefined, {type:'checkbox'});
    const serviceChoice = element('label', undefined, {hidden:''});
    serviceChoice.append(useService, ' Разрешить отправку вопросов в MathExam для поиска по сайту');
    function serviceAvailable() {
      return root.SiteDialogueClient?.enabled === true && typeof root.SiteDialogueClient.ask === 'function';
    }
    function updateServiceChoice() {
      serviceChoice.hidden = !serviceAvailable();
      title.querySelector('.role-label').textContent = !serviceChoice.hidden && useService.checked
        ? 'Поиск по сайту · с отправкой вопросов' : 'Поиск по сайту · в браузере';
    }
    updateServiceChoice();
    root.addEventListener('site-dialogue-ready', updateServiceChoice);
    form.append(label, input, controls, serviceChoice, status);
    const footer = element('footer', undefined, { class: 'footer' });
    const clear = element('button', 'Очистить чат', { type: 'button', class: 'clear' });
    const historyNote = element('small', 'История только на этой странице.');
    footer.append(historyNote, clear);
    // Keep local suggestions in this tab. Never store the original free-form
    // question, a server reply, consent, an account link or a draft.
    const historyKey = 'mathexam.navigator.topics.v1';
    let recent = [];
    function privateTab() {
      const q = new URLSearchParams(root.location.search);
      return /^https?:$/.test(root.location.protocol) && !root.MathExamBookEdition &&
        !root.OgeCourseSharedMode && !root.MathExamLearning?.managed && !document.body.dataset.profileBoard &&
        !['class','projector','print','exam'].includes(document.documentElement.dataset.viewMode) &&
        !q.getAll('mode').some(x => ['class','projector','exam','print','board','teacher'].includes(x)) &&
        !['wl','board','learning','groupLesson','room','projector','teacher','embed','embedded',
          'offline','exam','print','clean','preview','challenge','selftest','practice'].some(k => q.has(k));
    }
    function localChoices(actions) {
      return Array.isArray(actions) ? actions.slice(0,3).filter(a =>
        typeof a?.label === 'string' && a.label.length <= 100 && typeof a.text === 'string' && a.text.length <= 400
      ).map(a => ({label:a.label, text:a.text})) : [];
    }
    function remember(response, question) {
      if (!privateTab() || !response || ['privacy','cabinet','unknown','welcome'].includes(response.kind)) return;
      const index = data.catalogue;
      const ids = (response.links || []).map(link => index.find(item => item.url === link.url && item.url.startsWith('/'))?.id).filter(Boolean);
      const actions = localChoices(response.actions);
      if (!ids.length && !actions.length) return;
      const context = publicContext(response.dialog)?.dialog || {};
      if (response.dialog?.percentTopic === true) context.percentTopic = true;
      if (response.kind === 'clarify') context.choices = actions;
      // Use only catalogue text or a restricted mathematical query as a label.
      const topic = /^(?:(?:огэ|егэ|впр|мцко|проценты|дроби|графики|геометрия|деление уголком|отрицательные числа|профиль|база|задание|класс|[5-9]|1[01]|№ ?(?:[1-9]|1\d|2[0-5])) ?){1,5}$/i.test(question)
        ? question : '';
      recent = [...recent, {topic, ids, actions, context, text:response.text.slice(0,3000),
        difficultyCount:response.difficultyCount, referralShown:response.referralShown}].slice(-8);
      try {
        root.sessionStorage.setItem(historyKey, JSON.stringify(recent));
        historyNote.textContent = 'Последние темы и подсказки в этой вкладке.';
      } catch (_) {
        historyNote.textContent = 'История только на этой странице.';
      }
    }
    function restoreHistory() {
      recent = [];
      if (!privateTab()) return;
      try {
        const raw = root.sessionStorage.getItem(historyKey);
        historyNote.textContent = 'Темы и подсказки сохраняются в этой вкладке.';
        if (!raw || raw.length > 80000) return;
        const stored = JSON.parse(raw);
        if (!Array.isArray(stored)) return;
        for (const row of stored.slice(-8)) {
          if (typeof row?.text !== 'string' || row.text.length > 3000 || !Array.isArray(row.ids)) continue;
          const links = row.ids.slice(0,6).map(id => data.catalogue.find(item => item.id === id && item.url.startsWith('/'))).filter(Boolean);
          const actions = localChoices(row.actions);
          if (!links.length && !actions.length) continue;
          const label = typeof row.topic === 'string' && row.topic.length <= 90 && row.topic;
          const article = addMessage(label || links[0]?.title || 'Уточнение темы',true);
          if (!label) article.querySelector('.speaker').textContent = 'Тема поиска';
          showResponse({text:row.text, links, actions, difficultyCount:row.difficultyCount, referralShown:row.referralShown});
          dialog = publicContext(row.context)?.dialog || {};
          if (row.context?.percentTopic === true) dialog.percentTopic = true;
          dialog.choices = localChoices(row.context?.choices);
          recent.push(row);
          greeted = true;
        }
      } catch (_) { historyNote.textContent = 'История только на этой странице.'; }
    }
    shadow.append(stylesheet, panel, launcher);
    const courseSlot = /^\/geometry-memory\/(?:index\.html)?$/.test(root.location.pathname)
      ? document.querySelector('[data-geometry-navigation]')
      : /^(?:\/route\/fractions|\/privacy|\/pedagogam\/konstruktor)\/(?:index\.html)?$/.test(root.location.pathname)
        ? document.querySelector('header [data-school-navigator]') : null;
    if (courseSlot) {
      const local = document.createElement('style');
      local.textContent = '.launcher{position:static;display:flex;min-height:44px;width:44px;height:44px;padding:6px;justify-content:center;border-radius:50%;box-shadow:none}.launcher-label{display:none}';
      shadow.append(local);
      courseSlot.append(host);
    } else document.body.append(host);

    function addMessage(text, visitor) {
      const article = element('article', undefined, { class: 'message ' + (visitor ? 'visitor' : 'navigator') + ' ' + privateClasses });
      article.append(element('p', visitor ? 'Вы' : 'Навигатор', { class: 'speaker' }), element('p', text, { class: 'message-text' }));
      log.append(article);
      // The live transcript stays in memory only.
      while (log.children.length > 40) log.firstElementChild.remove();
      return article;
    }
    function showResponse(response) {
      if (!response || typeof response.text !== 'string') throw Error('UNAVAILABLE');
      const article = addMessage(response.text.slice(0, 3000), false);
      if (response.kind === 'welcome') welcomeCard = article;
      if (Array.isArray(response.links)) {
        const links = element('div', undefined, { class: 'links' });
        for (const row of response.links.slice(0, 6)) {
          const href = safeLink(row?.url);
          if (!href || typeof row.title !== 'string') continue;
          const link = element('a', row.title.slice(0, 160), { href, class: 'route-link ym-disable-tracklink ym-disable-clickmap' });
          if (href.startsWith('https://')) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
          // A chosen lesson can be a route within the current document. Give
          // its workspace back to the visitor without changing the link action.
          link.addEventListener('click', () => setOpen(false));
          if (response.curated && links.childElementCount === 0) link.dataset.topChoice = '';
          links.append(link);
        }
        if (links.childElementCount) article.append(links);
      }
      if (Array.isArray(response.actions)) {
        const actions = element('div', undefined, { class: 'actions' });
        for (const action of response.actions.slice(0, 4)) {
          if (typeof action?.label !== 'string' || typeof action.text !== 'string' || action.text.length > 400) continue;
          const option = element('button', action.label.slice(0, 100), { type: 'button', class: 'choice ym-disable-clickmap' });
          option.addEventListener('click', () => { input.value = action.text; send(); });
          actions.append(option);
        }
        if (actions.childElementCount) article.append(actions);
      }
      if (Number.isInteger(response.difficultyCount)) difficultyCount = Math.max(0, Math.min(20, response.difficultyCount));
      if (typeof response.referralShown === 'boolean') referralShown = referralShown || response.referralShown;
      // Start with the new reply, including its explanation. Jumping to the
      // very bottom can leave only action buttons visible for a long reply.
      log.scrollTop += article.getBoundingClientRect().top - log.getBoundingClientRect().top - 12;
      return article;
    }
    function greet(restore = true) {
      if (greeted) return;
      if (restore) restoreHistory();
      if (greeted) return;
      try { showResponse(data.welcome(root.location.pathname)); greeted = true; }
      catch (_) { status.textContent = 'Навигатор пока не готов. Материалы сайта доступны как обычно.'; }
    }
    function setOpen(value, returnFocus = true) {
      if (value && !permittedPath(root.location.pathname)) return;
      // Keep dialogue text out of the initial page, including the shadow tree.
      if (value && !panel.hasChildNodes()) {
        panel.append(header, log, form, footer);
        panel.setAttribute('aria-labelledby', 'maxexam-public-title');
      }
      open = value; panel.hidden = !value; launcher.setAttribute('aria-expanded', String(value));
      launcher.setAttribute('aria-label', value ? 'Закрыть навигатор' : launcherLabel);
      if (value) { updateServiceChoice(); greet(); input.focus(); }
      else {
        cancelPending(true);
        if (returnFocus) launcher.focus();
      }
    }
    function cancelPending(showLocal) {
      if (!pending) return;
      const request = pending;
      pending = null;
      request.controller.abort();
      serverState = null;
      status.textContent = '';
      if (showLocal) showResponse(request.local);
    }
    useService.addEventListener('change', () => {
      updateServiceChoice();
      cancelPending(true);
      serverState = null;
    });
    function publicContext(previous) {
      if (!previous) return undefined;
      // A visitor may enable the server halfway through a conversation. Pass only
      // reviewed topic keys, never messages or choice labels from the earlier turns.
      const selected = {};
      if (['general', 'twoDigit', 'remainder', 'quotientDigit'].includes(previous.divisionTopic)) selected.divisionTopic = previous.divisionTopic;
      if (['school', 'oge', 'ege', 'ege-base', 'ege-profile'].includes(previous.goal)) selected.goal = previous.goal;
      if (Number.isInteger(previous.grade) && previous.grade >= 5 && previous.grade <= 11) selected.grade = previous.grade;
      if (previous.vprLevelGrade === 7 || previous.vprLevelGrade === 8) selected.vprLevelGrade = previous.vprLevelGrade;
      return Object.keys(selected).length ? {surface:'navigator', dialog:selected} : undefined;
    }
    async function send() {
      if (pending) return;
      if (!open || !permittedPath(root.location.pathname)) return;
      let text = input.value.trim();
      if (!text) { status.textContent = 'Напишите тему или выберите подсказку.'; input.focus(); return; }
      if (text.length > 400) { status.textContent = 'Сократите вопрос до 400 символов.'; return; }
      const sender = shadow.activeElement;
      let reply;
      input.value = ''; status.textContent = '';
      try {
        const preceding = dialog;
        const response = data.respond({ text, pathname: root.location.pathname, difficultyCount, referralShown, dialog });
        if (response.kind === 'about') response.text = response.text.replace('История видна на этой странице до её закрытия.', historyNote.textContent);
        if (response.kind === 'progress' && privateTab() && response.links?.[0]?.url === CABINET + '/learning/#route') {
          response.links.unshift({title:'Мой прогресс и код переноса', url:'/progress/'});
        }
        remember(response, text);
        dialog = response.dialog || null;
        if (welcomeCard) {
          welcomeCard.querySelectorAll('.actions, .links').forEach(row => row.remove());
          welcomeCard = null;
        }
        addMessage(response?.kind === 'privacy' ? 'Сообщение с личными данными скрыто.' : text, true);
        // The local boundary runs first, including the filter for credentials and private links.
        if (response.curated === true || !useService.checked || !serviceAvailable() || response.kind === 'privacy' || response.kind === 'cabinet' || /(?:https?:\/\/|пароль|password|логин|пин[- ]?код|bearer |токен|api[-_ ]?key)/i.test(text)) {
          serverState = null;
          reply = showResponse(response);
        } else {
          const controller = new AbortController();
          const request = {controller, local:response};
          pending = request;
          status.textContent = 'Ждём ответ сервера MathExam…';
          let remote;
          try {
            remote = await root.SiteDialogueClient.ask({
              site:'mathexam', message:text, state:serverState || publicContext(preceding),
              context:{surface:'navigator', pathname:root.location.pathname}
            }, {signal:controller.signal});
          } catch (_) { /* The prepared local response remains available. */ }
          if (pending !== request) return;
          pending = null;
          if (remote?.site === 'mathexam' && typeof remote.reply === 'string' && remote.reply.trim()) {
            serverState = remote.state || null;
            const remoteLinks = (Array.isArray(remote.links) ? remote.links : []).map(link => ({
              title:link?.label, url:safeLink(link?.url)
            })).filter(link => link.url && data.catalogue.some(row => row.url === link.url));
            // The optional server may still be on an older release. Never lose a
            // reviewed first exercise to an empty or unrelated set of links.
            const wanted = response.links?.[0]?.url;
            const agrees = !wanted || response.kind === 'unknown' || remoteLinks[0]?.url === wanted;
            if ((!remoteLinks.length && wanted) || !agrees) {
              serverState = null;
              reply = showResponse(response);
              status.textContent = 'Показаны занятия из справочника сайта.';
            } else {
              reply = showResponse({...response, text:remote.reply, links:remoteLinks, actions:remote.actions || []});
              status.textContent = '';
            }
          } else {
            serverState = null;
            reply = showResponse(response);
            status.textContent = 'Серверный ответ недоступен. Показан результат поиска в браузере.';
          }
        }
        text = '';
      } catch (_) {
        text = ''; status.textContent = 'Не удалось подобрать материал. Попробуйте написать тему и класс.';
      }
      // A delayed answer must respect a new draft or a newer focus choice.
      const removedChoice = sender && !sender.isConnected && document.activeElement === document.body;
      if (!open || input.value || (shadow.activeElement !== sender && !removedChoice)) return;
      if (reply?.querySelector('a, button')) {
        // Read from the explanation; the next Tab reaches its first lesson or choice.
        reply.tabIndex = -1;
        reply.focus({preventScroll:true});
      } else input.focus();
    }
    function reset(showWelcome) {
      cancelPending(false);
      serverState = null;
      useService.checked = false;
      updateServiceChoice();
      input.value = ''; log.replaceChildren(); status.textContent = '';
      greeted = false; difficultyCount = 0; referralShown = false; dialog = null; welcomeCard = null;
      if (showWelcome) greet(false);
    }
    // Navigation is a local action. Preview frames may allow JavaScript while
    // blocking native form submission before a submit event ever reaches us.
    function handleSend(event) {
      event.preventDefault();
      event.stopPropagation();
      send();
    }
    submit.addEventListener('click', handleSend);
    form.addEventListener('submit', handleSend);
    launcher.addEventListener('click', () => setOpen(!open));
    close.addEventListener('click', () => setOpen(false));
    clear.addEventListener('click', () => {
      recent = [];
      if (privateTab()) {
        try { root.sessionStorage.removeItem(historyKey); } catch (_) { /* Reset in-memory chat too. */ }
      }
      reset(open);
      input.focus();
    });
    // Some existing diagram viewers listen on document in capture phase.
    // Intercept only this host's keys before those listeners; keys elsewhere
    // keep their original path and never enter the helper's shortcuts.
    root.addEventListener('keydown', event => {
      const path = event.composedPath();
      if (!path.includes(host)) return;
      event.stopPropagation();
      if (event.key === 'Escape' && open && !event.isComposing) { event.preventDefault(); setOpen(false); }
      else if (event.key === 'Enter' && path[0] === input && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
        handleSend(event);
      }
    }, true);
    for (const name of ['keyup', 'keypress']) root.addEventListener(name, event => {
      if (event.composedPath().includes(host)) event.stopPropagation();
    }, true);
    root.addEventListener('pagehide', () => { reset(false); setOpen(false, false); });
  }
  let skillGifPlayer;

  function loadSkillGifPlayer() {
    if (!skillGifPlayer) {
      skillGifPlayer = new Promise((resolve, reject) => {
        const script = element('script', undefined, { src: '/assets/trainer-skill-gif.js?v=20261112' });
        script.addEventListener('load', () => {
          if (root.MathExamTrainerSkillGif) resolve(root.MathExamTrainerSkillGif);
          else reject(new Error('GIF player unavailable'));
        }, { once: true });
        script.addEventListener('error', reject, { once: true });
        document.head.append(script);
      }).catch(error => {
        skillGifPlayer = null;
        throw error;
      });
    }
    return skillGifPlayer;
  }

  function skillGif(slug, label = 'Наглядный разбор (GIF)') {
    const details = element('details', undefined, { class: 'trainer-skill-gif', 'data-trainer-skill-gif': slug });
    const summary = element('summary', label);
    const status = element('p', '', { 'data-trainer-gif-status': '', role: 'status' });
    details.append(summary, status);
    let pending = false;
    let ready = false;
    details.addEventListener('toggle', async () => {
      if (!details.open || pending || ready) return;
      pending = true;
      status.textContent = 'Загружается пример…';
      try {
        const player = await loadSkillGifPlayer();
        await player.mount(details, slug);
        ready = true;
      } catch (_) {
        status.textContent = 'Разбор не загрузился. Закройте и откройте его ещё раз.';
      } finally {
        pending = false;
      }
    });
    return details;
  }

  function baseSkillGif(anchor) {
    const href = anchor.querySelector('a[href]')?.pathname || '';
    if (href.startsWith('/trainers/oge-basics/percentages/')) return 'base-percent';
    if (href.startsWith('/trainers/oge-basics/fraction-')) return 'fractions';
    if (href.startsWith('/trainers/oge-basics/negative-')) return 'negatives';
    if (href === '/trainers/simple-equations-stepwise.html') return 'oge-equations';
    return null;
  }

  function standaloneTrainer() {
    if (root.self !== root.top || !/^https?:$/.test(root.location.protocol) || root.MathExamBookEdition ||
        root.OgeCourseSharedMode || root.MathExamLearning?.managed || document.body.dataset.profileBoard) return false;
    const params = new URLSearchParams(root.location.search);
    return !['learning', 'board', 'groupLesson', 'g7-board'].some(key => params.get(key) === '1');
  }

  const lessonStyle = '/assets/trainer-lesson-choice.css?v=20261214-book';
  function learningOptionsStyle() {
    if (document.querySelector('[data-lesson-contact-style]')) return;
    document.head.append(element('link', undefined, {
      rel: 'stylesheet', href: lessonStyle, 'data-lesson-contact-style': ''
    }));
  }

  function mountLessonChoices() {
    if (!standaloneTrainer()) return;

    // The placements are public page choices; none is a trainer hint or action.
    // Keep the edition snapshots and existing trainer source files intact.
    const path = root.location.pathname.replace(/\/index\.html$/, '/');
    const dialogRoute = 'dialog[data-profile-skill-dialog] .profile-skill-route';
    const geometry = {
      1: ['На занятии с Натальей Михайловной можно разобрать, как читать чертёж и выбирать свойства фигур.', 'profile-planimetry'],
      2: ['С Натальей Михайловной можно разобрать векторы: как читать рисунок, находить координаты и длину.', 'profile-vectors'],
      3: ['С Натальей Михайловной можно разобрать чертёж объёмной фигуры и понять, какие отрезки понадобятся в решении.', 'profile-stereometry']
    };
    const placements = new Map([
      ['/trainers/long-division-stepwise.html', ['[data-skill-support]', 'beforeend',
        'Наталья Михайловна поможет разобрать деление уголком: от первого неполного делимого до выбора цифры частного.', '#guided-division', 'division']],
      ['/trainers/negative-numbers.html', ['#negative-options', 'beforeend',
        'Хотите разобраться со знаками на числовой прямой? Это можно сделать на занятии с Натальей Михайловной.', null, 'negatives']],
      ['/trainers/oge-task6-fractions.html', ['#settings aside[aria-label="Повторить дроби"]', 'afterend',
        'На занятии с Натальей Михайловной можно разобраться со смыслом дроби, общим знаменателем и порядком действий.', null, 'fractions']],
      ['/trainers/oge-task9-equations.html', ['.generated-help .generated-return', 'beforebegin',
        'Наталья Михайловна поможет разобрать преобразования уравнения и выбрать способ решения.', '.wrap', 'oge-equations']],
      ['/trainers/oge-task11-graphs-trainer.html', ['#task11-more .settings-content > nav', 'afterend',
        'На занятии с Натальей Михайловной можно разобрать, как связаны формула и график.', null, 'oge-graphs']],
      ['/trainers/oge13-inequalities-series.html', ['#hintReturn', 'beforebegin',
        'Наталья Михайловна поможет разобраться, когда меняется знак неравенства и как выбрать нужные промежутки.', null, 'oge-inequalities']],
      ['/trainers/oge-task21-word-problems.html', ['#task21Help', 'beforeend',
        'На занятии с Натальей Михайловной можно потренироваться составлять уравнение по условию задачи.', '#content', 'oge-word-problems']],
      // Keep the remediation panel's single lesson-return link intact.
      ['/ege-baza/path/', ['#ege-remediation', 'afterend',
        'Эту задачу и нужные для неё навыки можно разобрать на занятии с Натальей Михайловной.', '#main', baseSkillGif]],
      ['/ege-profil/start/', [dialogRoute, 'beforeend', anchor => {
        const dialog = anchor.closest('dialog');
        const number = dialog.querySelector('[data-profile-skill-select]')?.value ||
          dialog.querySelector('.profile-skill-subtitle')?.textContent.match(/^№([123])(?:\s|$)/)?.[1];
        return geometry[number];
      }, '#main']],
      ['/ege-profil/trainers/trigonometry.html', [dialogRoute, 'beforeend',
        'Наталья Михайловна поможет разобраться с тригонометрической окружностью, формулами и уравнениями.', '#profile-course-nav', 'profile-trigonometry']]
    ]);
    const placement = placements.get(path);
    if (!placement) return;
    const [selector, position, context, watch, example] = placement;
    const scope = watch ? document.querySelector(watch) : document;
    if (!scope) return;
    const adjacentChoices = new Map();

    function addChoices() {
      for (const [anchor, options] of adjacentChoices) {
        if (scope.contains(anchor)) continue;
        options.remove();
        adjacentChoices.delete(anchor);
      }
      for (const anchor of scope.querySelectorAll(selector)) {
        const neighbor = position === 'beforeend' ? anchor.querySelector(':scope > [data-trainer-learning-options]') :
          position === 'afterend' ? anchor.nextElementSibling : anchor.previousElementSibling;
        if (neighbor?.hasAttribute('data-trainer-learning-options')) continue;
        const [description, slug] = typeof context === 'function' ? (context(anchor) || []) :
          [context, typeof example === 'function' ? example(anchor) : example];
        if (!description) continue;
        learningOptionsStyle();
        const options = element('div', undefined, { 'data-trainer-learning-options': '' });
        if (slug) options.append(skillGif(slug));
        const choice = element('aside', undefined, { class: 'trainer-lesson-choice', 'data-lesson-contact': '' });
        choice.append(element('p', description), element('a', 'Контакты и запись →', {
          href: '/lessons/#contact', target: '_blank', rel: 'noopener noreferrer'
        }));
        options.append(choice);
        anchor.insertAdjacentElement(position, options);
        if (watch && position !== 'beforeend') adjacentChoices.set(anchor, options);
      }
    }

    addChoices();
    if (watch) new root.MutationObserver(addChoices).observe(scope, { childList: true, subtree: true });
  }

  // Printed links also work without a referrer. Only pass a known numbering choice.
  // Keep supplementary examples after the actual exercise in tab order.
  // As with the home link, isolate the public navigation from trainer styles,
  // keyboard handlers, and the document serialized by the graph trainer.
  function mountBookPractice(path, menu, examples) {
    const pages = {
      '/trainers/oge-basics/multiplication-division/quotient-estimate.html': ['d05', 11, 13],
      '/trainers/oge-task11-graphs-trainer.html': ['d06', 38],
      '/trainers/oge-task9-equations.html': ['d07', 34],
      '/trainers/rounding-stepwise.html': ['d08', 13]
    };
    const entry = pages[path];
    if (!entry) return false;
    const params = new URLSearchParams(root.location.search);
    if (['board', 'embed', 'embedded', 'learning', 'groupLesson'].some(k => /^(1|true)$/.test(params.get(k)))) return false;
    const edition = params.get('edition') === '79' ? '79' : '75';
    const suffix = edition === '79' ? '?edition=79' : '';
    const rounding = path === '/trainers/rounding-stepwise.html';
    const place = rounding && document.getElementById('place');
    if (rounding && !place) return false;
    const bar = document.querySelector('body > nav.oge-wayfinding');
    const exercise = document.querySelector('body > main, body > div.wrap');
    if (!bar || bar.hidden || !exercise || !bar.attachShadow) return false;

    const more = element('div', undefined, { 'data-oge-book-extras': '' });
    more.attachShadow({ mode: 'open' }).append(
      element('link', undefined, { rel: 'stylesheet', href: lessonStyle }), menu, examples
    );
    exercise.after(more);
    // These exact URLs also serve other books. Keep those links with the
    // supplementary material instead of interrupting the first action.
    const otherBooks = rounding && document.querySelector('body > details.reader-routes');
    if (otherBooks) {
      // Only the same site's section matters. Never persist or forward a referrer.
      if (document.referrer) {
        try {
          const from = new URL(document.referrer);
          if (from.origin === root.location.origin &&
              /^\/(?:books\/ege|ege-baza|ege-profil|ege-profile)(?:\/|$)/.test(from.pathname)) return true;
        } catch { /* A missing origin is normal for links opened in a PDF. */ }
      }
      exercise.after(otherBooks);
    }
    if (suffix) bar.querySelector('a[href="/trainers/oge-course/"]')?.setAttribute('href','/trainers/oge-course/?edition=79');
    const host = element('div', undefined, { 'data-oge-book-entry': '' });
    const shadow = host.attachShadow({ mode: 'open' });
    const nav = element('nav', undefined, { 'aria-label': 'Курс молодого ОГЭшника · ' + (suffix ? 'PDF' : 'Литрес') });
    const styles = element('style', `
      :host{display:block;color-scheme:light} :host([hidden]){display:none}
      nav{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;
          gap:0 5px;margin:6px auto;width:min(calc(100% - 24px),816px);padding:0 9px;
          background:#eff9f6;border:1px solid #a6d6ca;border-radius:10px;color:#235454;
          font:600 15px/1.35 system-ui,sans-serif}
      a{display:inline-flex;align-items:center;min-height:44px;color:#075e55;text-underline-offset:3px}
      a:focus-visible{outline:3px solid #a66a12;outline-offset:1px}
      a.course{box-sizing:border-box;padding:6px 11px;margin:0;justify-content:center;
        text-decoration:none;text-align:center;border-radius:8px;background:#0e6055;color:white;font-size:16px}
      a.course:hover{text-decoration:underline}
      @media(max-width:620px){a.course{width:100%}}
      details[open]{width:100%;border-top:1px solid #c7dcd4}
      summary{cursor:pointer;line-height:44px;color:#075e55}
      summary:focus-visible{outline:3px solid #a66a12}
      @media(max-width:365px){
        nav{padding-inline:5px;gap:0 3px}
        a.course{padding-inline:4px}
        a .book-label{display:none}
        a{min-width:44px;justify-content:center}
      }
      p{margin:0 0 8px;line-height:1.45;font:400 16px/1.45 system-ui,sans-serif}
      @media print{:host{display:none}}
    `);
    shadow.append(styles, nav);
    function render([key, ...numbers] = []) {
      nav.replaceChildren();
      host.hidden = !key;
      if (!key) return;
      const common = numbers.length > 1;
      nav.append(element('a', 'Весь курс ОГЭ — 25 заданий', {class:'course', href:'/oge/'+suffix+'#all-topics'}));
      if (common) nav.append(element('a', 'Книга', {href:'/books/oge-links.html'+suffix+'#find-topic','aria-label':'Указатель книги ОГЭ'}));
      else {
        const page = element('a', undefined, {
          href: '/books/oge-links.html?edition=' + edition + '&p=' + numbers[0] + '#find-topic',
          'aria-label': 'Все темы со страницы ' + numbers[0] + ' книги ОГЭ'
        });
        page.append(element('span', 'Книга · ', {class:'book-label'}), 'с. ' + numbers[0]);
        nav.append(page);
      }
      for (const p of numbers) {
        nav.append(element('a', common ? 'с. ' + p : '3 задачи', {
          href: '/books/oge-practice/?edition=' + edition + '&t=' + key + '&p=' + p,
          'aria-label': '3 задачи по теме со страницы ' + p + ' книги ОГЭ'
        }));
      }
      const guide = {
        d05:['Деление · №6','Вводи ответ на текущий шаг. Например, 47 до десятков округляется до 50. Когда спросят цифру частного, введи одну цифру. Для проверки умножь её на исходный делитель. Если трудно, открой «Нужна помощь?».'],
        d06:['Графики · №11','Нажми на рисунок, чтобы увеличить его. Под каждой формулой выбери номер графика. Номера не повторяются. Если трудно, открой «Хочешь подсказку?».'],
        d07:['Уравнения · №9','Впиши одно число, например -2 или 1,5. При двух корнях перечитай, какой из них просят. Открой «Хочешь подсказку?», чтобы решить уравнение по шагам.']
      };
      const [topic, instruction] = guide[key] || ['Округление · №1–5','Нажми на разряд округления и на цифру справа от него. Реши, меняется ли разряд. Введи целое число, например 350 при округлении 347 до десятков. Если трудно, открой «Хочешь подсказку?».'];
      const help = element('details');
      help.append(element('summary', 'Как решать'), element('p', topic + '. ' + instruction));
      if (common) {
        help.append(element('p','Три задачи по книге открываются по ссылкам «с. 11» и «с. 13».'));
      }
      nav.append(help);
    }
    if (rounding) {
      const routes = new Map([['1', ['d09', 11]], ['2', ['d10', 11]]]);
      render(params.has('place') ? routes.get(params.get('place')) : entry);
      place.addEventListener('change', () => render(routes.get(place.value)));
      // The exercise updates its existing live region before the event bubbles.
      // On phones that message can be a full screen below the selected digit.
      const mobileLesson = () => !host.hidden && !otherBooks?.open && root.innerWidth <= 600;
      const feedback = exercise.querySelector('#fb');
      const decision = exercise.querySelector('#decision');
      exercise.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || !mobileLesson()) return;
        if (button.id === 'next') {
          exercise.querySelector('#digits button')?.focus({preventScroll:true});
          exercise.querySelector('#prompt')?.scrollIntoView({block:'nearest'});
        } else if (['check','hint','solution'].includes(button.id) ||
            (button.closest('#digits, #decision') && feedback?.classList.contains('err'))) {
          feedback?.scrollIntoView({block:'nearest'});
        } else if (button.closest('#digits') && decision && !decision.hidden) {
          decision.scrollIntoView({block:'nearest'});
        }
      });
      exercise.addEventListener('keydown', event => {
        if (event.key === 'Enter' && event.target.id === 'ans' && mobileLesson()) {
          feedback?.scrollIntoView({block:'nearest'});
        }
      });
    } else render(entry);
    if (entry[0] === 'd06') {
      // On a phone the topic picker and the next button sit well below the
      // new graphs. The trainer has already replaced them at bubble time.
      exercise.querySelector('#m4')?.addEventListener('click', event => {
        if (root.innerWidth > 600 || !event.target.closest('#m4-chips [data-t], #m4-next')) return;
        const heading = exercise.querySelector('#m4-heading');
        if (!heading?.getClientRects().length) return;
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
        (exercise.querySelector('#m4-title') || heading).scrollIntoView({block:'start'});
      });
    }
    bar.after(host);
    return true;
  }

  function mountTrainerEntrances() {
    if (!standaloneTrainer()) return;
    const path = root.location.pathname.replace(/\/index\.html$/, '/');
    // These links belong to the public site. The same lesson markup is also
    // used by fixed editions and offline packages with their own navigation.
    if (path === '/') {
      document.querySelector('#schet .related-reading')?.prepend(element('a', 'Проверить счёт · 8 примеров',
        {href:'/likbez/?from=%2F%23schet'}));
    } else if (path === '/trainers/oge-basics/') {
      document.querySelector('main > .map-hero .lead')?.append(' ',element('a','Проверить счёт и выбрать тренировку →',
        {href:'/likbez/?from=%2Ftrainers%2Foge-basics%2F'}));
    } else if (path === '/trainers/oge-task8-powers-roots.html') {
      import('/likbez/course-links.js').then(m => m.installPowerPractice()).catch(() => {});
    }
    const divisionTopic = ['/topics/delenie-ugolkom/', 'Разбор деления'];
    const divisionPath = ['/trainers/oge-basics/multiplication-division/division-path.html', 'Ступени деления'];
    const fractionTopic = ['/topics/obyknovennye-drobi/', 'Разбор дробей'];
    const percentTopic = ['/topics/procenty/', 'Разбор процентов'];
    const percentPath = ['/trainers/oge-basics/percentages/', 'Все навыки по процентам'];
    const equationsTopic = ['/topics/lineynye-uravneniya/', 'Разбор уравнений'];
    const geometryTopic = ['/topics/oge-geometriya/', 'Разбор геометрии ОГЭ'];
    const geometryPath = ['/trainers/oge-course/#geometry', 'Задания по геометрии ОГЭ'];
    const gradeSeven = ['/geometry-course/grade7/', 'Курс геометрии 7 класса'];
    const geoRightDemo = ['/lessons/#demo-ege', 'К примеру на странице занятий'];
    const routes = new Map();
    const add = (paths, links, options = {}) => {
      for (const name of paths) routes.set(name, { links, ...options });
    };

    add(['/trainers/long-division-stepwise.html'], [divisionTopic, divisionPath, ['/lessons/#demo-division', 'К примеру на странице занятий']], { lesson: false });
    add(['/trainers/long-division-claude.html'], [divisionTopic, divisionPath], { anchor: 'main .hero' });
    add([divisionPath[0]], [divisionTopic, ['/trainers/long-division-stepwise.html', 'Деление по шагам']], { anchor: '.path-hero' });
    add(['/trainers/oge-basics/multiplication-division/quotient-estimate.html'], [divisionTopic,
      ['/trainers/oge-basics/multiplication-division/division-path.html#stage-twoDigit', 'Деление на двузначное число']], { anchor: '#view-practice' });
    add(['/trainers/rounding-stepwise.html'], [divisionTopic, ['/trainers/oge-basics/multiplication-division/quotient-estimate.html', 'Подбор цифры частного']], { anchor: 'main .hero' });

    add(['/trainers/oge-task6-fractions.html'], [fractionTopic,
      ['/trainers/oge-basics/fraction-common-denominator.html', 'Общий знаменатель']], { lesson: false });
    add(['/trainers/oge-basics/fraction-meaning.html'], [fractionTopic,
      ['/trainers/oge-basics/fraction-common-denominator.html', 'Дальше: общий знаменатель']]);
    add(['/trainers/oge-basics/fraction-common-denominator.html'], [fractionTopic, ['/trainers/oge-task6-fractions.html', 'Дроби в ОГЭ №6']]);

    add([percentPath[0]], [percentTopic, ['/trainers/oge-basics/percentages/percent-of-number-and-whole.html', 'Найти процент от числа']]);
    add(['/trainers/oge-basics/percentages/percent-of-number-and-whole.html'], [percentTopic, percentPath]);
    add(['/trainers/oge-1-5-trainers/percent-table-trainer.html'], [percentTopic, percentPath], { anchor: '#result-details' });
    add(['/trainers/simple-equations-stepwise.html'], [equationsTopic, ['/trainers/oge-task9-equations.html', 'Уравнения в ОГЭ №9']], { anchor: 'main .hero' });
    add(['/trainers/oge-task9-equations.html'], [equationsTopic, ['/trainers/simple-equations-stepwise.html', 'Простые уравнения по шагам']], { lesson: false });
    add(['/trainers/oge-task11-graphs-trainer.html'], [['/lessons/#demo-graphs', 'К примеру на странице занятий'],
      ['/trainers/oge-course/', 'Все задания ОГЭ']], { lesson: false });

    add(['/trainers/oge-task15-triangles.html', '/trainers/oge-task16-circle.html', '/trainers/oge-task17-quadrilaterals.html',
      '/trainers/oge-task18-grid.html', '/trainers/task19-trainer.html'], [geometryTopic, geometryPath]);
    add(['/oge/geometry/task-15-external-angle.html'], [geometryTopic,
      ['/trainers/oge-task15-triangles.html', 'Решать задачи №15']]);
    add(['/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html'], [
      ['/trainers/oge-1-5-trainers/practice-1-5-map.html', 'Выбрать сюжет заданий №1–5'], ['/oge/', 'Подготовка к ОГЭ']], { anchor: '#result .result-actions' });

    add(['/stereo-course/textbook/'], [['/lessons/#demo-cone', 'К примеру на странице занятий'],
      ['/stereo-course/', 'Курс стереометрии']], {
      anchor: '.textbook-help', watch: '#textbook-app', match: hash => hash === '#ex-main-0346'
    });
    add(['/ege-profil/start/'], [geoRightDemo, ['/ege-profil/', 'Все задания профильного ЕГЭ']], {
      anchor: '#main', position: 'beforeend', lesson: false, watch: '#main',
      match: hash => /^#(?:practice\/geo-right\/(?:guided|plan|independent)|(?:exam|calm)\/1)$/.test(hash)
    });

    add(['/geometry-course/trainers/ch4-p1-t2-proof-angle-sum.html'], [gradeSeven,
      ['/geometry-course/trainers/ch4-p1-t1-angle-sum-lab.html', 'Исследовать сумму углов']], { anchor: '#bar' });
    add(['/geometry-course/trainers/ch2-p3-t2-proof-asa.html'], [gradeSeven,
      ['/geometry-course/trainers/ch2-p3-t1-overlay-asa.html', 'Увидеть второй признак на чертеже']], { anchor: '#bar' });
    add(['/trainers/ege-profile/log-inequalities/nested.html'], [
      ['/trainers/ege-profile/log-inequalities/index.html#nested-example-title', 'Разбор вложенных логарифмов'],
      ['/trainers/ege-profile/log-inequalities/lesson.html', 'Логарифмические неравенства по шагам']], { anchor: '#current .bottom-actions', watch: '#current' });
    add(['/trainers/negative-numbers-alternative.html'], [
      ['/trainers/oge-basics/negative-number-line.html', 'Потренировать числовую прямую'],
      ['/trainers/negative-numbers.html', 'Сложение и вычитание со знаками']], { anchor: 'main.page > section.card:first-of-type', position: 'beforeend' });

    const examples = new Map();
    const addExamples = (paths, first, second) => {
      for (const name of paths) examples.set(name, [first, second]);
    };
    const division = ['division', 'Деление уголком'];
    const remainder = ['division-remainder', 'Проверка остатка'];
    const denominator = ['fractions', 'Общий знаменатель'];
    const percent = ['base-percent', 'Процент от числа'];
    const whole = ['percent-whole', 'Число по его проценту'];
    const equations = ['oge-equations', 'Преобразование уравнения'];
    const triangle = ['triangle-sum', 'Третий угол треугольника'];
    const exterior = ['triangle-exterior', 'Внешний угол треугольника'];
    const percentTable = ['percent-table', 'Проценты в таблице'];

    addExamples(['/trainers/long-division-stepwise.html', '/trainers/long-division-claude.html', divisionTopic[0]], division, remainder);
    addExamples([divisionPath[0]], division, ['division-zero', 'Ноль в частном']);
    addExamples(['/trainers/oge-basics/multiplication-division/quotient-estimate.html'], ['quotient-estimate', 'Подбор цифры частного'], remainder);
    addExamples(['/trainers/rounding-stepwise.html'], ['rounding-nearest', 'Округление до сотен'], ['rounding-place', 'Округление до тысяч']);
    addExamples(['/trainers/oge-task6-fractions.html'], denominator, ['fraction-multiply', 'Умножение дробей']);
    addExamples(['/trainers/oge-basics/fraction-meaning.html'], ['fraction-parts', 'Что показывают числитель и знаменатель'], ['fraction-of-number', 'Дробь от числа']);
    addExamples(['/trainers/oge-basics/fraction-common-denominator.html', fractionTopic[0]], denominator, ['fraction-subtraction', 'Вычитание дробей']);
    addExamples([percentPath[0], '/trainers/oge-basics/percentages/percent-of-number-and-whole.html', percentTopic[0]], percent, whole);
    addExamples(['/trainers/oge-1-5-trainers/percent-table-trainer.html'], percentTable, ['percent-change', 'Скидка и новая цена']);
    addExamples(['/trainers/simple-equations-stepwise.html', equationsTopic[0]], equations, ['linear-balance', 'Одинаковое действие в обеих частях']);
    addExamples(['/trainers/oge-task9-equations.html'], equations, ['equation-distribute', 'Раскрытие скобок']);
    addExamples(['/trainers/oge-task11-graphs-trainer.html'], ['oge-graphs', 'Коэффициенты линейной функции'], ['graph-points', 'Точки линейной функции']);
    addExamples(['/trainers/oge-task15-triangles.html', '/oge/geometry/task-15-external-angle.html',
      '/geometry-course/trainers/ch4-p1-t2-proof-angle-sum.html', geometryTopic[0]], triangle, exterior);
    addExamples(['/trainers/oge-task16-circle.html'], ['circle-inscribed', 'Вписанный угол'], ['circle-tangent', 'Радиус и касательная']);
    addExamples(['/trainers/oge-task17-quadrilaterals.html'], ['quad-area', 'Площадь трапеции'], ['quad-midline', 'Средняя линия трапеции']);
    addExamples(['/trainers/oge-task18-grid.html'], ['grid-area', 'Площадь треугольника на клетках'], ['grid-diagonal', 'Длина отрезка по клеткам']);
    addExamples(['/trainers/task19-trainer.html'], triangle, ['geometry-statement', 'Контрпример к утверждению']);
    addExamples(['/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html'], percentTable, ['diagnostic-tariff', 'Сравнение тарифов']);
    addExamples(['/stereo-course/textbook/'], ['cone-volume', 'Объём конуса'], ['cone-scale', 'Как меняется объём конуса']);
    addExamples(['/ege-profil/start/'], ['profile-planimetry', 'Теорема Пифагора'], ['profile-area', 'Площадь прямоугольного треугольника']);
    addExamples(['/geometry-course/trainers/ch2-p3-t2-proof-asa.html'], ['triangle-asa', 'Второй признак равенства треугольников'], ['triangle-asa-apply', 'Соответствие сторон равных треугольников']);
    addExamples(['/trainers/ege-profile/log-inequalities/nested.html'], ['log-domain', 'Область допустимых значений'], ['log-decreasing', 'Убывающий логарифм']);
    addExamples(['/trainers/negative-numbers-alternative.html'], ['negatives', 'Сложение на числовой прямой'], ['negative-subtract', 'Вычитание отрицательного числа']);

    const pair = examples.get(path);
    if (!pair) return;

    function exampleGroup() {
      const group = element('section', undefined, {
        class: 'trainer-entry-examples', 'aria-label': 'Наглядные разборы (GIF)', 'data-trainer-entry-examples': ''
      });
      for (const [slug, label] of pair) group.append(skillGif(slug, label));
      return group;
    }

    const route = routes.get(path);
    if (!route) {
      const hero = document.querySelector('.topic-hero');
      if (hero) {
        learningOptionsStyle();
        hero.after(exampleGroup());
      }
      return;
    }
    const { links, anchor: selector = 'nav.oge-wayfinding', position = 'afterend', match, watch, lesson = true } = route;
    let menu;
    let examplesNode;
    let previousAnchor;

    function addLinks() {
      const anchor = document.querySelector(selector);
      if (!anchor || (match && !match(root.location.hash))) {
        menu?.remove();
        examplesNode?.remove();
        return;
      }
      if (menu?.isConnected && examplesNode?.isConnected && previousAnchor === anchor) return;
      menu?.remove();
      examplesNode?.remove();
      learningOptionsStyle();
      menu = element('nav', undefined, { class: 'trainer-entry-links', 'aria-label': 'Переходы по теме', 'data-trainer-entry-links': '' });
      for (const [href, label] of links) {
        menu.append(element('a', label, { href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${label} (в новой вкладке)` }));
      }
      if (lesson) {
        menu.append(element('a', 'Разобрать с репетитором', {
          href: '/lessons/#contact', target: '_blank', rel: 'noopener noreferrer', class: 'trainer-entry-lesson',
          'aria-label': 'Разобрать тему с Натальей Михайловной (в новой вкладке)'
        }));
      }
      previousAnchor = anchor;
      examplesNode = exampleGroup();
      if (mountBookPractice(path, menu, examplesNode)) return;
      anchor.insertAdjacentElement(position, menu);
      menu.after(examplesNode);
    }

    addLinks();
    const observed = watch && document.querySelector(watch);
    if (observed) new root.MutationObserver(addLinks).observe(observed, { childList: true, subtree: true });
    if (match) root.addEventListener('hashchange', addLinks);
  }

  // Course navigation is added only in the standalone web editions. Keep the
  // reviewed textbook payloads, print bundles and board views unchanged.
  function geometryMemoryLinks() {
    const path = root.location.pathname.replace(/index\.html$/, '');
    const track = {
      '/geometry-course/': 'p', '/geometry-course/textbook/': 'p',
      '/stereo-course/': 's', '/stereo-course/textbook/': 's'
    }[path];
    if (!track || !standaloneTrainer()) return;
    const params = new URLSearchParams(root.location.search);
    if (['embedded', 'embed', 'board', 'learning', 'g7-board', 'groupLesson'].some(k => params.has(k))) return;
    const href = '/geometry-memory/?track=' + track;
    function add(anchor, className, where = 'beforeend') {
      if (!anchor || anchor.parentElement?.querySelector('[data-geometry-memory]')) return;
      const link = element('a', 'Геометрия по памяти', { href, 'data-geometry-memory': '' });
      if (className) link.className = className;
      anchor.insertAdjacentElement(where, link);
    }
    if (path.endsWith('/textbook/')) {
      add(document.querySelector('nav.course-nav'), '');
      // The extra return row must leave room for the full figure on a phone.
      if (track === 's') {
        document.head.append(element('style', `
          @media (max-width:430px) {
            #mx-site-return ~ #textbook-app.textbook-reading .textbook-lesson-header { margin-block:2px }
          }
          @media (max-width:360px) {
            #mx-site-return ~ #textbook-app.textbook-reading .textbook-condition { line-height:1.28; margin-bottom:5px }
            #mx-site-return ~ #textbook-app.textbook-reading .textbook-goal { line-height:1.28; margin-block:5px }
          }`));
      }
    } else if (track === 'p') {
      add(document.querySelector('.hero a[href="#course"]'), 'button', 'afterend');
    } else {
      const app = document.getElementById('app');
      if (!app) return;
      const attach = () => add(app.querySelector('.stereo-hero .section-course-link'), 'section-course-link', 'afterend');
      attach();
      new root.MutationObserver(attach).observe(app, { childList: true });
      add(document.querySelector('.course-menu-links'), '');
    }
  }

  // On these lessons a floating launcher covers an answer, a choice or a
  // continuation on small screens. Reuse the book row and the same dialog.
  function placeBookLauncher() {
    const host = document.getElementById(HOST_ID);
    if (!host?.shadowRoot || !standaloneTrainer() || !root.matchMedia) return;
    const params = new URLSearchParams(root.location.search);
    if (['board','learning','groupLesson','g7-board','embed','embedded','room','teacher','exam','print','preview','offline'].some(k => params.has(k))) return;
    const geometry = document.querySelector('#oge-book-step + .bk-course .bk-return');
    const lesson = document.querySelector('[data-oge-reader-path]');
    const direct = document.querySelector('[data-oge-book-entry]:not([hidden])') &&
      ['/trainers/oge-task9-equations.html','/trainers/oge-basics/multiplication-division/quotient-estimate.html'].includes(root.location.pathname);
    if (!geometry && !direct && !lesson) return;
    // The exam and edition links now follow the exercise. Keep the small
    // launcher in the lesson controls so it never covers a choice or diagram.
    const controls = geometry?.closest('.exam-links') &&
      document.querySelector('.atlas-strip, .app > .head > div:last-child');
    const row = controls || geometry || document.querySelector('nav.oge-wayfinding:not([hidden])');
    if (!row) return;
    const narrow = root.matchMedia('(max-width:600px)');
    const styles = element('style', `
      #maxexam-public-assistant[data-oge-inline] + nav.oge-wayfinding{flex-wrap:nowrap!important;column-gap:4px!important;padding-inline:6px 54px!important}
      #maxexam-public-assistant[data-oge-inline] + nav.oge-wayfinding > a{padding:0 2px!important;line-height:1.2!important;min-width:0}
      @media(max-width:350px){
        #maxexam-public-assistant[data-oge-inline] + nav.oge-wayfinding:has(>a:nth-of-type(3)) > a:not([href="/"]){font-size:14px!important;line-height:1.04!important}
      }
      #oge-book-step+.bk-course .bk-return:has(>#maxexam-public-assistant[data-oge-inline]) a{width:auto}
    `);
    const update = () => {
      if (!narrow.matches && !host.hasAttribute('data-oge-inline')) return;
      const focused = host.shadowRoot.activeElement;
      if (narrow.matches) {
        host.dataset.ogeInline = geometry ? 'geometry' : 'bar';
        document.head.append(styles);
        if (geometry) row.append(host);
        // The original return bar is verified byte-for-byte by the book audit.
        else row.before(host);
      } else {
        styles.remove();
        host.removeAttribute('data-oge-inline');
        document.body.append(host);
      }
      focused?.focus({preventScroll:true});
    };
    if (narrow.addEventListener) narrow.addEventListener('change', update);
    else narrow.addListener?.(update);
    update();
  }

  // The same printed URL serves ordinary atlas visitors. Offer an optional
  // worked problem on that page, without redirecting or changing the lesson.
  function bookGeometry() {
    const tasks = {
      '/geometry-course/atlas/inscribed.html':16,
      '/geometry-course/trainers/ch2-p1-t3-proof-sas.html':24,
      '/geometry-course/atlas/chords-tangent.html':25
    };
    const number = tasks[root.location.pathname];
    if (!number || !standaloneTrainer() || document.getElementById('oge-book-geometry')) return;
    const params = new URLSearchParams(root.location.search);
    if (['embed','embedded','board','learning','g7-board','groupLesson'].some(k => params.has(k))) return;
    const script = element('script', undefined, {id:'oge-book-geometry',src:'/assets/oge-book-geometry.js?v=20261217','data-task':number});
    script.addEventListener('load', placeBookLauncher, {once:true});
    document.head.append(
      element('link', undefined, {rel:'stylesheet',href:'/assets/oge-book-geometry.css?v=20261217'}),
      script
    );
  }
  // Page selection belongs here so that private, framed and book views never
  // acquire a second public search box, a different layout or a new dependency.
  function enhanceSchoolPages() {
    // Only the school's own catalogue may run the search UI inside the picker.
    // The assistant, lesson controls and standalone return stay top-level only.
    let shelf = false;
    try {
      shelf = root.top === root.parent && root.parent !== root && root.frameElement?.dataset.mxShelf === 'catalog' &&
        root.parent.location.origin === location.origin && root.parent.location.hash === '#otkryt-1' &&
        root.location.pathname === '/trainers/' && !root.location.search;
    } catch (_) { return; }
    if ((!shelf && !standaloneTrainer()) || !permittedPath(root.location.pathname)) return;
    const params = new URLSearchParams(root.location.search);
    if (['embed','embedded','board','print','preview','offline','room','teacher','learning','groupLesson','g7-board','exam'].some(key => params.has(key))) return;
    const path = root.location.pathname.replace(/\/index\.html$/, '/');
    // Only the web versions of the courses share topic links. Keep boards,
    // account work, downloads and other subjects independent of the guide.
    if (!shelf && !document.getElementById('sg-paths') &&
        (/^\/stereo-course\/(?:(?:literacy|textbook|sections|pogorelov-10-11|merzlyak-1[01]-(?:base|advanced))\/)?$/.test(path) ||
         /^\/trainers\/college-stereometry\//.test(path) ||
         (path === '/trainers/discovery-workshop.html' && params.get('topic') === 'section') ||
         ['/ege-profil/space-methods/', '/ege-profil/atanasyan-10-11/lesson.html',
          '/ege-profil/trainers/stereo-t14.html', '/ege-profil/trainers/stereo/', '/ege-profil/trainers/stereo/trainer.html',
          '/ege-profil/start/', '/ege-profil/part-two/', '/ege-baza/path/', '/ege-baza/labs/'].includes(path))) {
      const maps = element('script', undefined, {id:'sg-paths', src:'/stereo-course/guide/paths.js?v=20261216'});
      maps.addEventListener('load', () => document.head.append(
        element('script', undefined, {src:'/stereo-course/guide/bridge.js?v=20261216'})
      ), {once:true});
      document.head.append(maps);
    }
    const selectedGrade = path === '/geometry-merzlyak/' && /^\?grade=[789]$/.test(root.location.search);
    const readerEdition = (path === '/oge/' || path === '/geometry-course/atlas/inscribed.html') && /^\?edition=(75|79)$/.test(root.location.search);
    const textbook = path === '/geometry-course/textbook/';
    const planes = /^\/geometry-(?:course|merzlyak|pogorelov)\/(?:atlas\/(?:triangle-(?:signs|sas)|merzlyak-base-7-(?:8|11)|pogorelov-base-7-(?:20|27)|similarity(?:-signs|-method)?|trapezoid|inscribed|area-triangle|merzlyak-base-8-(?:8|9|12|13|14|22|23)|pogorelov-base-(?:8-59|9-(?:103|106|107|126|130)))\.html)?$/.test(path)
      || ['/oge/','/topics/oge-geometriya/','/ege-baza/','/ege-profil/'].includes(path);
    if ((planes || textbook) && !shelf && (!root.location.search || selectedGrade || readerEdition) && !root.MathExamBookEdition &&
        !document.getElementById('mx-planimetry-script')) {
      document.head.append(element('script', undefined, {
        id:'mx-planimetry-script',
        src:'/assets/assistant/planimetry' + (textbook ? '-textbook' : '') + '.js?v=20261215r'
      }));
    }
    const hub = new Map([
      ['/', 'home'], ['/trainers/', 'catalog'], ['/courses/', 'courses'],
      ['/foundations/', 'basics'], ['/topics/procenty/', 'percent'],
      ['/topics/', 'topics'], ['/pedagogam/', 'teacher'], ['/vpr/', 'vpr']
    ]).get(path);
    const common = document.querySelector('.site-header .site-nav') &&
      document.querySelector('link[href^="/assets/site.css"]') &&
      !document.body.classList.contains('arz-method') &&
      !/^\/(?:trainers|book|b|learning)\//.test(path);
    const publicGrade = root.MathExamPublicAssistantData?.publicGradeRoute?.(root.location.pathname,root.location.search);
    const planSkill = document.referrer === root.location.origin+'/' && [
      '/ege-profil/trainers/trigonometry.html?topic=equations&skills=1',
      '/ege-profil/trainers/derivative-t8.html?skills=1',
      '/ege-profil/trainers/planimetry-yashchenko-t1.html?skills=1'
    ].some(route => root.location.href === root.location.origin+route);
    if (!shelf && (selectedGrade || publicGrade || planSkill || /^(?:|\?start=(?:part|strips))$/.test(root.location.search)) &&
        (hub || planes || path.startsWith('/pedagogam/') || document.referrer?.startsWith(root.location.origin + '/')) &&
        !document.getElementById('mx-school-return-script')) {
      document.head.append(element('script', undefined, {
        id:'mx-school-return-script', src:'/assets/assistant/school-return.js?v=20261215r'
      }));
    }
    if (!hub && !common) return;
    if (shelf) document.body.dataset.mxShelf = 'catalog';
    if (document.getElementById('mx-school-style')) return;
    document.body.dataset.mxSchool = hub || 'common';
    document.head.append(element('link', undefined, {
      id: 'mx-school-style', rel: 'stylesheet', href: '/assets/assistant/school-navigation.css?v=20261227routes'
    }));
    if (hub === 'teacher' && !root.location.search && !document.getElementById('mx-lesson-desk')) {
      document.head.append(element('script', undefined, {
        id: 'mx-lesson-desk', src: '/pedagogam/lesson-desk.js?v=20261215'
      }));
    }
    if (!hub || !root.MathExamPublicAssistantData) return;
    document.head.append(element('script', undefined, {
      id: 'mx-school-script', src: '/assets/assistant/school-discovery.js?v=20261227routes'
    }));
  }
  function start() {
    mount();
    mountLessonChoices();
    mountTrainerEntrances();
    // The reader strip below is installed synchronously by this same script.
    if (document.querySelector('nav.oge-wayfinding')) Promise.resolve().then(placeBookLauncher);
    bookGeometry();
    geometryMemoryLinks();
    enhanceSchoolPages();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})(window);

/* Public textbook entrance: no changes to the reviewed exercise engine. */
(function(root){
 'use strict';
 const d=root.document,p=root.location.pathname.replace(/\/index\.html$/,'/'),q=new URLSearchParams(root.location.search);
 if(p!=='/geometry-course/textbook/'||root.self!==root.top||q.has('board')||q.has('embed')||q.has('embedded'))return;
 const load=()=>{
  const app=d.getElementById('textbook-app');
  if(!app||d.getElementById('me-atanasyan-entry'))return;
  const box=d.createElement('section');box.id='me-atanasyan-entry';box.className='me-live me-live-course';box.dataset.liveLesson='geometry';box.setAttribute('data-root-only','');box.setAttribute('aria-labelledby','me-live-heading');
  box.innerHTML='<p class="me-live-kicker">Геометрия Атанасяна · 7–9 классы</p><h2 id="me-live-heading">Смотри, что меняется на чертеже</h2><p>Авторские разборы выбранных задач, доказательства и интерактивные чертежи.</p><div class="me-live-links"><button type="button" data-open-book>Перейти к темам и номерам</button></div><details><summary>Открыть чертёж треугольника</summary><h3>Сумма углов треугольника</h3><p class="me-live-fallback">48° + 67° + 65° = 180°. Изменение формы не меняет сумму.</p><div class="me-live-work"></div><div class="me-live-answer" role="status" aria-live="polite"></div><div class="me-live-links"><a class="me-live-primary" href="/geometry-course/trainers/ch4-p1-t1-angle-sum-lab.html">Исследовать на чертеже →</a><a href="/geometry-course/trainers/ch4-p1-t2-proof-angle-sum.html">Собрать доказательство</a><a href="/topics/oge-geometriya/">Геометрия ОГЭ</a></div></details>';
  app.before(box);
  box.querySelector('[data-open-book]').addEventListener('click',()=>app.scrollIntoView({block:'start'}));
  const visible=()=>{box.hidden=Boolean(root.location.hash&&root.location.hash!=='#home'&&root.location.hash!=='#book');};
  visible();root.addEventListener('hashchange',visible);root.addEventListener('popstate',visible);
  if(typeof root.MutationObserver==='function')new root.MutationObserver(visible).observe(app,{childList:true,subtree:true});
  const css=d.createElement('link');css.rel='stylesheet';css.href='/assets/live-search-entry.css?v=20261201b';d.head.append(css);
  const script=d.createElement('script');script.src='/assets/live-search-entry.js?v=20261201b';script.dataset.liveGeometry='1';d.head.append(script);
 };
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',load,{once:true});else load();
})(window);

/* Current lessons only. Public navigation stays outside the immutable book export. */
(function () {
  'use strict';
  if (window.self !== window.top || !/^https?:$/.test(location.protocol)) return;
  const nav = document.querySelector('nav.oge-wayfinding');
  const finder = /^\/(?:oge|trainers\/oge-course)\/(?:index\.html)?$/.test(location.pathname) &&
    document.querySelector('.oge-reader select[name="edition"], #oge-reader-edition');
  const divisionMaps = ['/trainers/oge-basics/multiplication-division/division-path.html',
    '/trainers/oge-basics/multiplication-division/division-course.html'];
  const division = divisionMaps.includes(location.pathname);
  if (!finder && !division && (!nav || nav.hidden)) return;
  // Support for the live exercise after a learner leaves the edition index.
  // Keep the edition and the original navigation functional without this enhancement.
  function bookRoute() {
    if (!location.pathname || !/^https?:$/.test(location.protocol)) return;
    // Two variant selectors replace the query with ?v=... while parsing.
    // Check the incoming URL too, so board/learning mode can never disappear.
    const landing = performance.getEntriesByType?.('navigation')[0];
    const incoming = landing?.name && new URL(landing.name);
    const params = new URLSearchParams(location.search);
    if (['board','learning','embed','embedded','groupLesson','g7-board','room','teacher','exam'].some(k => params.has(k) || incoming?.searchParams.has(k))) return;
    const pagePath = location.pathname.replace(/\/index\.html$/, '/');
    // Keep the overview distinct from the task map. The edition switch below
    // handles these links too, without copying the reader's other parameters.
    if ((pagePath === '/trainers/oge-course/' || pagePath === '/trainers/oge-basics/') &&
        !window.MathExamBookEdition && !window.OgeCourseSharedMode &&
        !['homework','print','offline','preview'].some(k => params.has(k)) &&
        !params.getAll('mode').some(mode => ['exam','teacher'].includes(mode))) {
      const course = pagePath === '/trainers/oge-course/';
      const menu = course ? document.querySelector('.site-header .site-nav') : nav;
      if (menu && !menu.querySelector('a[href="/oge/"],a[href="/oge/?edition=79"]')) {
        const overview = document.createElement('a');
        overview.href = '/oge/';
        overview.textContent = 'Обзор ОГЭ';
        if (course) menu.querySelector('a[aria-current="page"][href="/trainers/oge-course/"]')?.replaceWith(overview);
        else {
          // Leave room for the one-word home link beside the mobile launcher.
          const home = menu.querySelector('a[href="/"]');
          if (home) {
            home.style.flexShrink = '0';
            home.before(overview);
          }
        }
      }
    }
    const lessons = {
      "/oge/geometry/task-15-external-angle.html": ["02", "15", [49], "Отметь два внутренних угла, не смежных с внешним. Сравни их сумму с внешним углом."],
      "/trainers/oge-1-5-trainers/percent-table-trainer.html": ["03", "1–5", [12], "Определи, какое число принято за 100 %. Заполни таблицу, начиная с известной пары."],
      "/trainers/oge-1-5-trainers/practice-1-5-apartments.html": ["04", "1–5", [25], "Сначала найди в условии длину стороны клетки. Для площади понадобится квадрат этой длины."],
      "/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html": ["05", "1–5", [13, 14], "Выбери сюжет, прочитай общее условие и попробуй одно задание без помощи."],
      "/trainers/oge-1-5-trainers/practice-1-5-land-plots.html": ["06", "1–5", [23], "Найди масштаб на плане. Периметр нужен для ограды, площадь — для покрытия участка."],
      "/trainers/oge-1-5-trainers/practice-1-5-map.html": ["07", "1–5", [14], "Выбери знакомый сюжет. Если не знаешь, с чего начать, открой диагностику №1–5."],
      "/trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html": ["08", "1–5", [28], "Разрежь лист пополам. Число листов удваивается, площадь каждого уменьшается вдвое."],
      "/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html": ["09", "1–5", [17], "Посчитай отдельно клетки по горизонтали и вертикали. Сравни путь по дорогам и путь по прямой."],
      "/trainers/oge-1-5-trainers/practice-1-5-roads-schema.html": ["10", "1–5", [19], "Подпиши длину и скорость для каждого участка. Сначала найди время по каждому отрезку пути."],
      "/trainers/oge-1-5-trainers/practice-1-5-stoves.html": ["11", "1–5", [22], "Сверь единицы длины. Чтобы подобрать печь, умножь площадь пола на высоту парной."],
      "/trainers/oge-1-5-trainers/practice-1-5-tariffs.html": ["12", "1–5", [26], "Выпиши, что входит в тариф. Посчитай, на сколько минут или гигабайтов превышен пакет."],
      "/trainers/oge-1-5-trainers/practice-1-5-tires.html": ["13", "1–5", [20], "Найди ширину шины и высоту профиля в процентах. Переведи дюймы в миллиметры, если нужен диаметр."],
      "/trainers/oge-basics/": ["14", "6", [9], "Открой один навык. Если путаешь знаки, начни со сложения и вычитания на прямой."],
      "/trainers/oge-basics/decimal-add-subtract.html": ["15", "6", [9], "Запиши запятую под запятой. Допиши нули справа, чтобы уравнять число знаков после запятой."],
      "/trainers/oge-basics/fraction-common-denominator.html": ["16", "6", [11], "Найди НОК знаменателей. Определи, во сколько раз нужно увеличить каждый знаменатель и числитель."],
      "/trainers/oge-basics/fraction-meaning.html": ["17", "6", [11, 13], "Посчитай равные части целого, затем выделенные части. Проверь, можно ли сократить дробь."],
      "/trainers/oge-basics/multiplication-division.html": ["18", "6", [10], "Если пропущен множитель, раздели произведение на известный множитель."],
      "/trainers/oge-basics/multiplication-division/": ["19", "6", [10, 13], "Выбери деление на одну цифру. После каждого вычитания остаток должен стать меньше делителя."],
      "/trainers/oge-basics/multiplication-division/column-multiplication-one-digit.html": ["20", "6", [10], "Начни с единиц. Десятки из полученного произведения прибавь в следующем разряде."],
      "/trainers/oge-basics/multiplication-division/column-multiplication-two-digit.html": ["21", "6", [10], "Умножь сначала на единицы, затем на десятки. Второе произведение запиши со сдвигом на разряд."],
      "/trainers/oge-basics/multiplication-division/decimal-division-natural.html": ["22", "6", [10], "Дели по разрядам. Перед тем как снести цифру десятых, поставь запятую в частном."],
      "/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html": ["23", "6", [10], "Сделай делитель целым. Передвинь запятую в делимом на столько же знаков вправо."],
      "/trainers/oge-basics/multiplication-division/division-append-zeros.html": ["24", "6", [10], "Если остался остаток, поставь запятую в частном и допиши ноль справа к остатку."],
      "/trainers/oge-basics/multiplication-division/division-with-remainder.html": ["25", "6", [10], "Найди наибольшее кратное делителя, которое не больше делимого. Вычти его из делимого."],
      "/trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html": ["26", "6", [10], "Выбери первый незнакомый шаг деления. Проверь пробную цифру умножением."],
      "/trainers/oge-basics/multiplication-division/long-division-mixed-checkpoint.html": ["27", "6", [10], "Начни без помощи. После деления умножь частное на делитель и сравни с исходным числом."],
      "/trainers/oge-basics/multiplication-division/long-division-one-digit.html": ["28", "6", [10], "Возьми слева столько цифр, чтобы полученное число было не меньше делителя."],
      "/trainers/oge-basics/multiplication-division/long-division-quotient-digit.html": ["29", "6", [10], "На линейке кратных найди последнее число, не превосходящее неполное делимое."],
      "/trainers/oge-basics/multiplication-division/long-division-two-digit.html": ["30", "6", [10], "Округли делитель для прикидки, затем проверь пробную цифру умножением на исходный делитель."],
      "/trainers/oge-basics/multiplication-division/long-division-with-remainder.html": ["31", "6", [10], "В конце прибавь остаток к произведению частного и делителя. Должно получиться делимое."],
      "/trainers/oge-basics/multiplication-division/long-division-zero-in-quotient.html": ["32", "6", [10], "Если после сноса очередной цифры число меньше делителя, запиши 0 в соответствующем разряде частного."],
      "/trainers/oge-basics/multiplication-division/multiplication-ladder.html": ["33", "6", [10], "Возьми известную строку таблицы. Чтобы перейти к следующей, прибавь ещё одну такую же группу."],
      "/trainers/oge-basics/multiplication-division/multiplication-meaning.html": ["34", "6", [10], "Посчитай группы и число предметов в каждой. Покажи на рисунке, что повторяется."],
      "/trainers/oge-basics/multiplication-division/multiplication-mixed.html": ["35", "6", [10], "Вспомни ближайшее известное произведение. Проверь неизвестный множитель делением."],
      "/trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html": ["36", "6", [10], "Найди строку первого множителя и столбец второго. Прочитай число на пересечении."],
      "/trainers/oge-basics/multiplication-division/multiplication-tricks.html": ["37", "6", [10], "Разложи неудобное число на сумму или разность. Умножь каждую часть отдельно."],
      "/trainers/oge-basics/multiplication-division/tabular-division.html": ["38", "6", [10], "Подбери множитель. Если делишь на 6, спроси себя, на что умножить 6, чтобы получить делимое."],
      "/trainers/oge-basics/negative-add-subtract.html": ["39", "6", [11], "Замени вычитание прибавлением противоположного числа. Проверь знак по числовой прямой."],
      "/trainers/oge-basics/negative-number-line.html": ["40", "7", [11, 13, 31], "Отметь ноль. Слева числа меньше, справа больше. Модуль показывает расстояние до нуля."],
      "/trainers/oge-basics/order-of-operations.html": ["41", "6", [9, 13], "Сначала посмотри на скобки. На каждом уровне умножение и деление выполняй слева направо."],
      "/trainers/oge-basics/percentages/": ["42", "1–5", [12], "Определи целое, часть и процент. Выбери навык по тому, какая величина неизвестна."],
      "/trainers/oge-basics/percentages/percent-change.html": ["43", "1–5", [12], "Сравни новую величину с исходной. Изменение в процентах считай от исходного значения."],
      "/trainers/oge-basics/percentages/percent-choose-question.html": ["44", "1–5", [12, 13], "Подчеркни вопрос. Если ищешь целое, поставь рядом с ним 100 %."],
      "/trainers/oge-basics/percentages/percent-final-checkpoint.html": ["45", "1–5", [12], "Реши без подсказки. Проверь, правильно ли выбрана величина, которая составляет 100 %."],
      "/trainers/oge-basics/percentages/percent-meaning.html": ["46", "1–5", [12], "Чтобы получить 1 %, раздели всё количество на 100."],
      "/trainers/oge-basics/percentages/percent-of-number-and-whole.html": ["47", "1–5", [12], "Подпиши целое и часть. Составь две пары из величин и соответствующих им процентов."],
      "/trainers/oge-basics/percentages/proportion.html": ["48", "1–5", [12], "Поставь неизвестное слева. Проверь пропорцию равенством произведений крайних и средних членов."],
      "/trainers/oge-basics/rounding.html": ["49", "1–5", [11, 13], "Если нужны целые упаковки, проверь, хватит ли меньшего целого количества."],
      "/trainers/oge-basics/units-area.html": ["50", "1–5", [11], "Нарисуй квадрат. Если сторона выражена в 100 раз большим числом, для площади множитель равен 100²."],
      "/trainers/oge-basics/units-length-time.html": ["51", "1–5", [11], "Укажи, в каких единицах нужен ответ. Переведи каждую часть в эти единицы и только потом складывай."],
      "/trainers/oge-task10-probability.html": ["53", "10", [36], "Назови нужное событие. Для равновозможных исходов раздели число подходящих на общее число исходов."],
      "/trainers/oge-task12-formulas-trainer.html": ["55", "12", [39], "Обведи в формуле неизвестную величину. Подставь известные числа вместе со знаками."],
      "/trainers/oge13-inequalities-series.html": ["56", "13", [44], "Отметь границы на прямой и проверь знак на каждом промежутке. Учти строгий или нестрогий знак."],
      "/trainers/oge-task14-progressions.html": ["57", "14", [48], "Посчитай число переходов от первого члена к нужному. До седьмого члена шесть переходов."],
      "/trainers/oge-task17-quadrilaterals.html": ["59", "17", [52], "Отметь на рисунке известные длины и углы. Реши, какое свойство связывает их с искомой величиной."],
      "/trainers/oge-task18-grid.html": ["60", "18", [54], "Определи цену клетки. Для площади ищи основание и перпендикулярную к нему высоту."],
      "/trainers/oge-task20-equations.html": ["61", "20", [57], "Для уравнений раскрой «Выбрать тему · другие режимы» и начни с №20.2. Запиши ограничения в тетради и проверь корни."],
      "/trainers/oge-task21-word-problems.html": ["62", "21", [59], "Подпиши, что означает неизвестное и в каких единицах оно измеряется. Вырази остальные величины через него."],
      "/trainers/oge-task22-functions-graphs.html": ["63", "22", [60], "Выпиши область определения. На рисунке отметь исключённые точки, границы частей и точки касания."],
      "/trainers/oge-task23-geometry-calculations.html": ["64", "23", [62], "Перенеси данные на чертёж. Назови теорему, которая свяжет искомый отрезок с известными."],
      "/trainers/oge-task6-fractions.html": ["67", "6", [30], "Определи первое действие. Для сложения дробей нужен общий знаменатель, для умножения можно сразу сокращать."],
      "/trainers/oge-task8-powers-roots.html": ["69", "8", [33], "Проверь, что находится под корнем. Квадратный корень из квадрата числа равен его модулю."],
      "/trainers/task19-trainer.html": ["71", "19", [55], "Проверь каждое утверждение. Для опровержения достаточно одного подходящего контрпримера."],
      "/trainers/oge-task7-number-line.html": ["40", "7", [31], "Сначала найди цену деления и две отметки по сторонам от точки. Для квадратного корня сравни число под корнем с квадратами соседних целых чисел."],
      "/trainers/oge-task15-triangles.html": ["02", "15", [49], "Подпиши углы и равные стороны. Для внешнего угла возьми два внутренних, не смежных с ним."],
      "/trainers/oge-task16-circle.html": ["d02", "16", [51], "Проверь, где находится вершина угла. Для вписанного угла отметь дугу, не содержащую вершину."],
      "/trainers/oge-task24-proofs.html": ["d03", "24", [63], "Выпиши, что дано и что нужно доказать. Укажи основания для каждого равенства. Запиши доказательство в тетради."],
      "/trainers/oge-task25-geometry.html": ["d01", "25", [65], "Сделай чертёж и выпиши цель. Перед вычислением обоснуй, какие треугольники или отрезки можно связать."]
    };
    const lesson = lessons[pagePath];
    const pdf = (params.get('edition') ?? incoming?.searchParams.get('edition')) === '79';
    // Native maps, exercise recommendations and the tens/hundreds switch
    // link directly to another printed lesson. Carry only the PDF flag,
    // never the referring page's other parameters, into those links.
    if (finder || (pdf && (lesson || division || document.querySelector('[data-oge-book-entry]:not([hidden])')))) {
      const direct = new Set([...divisionMaps, '/trainers/oge-task11-graphs-trainer.html','/trainers/oge-task9-equations.html',
        '/trainers/oge-basics/multiplication-division/quotient-estimate.html','/trainers/rounding-stepwise.html',
        '/trainers/oge-course/','/oge/','/oge/skills/']);
      const tracked = new WeakMap();
      const inherit = link => {
        const raw = link.getAttribute('href');
        const prior = tracked.get(link);
        if (finder && finder.value !== '79') {
          if (prior && raw === prior.pdf) link.setAttribute('href', prior.original);
          tracked.delete(link);
          return;
        }
        if (!raw || raw.startsWith('#') || link.hasAttribute('download') || link.parentElement?.dataset.skillReturn === 'only') return;
        let url;
        try { url = new URL(raw, document.baseURI); } catch { return; }
        if (url.origin !== location.origin || url.username || url.password) return;
        const path = url.pathname.replace(/\/index\.html$/, '/');
        if (!lessons[path] && !direct.has(path)) return;
        if (url.search && !/^\?(?:round=hundreds|place=[12](?:&from=division)?|v=[1-9]\d*|topic=(?:base|n\d+)(?:&map=1)?|route=route-[a-z0-9-]+)$/.test(url.search)) return;
        url.searchParams.set('edition','79');
        const target = url.pathname + url.search + url.hash;
        if (finder) tracked.set(link, {original:raw, pdf:target});
        link.setAttribute('href',target);
      };
      const scan = node => {
        if (node.nodeType !== 1) return;
        if (node.matches('a[href]')) inherit(node);
        node.querySelectorAll('a[href]').forEach(inherit);
      };
      const update = () => {
        scan(document.body);
        document.querySelector('[data-oge-book-extras]')?.shadowRoot?.querySelectorAll('a[href]').forEach(inherit);
      };
      if (finder) {
        finder.addEventListener('change',update);
        window.addEventListener('pageshow',update);
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',update,{once:true});
      else update();
      // Diagnostics build the next-lesson cards only after a response.
      new MutationObserver(changes => {
        for (const change of changes) {
          if (change.type === 'attributes') {
            if (change.target.matches('a[href]')) inherit(change.target);
          } else change.addedNodes.forEach(scan);
        }
      }).observe(document.body, {childList:true, subtree:true, attributeFilter:['href']});
    }
    if (finder || !lesson || !nav?.attachShadow || document.querySelector('[data-oge-reader-path]')) return;
    const [key, number, printedPages, move] = lesson;
    const edition = pdf ? '79' : '75';
    // The base practice opens decimal division in a separate tab.
    // Use the existing return control without the full prerequisite menu.
    const decimalTab = key === '23' && params.get('skillReturnMode') === 'tab';
    if ((decimalTab || ['33','35','36','37'].includes(key)) && (params.has('skillReturn') || params.get('skillReturnMode') === 'tab') &&
        [...params.keys()].every(k => ['edition','skillReturn','skillReturnMode'].includes(k)) &&
        !window.MathExamBookEdition && !window.MathExamRemediationManaged && !window.MathExamSkillSupport &&
        !document.querySelector('script[data-skill-support-loader],script[src*="skill-support.js"]')) {
      const script = document.createElement('script');
      script.dataset.skillSupportLoader = 'return';
      script.src = '/trainers/oge-basics/skill-support.js?v=20261217-return';
      document.head.append(script);
    }
    // These two lessons select the variant by replacing the entire query.
    // Preserve just that integer and the explicit PDF choice across reloads.
    if (pdf && (key === '06' || key === '12')) {
      const numberLabel = document.getElementById('vnum');
      const keepEdition = () => {
        if (!/^\?v=[1-9]\d*$/.test(location.search)) return;
        try { history.replaceState(history.state, '', location.search + '&edition=79' + location.hash); }
        catch { /* The links below still use the original numbering. */ }
      };
      keepEdition();
      if (numberLabel) new MutationObserver(keepEdition).observe(numberLabel, {childList:true, characterData:true, subtree:true});
    }
    const pages = pdf && (key === 'd03' || key === 'd01') ? [printedPages[0] + 1] : printedPages;
    const host = document.createElement('div');
    host.setAttribute('data-oge-reader-path', key);
    const shadow = host.attachShadow({mode:'open'});
    const styles = document.createElement('style');
    styles.textContent = `
      :host{display:block;color-scheme:light;width:100%;max-width:100%;flex:0 0 auto}
      *{box-sizing:border-box}
      nav{background:#f2f9f5;border:1px solid #c5ded1;border-radius:11px;
        width:min(100% - 20px,920px);margin:5px auto 8px;display:grid;align-items:center;
        grid-template-columns:minmax(0,1fr) minmax(0,auto);padding:3px;gap:0 8px;
        font:16px/1.35 system-ui,sans-serif;text-align:left;color:#153e31}
      a,button{font:inherit;min-height:44px;display:flex;align-items:center;justify-content:center;
        max-width:100%;font-weight:650;text-align:center;text-decoration:underline;text-underline-offset:3px;
        padding:4px 9px;color:#18563e;border:0;border-radius:8px;cursor:pointer;background:none}
      a.full{background:#145e48;color:white;text-decoration:none}
      button{gap:6px;justify-self:start;font-weight:600;text-decoration:none}
      button:after{content:'+';font-size:22px;line-height:1}
      button[aria-expanded=true]:after{content:'−'}
      a:hover,button:hover{text-decoration:underline}
      :focus-visible{outline:3px solid #995711;outline-offset:2px}
      section{grid-column:1/-1;padding:8px;border-top:1px solid #c5ded1;margin-top:3px}
      p{margin:0 0 8px;line-height:1.46}
      div{display:flex;flex-wrap:wrap;gap:4px}
      .lesson{color:#104330;background:#dcefe5}
      @media(max-width:465px){
        nav{grid-template-columns:39fr 61fr;gap:0 3px}
        a,button{font-size:15px;padding:3px 5px}
        button{justify-self:stretch;gap:3px}
        div a{flex:1 0 100%}
      }
      @media print{:host{display:none}}
    `;
    function link(href, label, style) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      if (style) a.className = style;
      return a;
    }
    const strip = document.createElement('nav');
    strip.setAttribute('aria-label','Книга и курс ОГЭ');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.textContent = 'Книга · №' + number;
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls','reader');
    const panel = document.createElement('section');
    panel.id = 'reader';
    panel.hidden = true;
    const first = document.createElement('p');
    first.textContent = move;
    const practice = document.createElement('p');
    practice.textContent = 'В трёх задачах по книге вводи одно число без единиц, например 2,5. Если трудно, нажми «Подсказка». После проверки открой следующую задачу.';
    const actions = document.createElement('div');
    for (const p of pages) {
      const topic = key === '40' ? (p === 31 ? 'Корни' : 'Числа на прямой') : '3 задачи';
      actions.append(link('/books/oge-practice/?edition=' + edition + '&t=' + key + '&p=' + p,topic + ' · с. ' + p,'lesson'));
      const indexLink = link('/books/oge-links.html?edition=' + edition + '&p=' + p + '#find-topic','Указатель · с. ' + p);
      if (key === '23') {
        indexLink.target = '_blank';
        indexLink.rel = 'noopener';
        indexLink.textContent += ' (новая вкладка)';
      }
      actions.append(indexLink);
    }
    // Lines 1–5 are a single shared story, not five fixed task types.
    const start = number === '1–5' ? '/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html'
      : '/oge/skills/?topic=' + (number === '6' && key !== '67' ? 'base' : 'n' + number);
    if (pagePath !== start) actions.append(link(start + (pdf ? (start.includes('?') ? '&' : '?') + 'edition=79' : ''),number === '1–5' ? 'Диагностика №1–5' :
      number === '6' && key !== '67' ? 'Проверить основы вычислений' : 'Короткая практика №' + number));
    panel.append(first, practice, actions);
    strip.append(toggle,link(pdf ? '/oge/?edition=79#all-topics' : '/oge/#all-topics','Весь курс ОГЭ — 25 заданий','full'),panel);
    function expand(open) {
      toggle.setAttribute('aria-expanded',String(open));
      panel.hidden = !open;
    }
    toggle.addEventListener('click',() => expand(panel.hidden));
    strip.addEventListener('keydown',event => {
      if (event.key === 'Escape' && !panel.hidden) {
        event.stopPropagation();
        expand(false);
        toggle.focus();
      }
    });
    shadow.append(styles,strip);
    nav.after(host);
    // These three practice controls regenerate the question above the answer.
    // Capture the old statement before the native handler replaces the card.
    const practiceStep = {
      '61':['#body','.qbox > button.minimal-new, .qbox > button.nextbtn.morebtn','.qbox > .prompt'],
      '62':['#content','.card > .btnrow > button.btn','.card > .problem[data-slot="stmt"]'],
      d01:['#panel-train','button[data-act="tr-next"]','.task > .cond']
    }[key];
    if (practiceStep) {
      const [container, action, question] = practiceStep;
      const area = document.querySelector(container);
      area?.addEventListener('click', event => {
        if (window.innerWidth > 600) return;
        const button = event.target.closest(action);
        if (!button || button.disabled) return;
        if (key === '62' && !['Другая задача →','Следующая задача →'].includes(button.textContent.trim())) return;
        const previous = area.querySelector(question);
        if (!previous) return;
        const text = previous.textContent;
        requestAnimationFrame(() => {
          const current = area.querySelector(question);
          if (!current?.getClientRects().length || (previous === current && text === current.textContent)) return;
          const figure = key === 'd01' && current.closest('.row')?.querySelector('.fig');
          current.tabIndex = -1;
          current.focus({preventScroll:true});
          (figure || current).scrollIntoView({block:'start'});
        });
      }, true);
    }
    // An older menu can be added after the return bar during page load.
    // Keep the order of all existing controls, including the reviewed examples.
    function arrange() {
      if (nav.nextElementSibling !== host && !host.matches(':focus-within')) nav.after(host);
    }
    // Several older pages focus the answer before the problem can be read.
    // Do not change a deep link, a restored scroll position or an active visit.
    const isNew = landing?.type === 'navigate' && !location.hash && !incoming.hash;
    const affected = ['03','06','10','12','23','60','64','d02'].includes(key);
    const stop = new AbortController();
    if (isNew && affected) {
      for (const name of ['pointerdown','keydown','touchstart','wheel','input']) {
        window.addEventListener(name, () => stop.abort(), {capture:true,once:true,passive:true,signal:stop.signal});
      }
    }
    function prepareLanding() {
      arrange();
      if (!isNew || !affected || stop.signal.aborted) return;
      // A hidden legacy field can relinquish focus while the personal sheet
      // is mounting. The first viewport still belongs to the new condition.
      function showQuestion() {
        if (stop.signal.aborted || location.hash) return;
        const field = document.activeElement;
        const empty = field?.matches('input,textarea') && !field.value;
        if (!empty && field !== document.body) return;
        // Only these two lessons scroll smoothly toward an empty field.
        // Cancel that initial focus before the animation moves the question.
        // Other scrolling (including an activated disclosure) must win.
        const automatic = empty && (key === '03' || key === '23');
        if (!automatic && (navigator.userActivation?.hasBeenActive || host.getBoundingClientRect().top >= -1)) return;
        if (empty) field.blur();
        window.scrollTo({top:0, behavior:'instant'});
      }
      window.addEventListener('scroll',showQuestion,{passive:true,signal:stop.signal});
      // On slow connections a deferred answer field can focus well after
      // DOMContentLoaded. Stop immediately on input, otherwise allow the load
      // event and the initial focus scroll to settle before removing the guard.
      function loaded() {
        showQuestion();
        window.setTimeout(() => stop.abort(),1200);
      }
      if (document.readyState === 'complete') loaded();
      else window.addEventListener('load',loaded,{once:true,signal:stop.signal});
      requestAnimationFrame(showQuestion);
    }
    if (document.readyState === 'complete') prepareLanding();
    else document.addEventListener('DOMContentLoaded',prepareLanding,{once:true});
  }
  bookRoute();
})();

/* Course overview. Preserve the no-script jump and the fixed guide script. */
(function () {
  'use strict';
  if (!/^\/trainers\/oge-course\/(?:index\.html)?$/.test(location.pathname)) return;
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text;
    return element;
  }

  // Upgrade the existing in-page jump. Keep the static map usable without scripts.
  function offerBookAndBasics() {
    if (window.top !== window.self || !/^https?:$/.test(location.protocol) ||
        /(?:^|[?&])(?:board|learning|embed|embedded|groupLesson|g7-board|room|teacher|exam)(?:=|&|$)/.test(location.search)) return;
    var controls = document.querySelector('main > .course-eyebrow');
    if (!controls || controls.querySelector('.reader-course')) return;
    var jump = controls.querySelector('a[href="#all-topics"]');
    var brand = controls.querySelector('span');
    var intro = document.querySelector('main > .intro');
    if (!jump || !brand || !intro || !document.getElementById('all-topics')) return;
    var book = node('a','reader-index','Указатель книги ОГЭ');
    const edition = document.getElementById('oge-reader-edition');
    function syncIndex() {
      const pdf = edition ? edition.value === '79' : new URLSearchParams(location.search).get('edition') === '79';
      book.href = '/books/oge-links.html' + (pdf ? '?edition=79' : '') + '#find-topic';
    }
    syncIndex();
    edition?.addEventListener('change', syncIndex);
    window.addEventListener('pageshow', syncIndex);
    brand.replaceWith(book);
    const styles = document.createElement('style');
    styles.textContent = `
.course-eyebrow .reader-course {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 6px 12px;
  border-radius: 9px;
  background: #145e48;
  color: white;
  font: 650 16px/1.35 system-ui, sans-serif;
  text-decoration: none;
  text-align: center;
  letter-spacing: normal;
  text-transform: none;
}
.course-eyebrow .reader-course:hover { text-decoration: underline; color: white; }
.course-eyebrow .reader-index { display: inline-flex; align-items: center; min-height: 44px; font-size: 16px; }
`;
    document.head.append(styles);
    jump.classList.add('reader-course');
    jump.textContent = 'Весь курс ОГЭ — 25 заданий';
    var start = node('a','','начни с четырёх коротких заданий');
    start.href = '/oge/skills/?topic=base';
    intro.replaceChildren('Знаешь свой номер? Открой его на карте. Если пока трудно считать, ',start,'.');
  }
  offerBookAndBasics();
})();

/* OGE worksheet entrances. Keep textbook copies and embedded rooms unchanged. */
(function () {
  'use strict';
  const path = location.pathname;
  if (!/^\/trainers\/oge-(?:course\/|task\d+-)/.test(path) ||
      window.self !== window.top || !/^https?:$/.test(location.protocol) ||
      window.MathExamBookEdition) return;
  const query = new URLSearchParams(location.search);
  if (['board','learning','embed','embedded','groupLesson','g7-board','room','exam','teacher','homework'].some(k=>query.has(k)) ||
      query.getAll('mode').includes('exam') || document.querySelector('[data-oge-collection]')) return;

  const course = path === '/trainers/oge-course/' || path === '/trainers/oge-course/index.html';
  const collection = {
    '/trainers/oge-task6-fractions.html': ['6', 'Дробь в знаменателе'],
    '/trainers/oge-task8-powers-roots.html': ['8', 'Дроби с корнями'],
    '/trainers/oge-task9-equations.html': ['9.1', '5 типов уравнений'],
    '/trainers/oge-task10-probability.html': ['10.1', '7 типов задач на вероятность'],
    '/trainers/oge-task15-triangles.html': ['15.1', 'Биссектриса и медиана'],
    '/trainers/oge-task16-circle.html': ['16.1', '4 типа задач на окружность'],
    '/trainers/oge-task17-quadrilaterals.html': ['17.1', 'Ромб и трапеция'],
    '/trainers/oge-task20-equations.html': ['20.1', 'Неравенства и системы']
  }[path];
  if (!course && !collection) return;
  const nav = document.querySelector(course ? '.oge-section-nav' : 'nav.oge-wayfinding');
  if (!nav || nav.hidden) return;
  const link = document.createElement('a');
  link.dataset.ogeCollection = course ? 'all' : collection[0];
  link.href = '/oge/novye-zadaniya/' + (course ? '' : '#' + collection[0] + '/1');
  if (course) {
    link.textContent = 'Новые задания ОГЭ-2026 · 37 типов';
    nav.append(link);
  } else {
    link.textContent = 'Сборник ОГЭ-2026 · ' + collection[1] + ' →';
    link.style.cssText = 'box-sizing:border-box;display:flex;align-items:center;min-height:44px;width:100%;max-width:1100px;margin:0 auto;padding:9px 24px;color:#135743;background:#e9f5ee;font:600 16px/1.4 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere';
    // Tab from the return bar must reach the existing book controls first.
    const reader = document.querySelector('[data-oge-book-entry], [data-oge-reader-path]');
    (reader || nav).after(link);
  }
})();

// Start once after native course navigation has been installed.
(() => {
  const start = () => {
    if (self !== top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
        window.MathExamLearning?.managed || window.OgeCourseSharedMode ||
        document.querySelector('script[src^="/assets/shell.js"]')) return;
    // Leave embedded courses and lessons with a self-contained header alone.
    const path=location.pathname.replace(/\/index\.html$/, '/');
    const hub=/^\/(?:catalog|progress|oge|ege-profil|ege-baza|novinki|praktika|pedagogam|trainers|foundations|courses|topics|vpr|mcko|school-discovery|books|zadaniya)\/$/.test(path);
    if (path!=='/' && !hub && !/^\/trainers\/[^/]+\.html$/.test(path) &&
        !document.body.hasAttribute('data-mx-entry') && !document.querySelector('header.site-header .container > nav.site-nav')) return;
    const script = document.createElement('script');
    script.src='/assets/shell.js';
    document.head.append(script);
  };
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
