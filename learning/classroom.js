// Load in <head> before the first paint. Only explicitly supported lesson pages
// participate. No session IDs, drafts or messages belong in a classroom URL.
(() => {
  'use strict';
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  const file = location.protocol === 'file:';
  const base = file ? document.querySelector('link[rel="canonical"]')?.href : location.href;
  if (!base || window.self !== window.top) return;
  const path = new URL(base).pathname;
  const explicit = query.get('wl') === '1' || query.get('mode') === 'class';
  const projector = query.get('projector') === '1';
  const isTeacher = path.startsWith('/pedagogam/');
  const noHints = query.get('hints') === '0';
  const qrSource = new URL('qr.js', document.currentScript?.src || new URL('/learning/classroom.js',base)).href;
  let active = explicit;
  // Preserve a same-tab lesson through redirects, never on a fresh visit from
  // search or in the teacher's own window. Direct links also work without storage.
  try {
    const ref = document.referrer && new URL(document.referrer);
    if (!isTeacher && !query.has('wl') && !query.has('teacher') && ref &&
        ref.origin === location.origin && ref.searchParams.get('wl') === '1' &&
        sessionStorage.getItem('mathexam_view_mode') === 'class') active = true;
    if (active) sessionStorage.setItem('mathexam_view_mode', 'class');
    else sessionStorage.removeItem('mathexam_view_mode');
  } catch { /* The parameter alone is sufficient. */ }
  if (active) {
    root.dataset.viewMode = 'class';
    root.dataset.hints = noHints ? 'off' : 'on';
    if (projector) root.dataset.projector = 'on';
  }

  const checks = ['/trainers/oge-basics/negative-add-subtract.html', '/ege-profil/trainers/part2-recon.html'];
  const settings = ['set','level','pairs','seed','v','timer','count','scene','task','trap','track','pair','edition','probe'];
  function shareUrl(button) {
    const source = new URL(button?.dataset.classShare || (file ? base : location.href), base);
    if (file && !button?.dataset.classShare) {
      source.search = location.search;
      source.hash = location.hash;
    }
    const url = new URL(source.pathname, base);
    url.searchParams.set('wl','1');
    for (const key of settings) {
      const value = source.searchParams.get(key);
      if (value && /^[a-zA-Z0-9._,-]{1,64}$/.test(value)) url.searchParams.set(key, value);
    }
    if (source.pathname.startsWith('/trainers/vilenkin6-percent/') && source.searchParams.get('lesson') === 'chocolate') {
      url.searchParams.set('lesson', 'chocolate');
      if (source.searchParams.get('all') === '1') url.searchParams.set('all', '1');
    }
    if (source.searchParams.get('mode') === 'week-check') url.searchParams.set('mode','week-check');
    if (/^#(?:step-(?:10|[1-9])|number-\d{1,2}|fipi\/2027\/\d{1,2}|exam|calm|course-catalog|[a-z-]+(?:\/[a-z-]+)?)$/.test(source.hash)) url.hash = source.hash;
    return url;
  }

  let encoder;
  async function draw(target, text) {
    target.dataset.link = text;
    try {
      if (!window.QR && !encoder) encoder = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = qrSource;
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      await encoder;
      if (target.dataset.link !== text) return;
      target.innerHTML = window.QR.svg(window.QR.encode(text), {label:'QR-код задания'});
    } catch {
      target.textContent = 'QR-код недоступен. ' + (projector ? text : 'Скопируйте ссылку ниже.');
    }
  }

  function show(button) {
    const url = shareUrl(button);
    const dialog = document.createElement('dialog');
    dialog.className = 'mx-issue';
    dialog.setAttribute('aria-labelledby','mx-issue-title');
    dialog.setAttribute('data-nosnippet','');
    dialog.innerHTML = `
      <form method="dialog"><strong id="mx-issue-title">Выдать классу</strong><button autofocus>Закрыть</button></form>
      <p class="mx-topic"></p>
      <div class="mx-issue-body">
        <div class="mx-code"></div>
        <div class="mx-options">
          <p>Ученик откроет задание без меню сайта и записи на занятия. Попросите показать результат на экране.</p>
          <label><input type="checkbox"> Без подсказок</label>
          <button type="button" class="mx-expand" aria-pressed="false">Увеличить QR-код</button>
          <a class="mx-download" download="MathExam-QR.svg" hidden>Скачать QR-код · SVG</a>
          <a class="mx-project" target="_blank" rel="noopener noreferrer">На проектор →</a>
        </div>
      </div>
      <input type="text" readonly aria-label="Чистая ссылка на задание">
      <div class="mx-send"><button type="button">Скопировать ссылку</button>
      <a target="_blank" rel="noopener noreferrer">Глазами ученика →</a></div>
      <div role="status"></div>`;
    const find = css => dialog.querySelector(css);
    find('.mx-topic').textContent = button.dataset.classTitle || document.querySelector('h1')?.innerText || document.title;
    const check = find('[type=checkbox]');
    check.parentElement.hidden = !(checks.includes(url.pathname) ||
      (url.pathname === path && document.body.hasAttribute('data-class-check')));
    const field = find('[readonly]');
    const status = find('[role=status]');
    const download = find('.mx-download');
    function update() {
      if (check.checked) url.searchParams.set('hints','0');
      else url.searchParams.delete('hints');
      field.value = find('.mx-send a').href = url.href;
      const screen = new URL(url);
      screen.searchParams.set('projector','1');
      find('.mx-project').href = screen.href;
      status.textContent = '';
      download.hidden = true;
      const text = url.href;
      draw(find('.mx-code'), text).then(() => {
        const svg = find('.mx-code svg');
        if (!svg || text !== url.href) return;
        download.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
        download.hidden = false;
      });
    }
    check.onchange = update;
    find('.mx-send button').onclick = async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent = 'Ссылка скопирована. Можно вставить её в дневник.';
      } catch {
        field.focus();
        field.select();
        status.textContent = 'Ссылка выделена. Скопируйте её вручную.';
      }
    };
    const zoom = find('.mx-expand');
    zoom.onclick = () => {
      const large = dialog.classList.toggle('mx-big');
      zoom.setAttribute('aria-pressed', String(large));
      zoom.textContent = large ? 'Уменьшить QR-код' : 'Увеличить QR-код';
      dialog.scrollTop = 0;
    };
    dialog.onclose = () => { dialog.remove(); button.focus({preventScroll:true}); };
    document.body.append(dialog);
    update();
    dialog.showModal();
  }

  // Keep the student within pages that implement this mode. The original
  // fragment and the exercise's own parameters remain available to its router.
  function lesson(u) {
    return u.origin === location.origin && (
      u.pathname === path ||
      /^\/trainers\/vilenkin6-(?:percent|proportion)\/(?:index\.html)?$/.test(u.pathname) ||
      /^\/ege-profil\/(?:index\.html|(?:start|part-two|azbuka-metodov)\/(?:index\.html)?|trainers\/(?:part2-recon|contrast-pairs|parameters-visual-start|geometry-bridges|expert-eye)\.html)?$/.test(u.pathname) ||
      /^\/likbez\/(?:index\.html|oge\.html|rentgen-scheta\.html)?$/.test(u.pathname) ||
      /^\/trainers\/oge-1-5-trainers\/(?:practice-1-5-[a-z0-9-]+|percent-table-trainer)\.html$/.test(u.pathname) ||
      /^\/exam-lab\/(?:first-move|profile1[347]|methods\/(?:parameters|sign-changes|remainders|profile-diagnosis))\.html$/.test(u.pathname) ||
      /^\/trainers\/(?:delenie-ugolkom|umnozhenie-stolbikom|obyknovennye-drobi|otricatelnye-chisla|tablica-umnozheniya)-trainer\.html$/.test(u.pathname) ||
      checks.includes(u.pathname)
    );
  }

  function adapt(a) {
    const raw = a.getAttribute('href');
    if (!raw || raw[0] === '#') {
      a.removeAttribute('data-class-out');
      return;
    }
    let u;
    try { u = new URL(a.href); } catch { return; }
    const plots = '/trainers/oge-1-5-trainers/';
    if (u.pathname === plots || u.pathname === plots + 'index.html') u.pathname = plots + 'practice-1-5-map.html';
    const allowed = lesson(u);
    a.toggleAttribute('data-class-out', !allowed);
    if (!allowed || file) return;
    u.searchParams.delete('c');
    u.searchParams.set('wl','1');
    if (noHints) u.searchParams.set('hints','0');
    if (projector) u.searchParams.set('projector','1');
    if (u.href !== a.href) a.href = u.href;
  }
  function mount() {
    if (!active) {
      for (const button of document.querySelectorAll('[data-class-share]')) {
        button.hidden = false;
        button.setAttribute('aria-haspopup','dialog');
      }
      document.addEventListener('click', event => {
        const button = event.target.closest('button[data-class-share]');
        if (button) show(button);
      });
      return;
    }
    // Use the original five-question check and its answer evaluator.
    if (noHints && path === checks[0]) {
      // The standalone enhancement can auto-start practice after this link
      // has opened the check. Keep that action from replacing a pupil's work.
      document.addEventListener('click', event => {
        if (event.target.closest?.('[data-route]:not([data-route="check"])')) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
      document.querySelector('#view-home [data-route="check"]')?.click();
    }
    const strip = document.createElement('div');
    strip.className = 'mx-classbar';
    strip.setAttribute('data-nosnippet','');
    const title = document.createElement('span');
    title.textContent = document.title.split(/ [|·—] /)[0];
    strip.append(title);
    document.body.prepend(strip);
    if (projector) {
      const code = document.createElement('details');
      code.className = 'mx-projection';
      code.setAttribute('data-nosnippet','');
      code.innerHTML = '<summary>QR для класса</summary><div></div>';
      document.body.append(code);
      const refresh = () => {
        const url = shareUrl();
        if (noHints) url.searchParams.set('hints','0');
        draw(code.lastChild, url.href);
      };
      refresh();
      window.addEventListener('hashchange', refresh);
      code.ontoggle = refresh;
    }
    document.querySelectorAll('a[href]').forEach(adapt);
    if (document.querySelector('link[href*="/classroom.css"]')?.sheet) {
      document.getElementById('mx-class-pending')?.remove();
    }
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.target.matches('a')) adapt(record.target);
          continue;
        }
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches('a[href]')) adapt(node);
          node.querySelectorAll('a[href]').forEach(adapt);
        }
      }
    }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
