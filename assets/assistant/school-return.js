/* One public step back. Nothing from a search field, lesson, account or
   dialogue goes into a URL or storage. The browser owns the history entries. */
(() => {
  'use strict';
  if (window.top !== window || !/^https?:$/.test(location.protocol) ||
      window.MathExamBookEdition || document.getElementById('mx-school-return')) return;
  const allow = new Map([
    ['/','На главную'],['/#vybor','К выбору темы'],['/#drobi','К теме «Дроби»'],
    ['/#schet','К вычислениям'],['/#uravneniya','К уравнениям'],['/#procenty','К процентам'],
    ['/#geometriya','К геометрии'],['/#ekzameny','К экзаменам'],['/#school-discovery','К примерам'],
    ['/courses/','К выбору класса'],['/trainers/','К каталогу тренажёров'],
    ['/vpr/','К выбору ВПР'],['/topics/','К разбору тем'],['/topics/procenty/','К теме «Проценты»'],
    ['/foundations/','К базовым навыкам'],['/grade7/','К темам 7 класса'],
    ['/grade7/geometry-rebuild/','К геометрии 7 класса'],
    ['/pedagogam/','В мастерскую учителя'],['/pedagogam/#materialy','К материалам для урока'],
    ['/pedagogam/#teacher-workshop','К созданию тренажёров'],['/pedagogam/#lesson-board','К выбору доски'],
    ['/pedagogam/raboty/','К работам по учебникам'],['/pedagogam/50-trenazherov/','К библиотеке образцов'],
    ['/pedagogam/deepseek/','К курсу для авторов'],['/pedagogam/deepseek/#hint-lab','К мастерской подсказок'],
    ['/pedagogam/#materialy-webcoding','К своему тренажёру'],
    ['/pedagogam/#teacher-sets','К готовым комплектам'],
    ['/pedagogam/#teacher-start','К возможностям для учителя'],
    ['/pedagogam/#materialy-procenty','К уроку · Проценты'],
    ['/pedagogam/#materialy-webcoding-procenty','К тренажёру · Проценты'],
    ['/pedagogam/#materialy-drobi','К уроку · Дроби'],
    ['/pedagogam/#materialy-webcoding-drobi','К тренажёру · Дроби'],
    ['/pedagogam/#materialy-delenie','К уроку · Вычисления'],
    ['/pedagogam/#materialy-webcoding-delenie','К тренажёру · Вычисления'],
    ['/pedagogam/#materialy-uravneniya','К уроку · Уравнения'],
    ['/pedagogam/#materialy-webcoding-uravneniya','К тренажёру · Уравнения'],
    ['/pedagogam/#materialy-treugolniki','К уроку · Треугольники'],
    ['/pedagogam/#materialy-webcoding-treugolniki','К тренажёру · Треугольники'],
    ['/topics/oge-geometriya/','К геометрии ОГЭ'],['/topics/oge-geometriya/#planimetry','К геометрии ОГЭ'],
    ['/oge/','К ОГЭ'],['/ege-profil/','К профильному ЕГЭ'],
    ['/oge/#planimetry','К планиметрии ОГЭ'],['/ege-baza/','К базовому ЕГЭ'],
    ['/ege-profil/#planimetry','К планиметрии ЕГЭ']
  ]);
  for (const [path, name] of [['/geometry-course/','Атанасян'],['/geometry-merzlyak/','Мерзляк'],['/geometry-pogorelov/','Погорелов']]) {
    allow.set(path,'К курсу · '+ name);
    allow.set(path+'#planimetry','К планиметрии · '+ name);
    for (const [part,figure] of [['podobie','Трапеция'],['podobie-sam','Треугольник'],['podobie-krug','Окружность'],['ravenstvo','Пересечение'],['ravenstvo-sam','Диагональ'],['ravenstvo-pary','Два треугольника']]) {
      allow.set(path+'#'+part,'К задаче · '+figure);
    }
  }
  allow.set('/geometry-course/textbook/','К задачам Атанасяна');
  for (const n of [651,659,847,862]) {
    for (const part of (n===659 ? [1,2,3] : [1])) {
      allow.set('/geometry-course/textbook/#atanasyan-7-9-main-'+n+'-part-'+part,
        'К задаче №'+n+(n===659?' '+['а','б','в'][part-1]:'')+' · Атанасян');
    }
  }
  const selectedGrade = url => /^\/geometry-merzlyak\/(?:index\.html)?$/.test(url.pathname) && /^\?grade=[789]$/.test(url.search);
  for (const grade of [7,8,9]) {
    for (const fragment of ['','#planimetry','#podobie','#podobie-sam','#podobie-krug','#ravenstvo','#ravenstvo-sam','#ravenstvo-pary']) {
      allow.set('/geometry-merzlyak/?grade='+grade+fragment,allow.get('/geometry-merzlyak/'+fragment)+' · '+grade+' класс');
    }
  }
  const readURL = value => { try {
    const url = new URL(value, location.href);
    if (url.origin !== location.origin || url.username || url.password ||
        !selectedGrade(url) && !(window.MathExamPublicAssistantData?.publicGradeRoute?.(url.pathname,url.search)) && !/^(?:|\?start=(?:strips|part))$/.test(url.search) ||
        !/^\/[a-z0-9._/-]*$/i.test(url.pathname) || url.pathname.includes('//') ||
        /(?:board|invite|admin|login|account|archive|session|print|offline|private|testing-hub|preview|download|export)|^\/(?:assets|learning|b|book|tools|docs)\//i.test(url.pathname)) return null;
    return url;
  } catch (_) { return null; }};
  const clean = url => url.pathname.replace(/\/index\.html$/, '/');
  const known = url => {
    if (!url || url.search && !selectedGrade(url)) return '';
    const path = clean(url)+url.search;
    if (allow.has(path+url.hash)) return path+url.hash;
    if (/^#(?:otkryt-|room|invite|auth|board|exam|pass|pin)/i.test(url.hash)) return '';
    return allow.has(path) ? path : '';
  };
  const arrival = performance.getEntriesByType('navigation')[0]?.name;
  // Only these complete public destinations may bypass the generic
  // query filter. They never become sources or use a stored return hint.
  const skill = window.navigation?.currentEntry && document.referrer === location.origin+'/' &&
    (!arrival || arrival === location.href) && [
      '/ege-profil/trainers/trigonometry.html?topic=equations&skills=1',
      '/ege-profil/trainers/derivative-t8.html?skills=1',
      '/ege-profil/trainers/planimetry-yashchenko-t1.html?skills=1'
    ].some(route => location.href === location.origin+route);
  const here = skill ? new URL(location.href) : readURL(location.href);
  if (!here || !skill && arrival && !readURL(arrival)) return;
  // Only the strip exercise links back to the short check. Do not turn the
  // check into a general navigation hub or change previous hub indices.
  const strips = here.pathname === '/trainers/oge-basics/fraction-common-denominator.html' &&
    here.search === '?start=strips' && (!here.hash || here.hash === '#practice');
  const plan = '/#learning-journey';
  allow.set(plan, 'К плану занятий');
  const check = '/route/fractions/';
  if (strips) allow.set(check, 'К своему примеру');
  const nav = window.navigation;
  // Older browsers strip the fragment from a referrer. Hand off only a
  // public hub index and a catalogue id, once, in the same tab.
  const transferKey = 'mathExam.returnHint.v1';
  const hubs = Array.from(allow.keys());
  const catalogueId = url => window.MathExamPublicAssistantData?.catalogue?.find(
    row => row.url === url.pathname+url.search+url.hash ||
      (url.search && window.MathExamPublicAssistantData?.publicGradeRoute?.(url.pathname,url.search)
        ? row.url.split('#')[0] === url.pathname+url.search : row.url === clean(url))
  )?.id;
  const examHubs = new Set(['/ege-profil/','/oge/','/ege-baza/']);
  let hintedGrade, hintedPlane;
  function previousHint(referrer) {
    if (nav || reentry !== 'navigate') return '';
    try {
      const hint = JSON.parse(sessionStorage.getItem(transferKey));
      sessionStorage.removeItem(transferKey);
      if (!hint || !Number.isSafeInteger(hint.hub) || !Number.isSafeInteger(hint.when) ||
          hint.when > Date.now() || Date.now()-hint.when > 60000 ||
          !hint.id || hint.id !== catalogueId(here)) return '';
      const source = hubs[hint.hub];
      if (!source || source.split('#')[0] !== clean(referrer)+referrer.search) return '';
      if (source==='/courses/' && Number.isSafeInteger(hint.grade)) hintedGrade=hint.grade;
      if (hint.plane===true && examHubs.has(source.split('#')[0])) hintedPlane=true;
      return source;
    } catch (_) { return ''; }
  }
  function snapshot() {
    try { return nav?.currentEntry?.getState()?.mathExamReturn || (!nav && history.state?.mathExamReturn); } catch (_) { return null; }
  }
  function remember(e) {
    if (!known(readURL(location.href)) || e.defaultPrevented ||
        e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.composedPath().find(el => el instanceof HTMLAnchorElement);
    if (!a || a.hasAttribute('download') || a.target && a.target !== '_self') return;
    const target = readURL(a.href);
    if (!target || clean(target) === clean(here)) return;
    const group = [...document.querySelectorAll('#chips .chip')].findIndex(b=>b.classList.contains('active'));
    const grade = [...document.querySelectorAll('.mx-grade button[aria-controls="mx-grade-resources"]')].findIndex(b=>b.getAttribute('aria-pressed') === 'true');
    // Only positions in the published lesson and a scroll offset. Never user text.
    const plane = e.composedPath().includes(document.getElementById('planimetry'));
    // On a repeated visit clear our last selection when the learner
    // leaves through another section of the same exam page.
    if (examHubs.has(clean(here)) && !plane && !snapshot()?.plane) return;
    try {
      if (!nav) {
        const id = catalogueId(target);
        const hub = hubs.indexOf(known(readURL(location.href)));
        try {
          if (id && hub >= 0) sessionStorage.setItem(transferKey,JSON.stringify({id,hub,when:Date.now(),grade:grade>=0?grade:undefined,plane:plane||undefined}));
          else sessionStorage.removeItem(transferKey);
        } catch (_) { /* The referrer still provides a link to the parent page. */ }
      }
      const state = nav?.currentEntry?.getState?.() || history.state;
      if (state && !state.mathExamReturn) return;
      const payload = {mathExamReturn:{grade,group,top:Math.round(scrollY),...(plane?{plane:true}:{})}};
      if (nav?.updateCurrentEntry) nav.updateCurrentEntry({state:payload});
      else if (!nav && !history.state) history.replaceState(payload,'');
      else if (!nav && history.state?.mathExamReturn) history.replaceState({...history.state,...payload},'');
    } catch (_) { /* Some browsers do not allow updating the current entry. */ }
  }
  document.addEventListener('click',remember);
  const saved = snapshot();
  const reentry = performance.getEntriesByType('navigation')[0]?.type;
  function restore() {
    if (!saved || !['back_forward','reload'].includes(reentry) || !known(here)) return;
    const grade = document.querySelectorAll('.mx-grade button[aria-controls="mx-grade-resources"]')[saved.grade];
    if (!/^#class-(?:5|6|7|8|9|10-11)$/.test(location.hash) && grade && grade.getAttribute('aria-pressed') !== 'true') grade.click();
    const chip = document.querySelectorAll('#chips .chip')[saved.group];
    if (chip && !chip.classList.contains('active')) chip.click();
    const input = document.querySelector('#search');
    if (input?.value) input.dispatchEvent(new Event('input',{bubbles:true}));
    if (Number.isSafeInteger(saved.top) && saved.top >= 0) {
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        window.scrollTo({top:saved.top,behavior:'instant'});
      });
    }
  }
  if (saved) {
    if (document.readyState==='complete') requestAnimationFrame(restore);
    else window.addEventListener('load',restore,{once:true});
  }
  // Never go blindly back or reflect a referrer in markup. Reuse one
  // named, same-origin entry and only if the referring document agrees.
  if (!document.referrer) return;
  const referrer = readURL(document.referrer);
  if (!referrer || !known(referrer) || clean(here) === clean(referrer)) return;
  let previous = null;
  try {
    const entries = nav?.entries?.() || [];
    for (let i=(nav?.currentEntry?.index ?? 0)-1;i>=0;i--) {
      const u = entries[i].url && readURL(entries[i].url);
      if (!u || !entries[i].sameDocument && clean(u) !== clean(referrer)) break;
      if (entries[i].sameDocument) continue;
      if (known(u) && clean(u) === clean(referrer)) previous = entries[i];
      break;
    }
  } catch (_) { /* Ordinary labelled links remain available. */ }
  if (skill && (previous?.url !== location.origin+plan || previous.index !== nav.currentEntry.index-1)) return;
  const exact = previous ? readURL(previous.url) : referrer;
  const source = previousHint(referrer) || known(exact);
  // Legacy browsers strip the anchor and consume their one-time hint.
  // Only reuse a plan marker when the referrer is still the public home.
  const fromPlan = !nav && reentry !== 'navigate' && saved?.plan === true;
  const path = strips && !previous && source === '/' ? (fromPlan ? plan : '/#drobi') : source;
  if (!path) return;
  if (clean(here) === check && (path === '/#drobi' || path === '/') &&
      document.querySelector('#mathexam-home-navigation a[href="/#drobi"]')) return;
  const savedSource = previous?.getState()?.mathExamReturn;
  // Reuse the exam's own navigation for unrelated entries. An extra bar
  // above a task can push a first-screen diagram out of view on a phone.
  if (examHubs.has(path.split('#')[0]) && !savedSource?.plane && !hintedPlane) return;
  const main = document.querySelector('main');
  const shell = getComputedStyle(document.body);
  const wide = shell.display === 'flex' && shell.flexDirection.startsWith('row');
  const container = wide ? main || document.querySelector('body > article,body > section,body > div') : document.body;
  if (!container || container.matches('dialog,[hidden]')) return;
  if (container.querySelector('[data-oge6-return]')) return;
  const host = document.createElement('div');
  host.id = 'mx-school-return';
  host.style.cssText = 'display:block;grid-column:1/-1;align-self:stretch;width:100%;min-width:0;flex:none;position:relative;box-sizing:border-box';
  const shadow = host.attachShadow({mode:'open'});
  const style = document.createElement('style');
  style.textContent = ':host{color-scheme:light}nav{background:#e8f3ef;border-bottom:1px solid #c5dcd5;padding:2px max(14px,calc((100% - 1100px)/2));text-align:left}a{display:inline-flex;align-items:center;min-height:44px;font:600 15px/1.3 system-ui,sans-serif;color:#075e56;max-width:100%;text-decoration:none;overflow-wrap:anywhere}a:hover{text-decoration:underline;text-underline-offset:3px}a:focus-visible{outline:3px solid #a44b17;outline-offset:1px}@media print{:host{display:none!important}}';
  const bar = document.createElement('nav');
  bar.setAttribute('aria-label','Предыдущий раздел');
  const link = document.createElement('a');
  link.href = path;
  const grade = ['5','6','7','8','9','10–11'][savedSource?.grade ?? hintedGrade];
  if (grade && path==='/courses/') link.href = path+'#class-'+grade.replace('–','-');
  if ((savedSource?.plane || hintedPlane) && allow.has(path+'#planimetry')) link.href=path+'#planimetry';
  const label = grade && path === '/courses/' ? 'К выбору класса · ' + grade : allow.get(known(readURL(link.href))) || allow.get(path);
  link.textContent = '← ' + label;
  link.addEventListener('click',e=>{
    if (!previous || e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    const entry = nav.entries().find(v=>v.key===previous.key && v.url===previous.url && v.index < nav.currentEntry.index);
    if (!entry || known(readURL(entry.url)) !== path) return;
    e.preventDefault();
    nav.traverseTo(entry.key).finished.catch(()=>location.assign(link.href));
  });
  bar.append(link);
  shadow.append(style,bar);
  const head = container.querySelector(':scope > header.site-header');
  if (head) head.after(host);
  else container.prepend(host);
  if (skill) {
    // A modal makes the page inert. Move the same link in and out with the map.
    function followMap() {
      const dialog = document.querySelector('dialog[data-profile-skill-dialog]');
      const header = dialog?.querySelector('.profile-skill-header');
      if (!header) return;
      const place = () => dialog.open ? header.after(host) : container.prepend(host);
      new MutationObserver(place).observe(dialog,{attributes:true,attributeFilter:['open']});
      place();
    }
    if (document.readyState === 'complete') followMap();
    else window.addEventListener('load',followMap,{once:true});
  }
  if (strips && [plan,check,'/#drobi','/trainers/'].includes(path)) {
    // The strip lesson is optional. If its assets fail, leave the original
    // course and book controls intact. The trainer owns both sets of drafts.
    function simplifyStrips() {
      if (!document.body.classList.contains('fs-show-entry')) return;
      const scoped = document.createElement('style');
      scoped.textContent = `
        body.fs-show-entry :is(nav.oge-wayfinding,[data-oge-reader-path],[data-oge-school]){display:none!important}
        body.fs-show-entry #maxexam-public-assistant[data-oge-inline="bar"]{position:absolute;top:0;right:0;width:56px;height:56px}
      `;
      document.head.append(scoped);
      bar.setAttribute('aria-label','Сложение дробей');
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
      style.textContent += 'nav a+a{text-align:right}@media(max-width:600px){nav{padding:6px 60px 6px 12px}a{font-size:14px}}';
      const practice = document.createElement('a');
      practice.href = '#practice';
      practice.textContent = 'Решить самому';
      // Following the complete URL without a fragment reloads the page and
      // drops the original referring topic. Use the trainer's own hash router.
      document.getElementById('fs-entry').addEventListener('click',e=>{
        if (!e.target.closest('a.fs-intro') || location.hash !== '#practice' ||
            e.defaultPrevented || e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        location.hash = '';
      });
      function syncPractice() {
        if (!nav && path === plan) {
          try {
            if (!history.state) history.replaceState({mathExamReturn:{plan:true}},'');
          } catch (_) { /* The ordinary link to the topic remains available on reload. */ }
        }
        if (location.hash === '#practice') practice.remove();
        else bar.append(practice);
      }
      window.addEventListener('hashchange',syncPractice);
      syncPractice();
    }
    if (document.readyState === 'complete') simplifyStrips();
    else window.addEventListener('load',simplifyStrips,{once:true});
  }
  // A floating button can cover the last square of the chocolate bar.
  // When a school return is available, give the existing control its own
  // place next to the link. Keep its shadow root, keyboard and dialog.
  if (here.pathname === '/trainers/prosto-procenty-6.html') {
    const assistant = document.getElementById('maxexam-public-assistant');
    const control = assistant?.shadowRoot?.querySelector('.launcher[aria-expanded="false"]');
    if (control && assistant.parentElement === document.body) {
      const placement = document.createElement('style');
      placement.textContent = '@media screen{.launcher{position:static;width:auto;height:auto;min-height:44px;gap:6px;border-radius:12px;padding:5px 9px;box-shadow:none}.launcher-label{display:block;position:static;clip-path:none;width:auto;height:auto}.launcher-label strong{font-size:14px}.launcher-label>span,.launcher-mark{display:none}.panel{bottom:12px}}';
      assistant.shadowRoot.append(placement);
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';
      bar.append(document.createElement('slot'));
      host.append(assistant);
    }
  }
})();
