// A short arithmetic session has its own browser-local record. It never marks a course complete.
(() => {
  'use strict';
  const key = 'mathexam_likbez_v1';
  const args = new URLSearchParams(location.search);
  const labels = {
    mult_table: 'Таблица умножения и деления', neg_shift: 'Сложение и вычитание со знаком',
    neg_brackets: 'Минус перед скобками', col_mult: 'Умножение столбиком',
    long_div_zero: 'Ноль в частном', div_dec_tail: 'Деление до десятичной дроби',
    dec_shift: 'Перенос запятой', frac_lcm: 'Общий знаменатель',
    neg_powers: 'Знак степени', long_div_trial: 'Подбор цифры частного', frac_cancel: 'Сокращение дробей'
  };
  const statuses = {gap:'Повторить', practicing:'В работе', checked:'Верно в проверке', mastered:'Серия пройдена'};
  const sources = {
    'oge-6': '/trainers/oge-task6-fractions.html', 'oge-8': '/trainers/oge-task8-powers-roots.html',
    'oge-9': '/trainers/oge-task9-equations.html', 'ege-baza': '/ege-baza/', 'ege-base': '/ege-baza/',
    'ege-profil': '/ege-profil/', 'ege-profile': '/ege-profil/'
  };
  const from = args.get('from') || '';
  function sourcePath() {
    if (Object.hasOwn(sources, from)) return sources[from];
    if (!/^\/(?!\/)/.test(from) || /[\\\x00-\x1f]/.test(from) || from.length > 2048) return '';
    const url = new URL(from, location.origin);
    const allowed = /^\/(?:$|(?:courses|school|foundations|oge|ege-baza|ege-profil|trainers|topics|route|vpr|school-discovery)\/)/;
    return url.origin === location.origin && allowed.test(url.pathname) ? url.pathname + url.search + url.hash : '';
  }
  const source = sourcePath();
  const lesson = window.parent !== window && window.name === 'likbez-lesson';
  const oge = args.get('context') === 'oge' || /^\/(?:oge\/|trainers\/oge-)/.test(source);
  const hub = () => {
    const url = new URL('/likbez/', location.origin);
    if (source) url.searchParams.set('from',source);
    if (oge) url.searchParams.set('context','oge');
    return url.pathname + url.search;
  };
  function back() {
    if (source) return {url: source, label: source.startsWith('/#') ? 'К выбору темы' : 'Вернуться к заданию'};
    if (from === 'rentgen') return {url:'/likbez/rentgen-scheta.html?results=1', label:'К результатам проверки'};
    return {url: '/likbez/', label: 'К базе счёта'};
  }
  function link(path, fallback = 'likbez') {
    const url = new URL(path, location.origin);
    url.searchParams.set('from', source || fallback);
    if (oge) url.searchParams.set('context','oge');
    if (lesson) url.searchParams.set('embed', '1');
    return url.pathname + url.search + url.hash;
  }
  if (lesson && source) {
    document.addEventListener('click', event => {
      const anchor = event.target.closest('a[href]');
      if (anchor && anchor.href === new URL(source, location.origin).href) {
        event.preventDefault();
        window.parent.postMessage({type:'mathexam-likbez-return'}, location.origin);
      }
    }, true);
  }
  function read() {
    const data = {version:1, schemaVersion:1, skills:{}, traps:{}, diagnosticCompleted:false};
    try {
      const prev = JSON.parse(localStorage.getItem(key));
      if (prev?.traps && typeof prev.traps === 'object' && !Array.isArray(prev.traps)) data.traps = prev.traps;
      // A practice session may follow an EGE diagnostic. Retain its return records.
      if (prev?.incomingBridges && typeof prev.incomingBridges === 'object') data.incomingBridges = prev.incomingBridges;
      data.diagnosticCompleted = !!prev?.diagnosticCompleted;
      if (prev?.lastRentgen?.total === 8 && Number.isInteger(prev.lastRentgen.score)) data.lastRentgen = prev.lastRentgen;
      for (const name of Object.keys(labels)) {
        const entry = prev?.skills?.[name];
        if (entry && Object.hasOwn(statuses, entry.status)) data.skills[name] = entry;
      }
    } catch { /* Storage may be disabled or contain a damaged record. */ }
    return data;
  }
  function store(data) {
    try {
      data.updatedAt = new Date().toISOString();
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch { return false; }
  }
  const aliases = {
    'lcm-denom':'frac-common-den', cancel:'frac-cancel-mul', 'minus-minus':'neg-add-sub',
    'same-sign':'neg-add-sub', powers:'sign-even-pow', 'powers-even':'sign-even-pow'
  };
  function noteTrap(data,trap,success,source) {
    const id = aliases[trap] || trap;
    if (!['decimal-shift','zero-mid','decimal-tail','frac-common-den','frac-cancel-mul',
        'neg-add-sub','sign-even-pow'].includes(id)) return;
    const prev = data.traps[id];
    // An ordinary short check never clears an outstanding OGE practice recommendation.
    if (prev?.status === 'repaired') return;
    if (prev?.status === 'needs_work' &&
        !(source === 'practice' && success && ['rentgen','practice'].includes(prev.source))) return;
    data.traps[id] = {...prev, status:success?'verified':'needs_work', source, lastTestedAt:new Date().toISOString()};
  }
  function save(skill, trap, correct, total, errors = []) {
    if (!Object.hasOwn(labels, skill) || !Number.isInteger(correct) || !Number.isInteger(total) ||
        total < 1 || correct < 0 || correct > total) return false;
    const data = read();
    data.skills[skill] = {
      status: total >= 3 && correct / total >= .8 ? 'mastered' : 'practicing',
      trap, correct, total, errors:errors.slice(-2), updatedAt:new Date().toISOString()
    };
    if (total >= 3) noteTrap(data,trap,correct === total,'practice');
    return store(data);
  }
  function reset() {
    const data = read();
    const keep = Object.entries(data.traps).filter(([,entry]) => !['practice','rentgen'].includes(entry?.source));
    if (keep.length) return store({version:1, schemaVersion:1, skills:{}, traps:Object.fromEntries(keep), diagnosticCompleted:false});
    try { localStorage.removeItem(key); return true; } catch { return false; }
  }

  // Share only the exercise settings. Course URLs, pupil answers and class credentials stay local.
  function share(seed) {
    const args = new URLSearchParams(location.search);
    const url = new URL(location.pathname, location.origin);
    for (const name of ['trap','count','mode','scaffold','timer','autostart']) {
      if (args.has(name)) url.searchParams.set(name, args.get(name).slice(0,40));
    }
    if (location.pathname.endsWith('/rentgen-scheta.html')) url.searchParams.set('wl','1');
    url.searchParams.set('seed', seed);
    const qr = window.QR?.encode(url.href);
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'width:min(340px,90vw);padding:20px;box-sizing:border-box;color:#173449;background:white;border:1px solid #b6cfcf;border-radius:18px;text-align:center;margin:auto;box-shadow:0 20px 80px #15324b55';
    dialog.setAttribute('aria-label', 'Вариант для класса');
    dialog.setAttribute('data-nosnippet','');
    dialog.innerHTML = '<strong>Один вариант для всего класса</strong><div></div><input readonly aria-label="Ссылка на вариант" style="box-sizing:border-box;width:100%;font-size:16px;padding:7px"><form method="dialog" style="display:flex;justify-content:space-between;margin:12px 0 0;gap:8px"><button type="button">Копировать ссылку</button><button>Закрыть</button></form>';
    if (qr) dialog.querySelector('div').innerHTML = QR.svg(qr, {label:'QR-код для класса'});
    const field = dialog.querySelector('input');
    field.value = url.href;
    const copy = dialog.querySelector('button');
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(url.href); copy.textContent = 'Скопировано'; }
      catch { field.select(); copy.textContent = 'Скопируйте вручную'; }
    };
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    dialog.showModal();
  }
  async function copy(text, status) {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Скопировано. Теперь можно вставить текст в сообщение.';
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.value = text;
      field.rows = 6;
      field.style.width = '100%';
      field.setAttribute('aria-label', 'Текст сводки');
      status.replaceChildren('Выделенный текст можно скопировать вручную.', field);
      field.select();
    }
  }
  window.Likbez = Object.freeze({labels, statuses, noteTrap, oge, copy, read, store, save, reset, share, back, link, hub, source, lesson});
})();
