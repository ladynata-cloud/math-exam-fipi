// One tab, one set of drafts. Never read or award exam points here.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (window.MATHEXAM_BRIDGE_OFF || self !== top ||
      /trainer-board/.test(location.pathname) || window.MathExamBookEdition ||
      ['board','teacher','exam','clean','room','c','embed','demo','print','learning','groupLesson','mode'].some(k => params.has(k))) return;
  const key = 'mathexam.return.v1';
  const read = k => {
    try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; }
  };
  const write = (k, v) => {
    try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
  };
  function remember(path, label) {
    const recent = read(key);
    const list = Array.isArray(recent) ? recent.filter(r => r?.path !== path) : [];
    return write(key, [{path, label}, ...list.slice(0, 11)]);
  }
  const scope = document.querySelector('[data-exam-start]')?.dataset.examStart;
  if (!scope) {
    // The drawing lesson owns its mathematical state and the full draft.
    if (location.pathname === '/ege-profil/angle-to-proof.html') {
      document.addEventListener('mx:angle', ({detail}) => {
        if (Number.isInteger(detail) && detail >= 1 && detail <= 4) {
          remember(location.pathname, '№ 1 → № 17 · рисунок '+detail+' из 4');
        }
      });
    }
    return;
  }
  if (scope === '/zadaniya/') {
    const heading = document.querySelector('.mx-start h1');
    function recentLink() {
      heading.nextElementSibling?.matches('.mx-recent') && heading.nextElementSibling.remove();
      const saved = read(key);
      if (!Array.isArray(saved)) return;
      const hit = saved.find(r => typeof r?.path === 'string' &&
        [...document.querySelectorAll('.mx-numbers a')].some(a => a.getAttribute('href') === r.path.split('#')[0]) &&
        /\/#mx-note-[123]$/.test(r.path));
      if (!hit) return;
      const link = document.createElement('a');
      link.className = 'mx-recent';
      link.href = hit.path;
      link.textContent = 'Продолжить запись · ' + hit.label;
      heading.after(link);
    }
    recentLink();
    addEventListener('pageshow', recentLink);
    return;
  }

  const pairs = [...document.querySelectorAll('.mx-pair, [data-profile-question]')];
  const title = document.querySelector('.mx-start h1').textContent.split('. ')[0];
  const ui = {
    ru: {
      parts: ['первая задача','самостоятельная задача','дополнительный вопрос'],
      prompt: 'Моя запись', help: ['Открыт первый шаг','Открыто решение'],
      empty: 'Запись останется в этой вкладке.', draft: 'Черновик сохранён в этой вкладке.',
      failed: 'Хранение недоступно. Скопируй запись перед выходом.',
      compare: 'Сверь свой ход с разбором. Текст не оценивается автоматически.'
    }
  }.ru;
  pairs.forEach((pair, i) => {
    const question = pair.querySelector(':scope > p');
    const hints = [...pair.querySelectorAll(':scope > details:not([data-profile-question])')];
    const id = 'mx-note-' + (i+1);
    const draftKey = 'mathexam.ledger.v1:' + scope + ':' + id;
    const previous = read(draftKey);
    // A draft never moves to a different question at the same URL.
    const prompt = question.textContent;
    const row = previous?.prompt === prompt && typeof previous.text === 'string'
      ? {prompt, text:previous.text.slice(0,3000), help:[1,2].includes(previous.help) ? previous.help : 0}
      : {prompt, text:'', help:0};
    const box = document.createElement('div');
    box.id = id;
    box.className = 'mx-draft';
    const action = document.createElement('button');
    const panel = document.createElement('div');
    panel.id = id+'-panel';
    panel.hidden = true;
    action.type = 'button';
    action.setAttribute('aria-controls', panel.id);
    action.setAttribute('aria-expanded', 'false');
    function expand(show) {
      panel.hidden = !show;
      action.setAttribute('aria-expanded', String(show));
    }
    action.onclick = () => expand(panel.hidden);
    const field = document.createElement('textarea');
    field.setAttribute('aria-label', ui.prompt+' · '+ui.parts[i]);
    field.rows = 3;
    field.maxLength = 3000;
    field.value = row.text;
    const status = document.createElement('div');
    status.setAttribute('role','status');
    const explain = document.createElement('small');
    explain.textContent = ui.compare;
    panel.append(field,status,explain);
    box.append(action,panel);
    question.after(box);
    function report(stored) {
      const badge = row.help ? ' · '+ui.help[row.help-1].toLowerCase() : '';
      action.textContent = (row.text ? 'Продолжить запись' : ui.prompt) + badge;
      const message = !stored ? ui.failed : row.text ? ui.draft : ui.empty;
      if (status.textContent !== message) status.textContent = message;
    }
    function persist() {
      const stored = write(draftKey, row);
      if (stored && row.text.trim()) remember(scope+'#'+id, title+' · '+ui.parts[i]);
      if (!row.text.trim()) {
        const list = read(key);
        if (Array.isArray(list)) write(key, list.filter(r => r?.path !== scope+'#'+id));
      }
      report(stored);
    }
    field.oninput = () => { row.text = field.value; persist(); };
    // Only disclosure of actual support counts. The next exercise has its own record.
    hints.forEach((hint, j) => hint.addEventListener('toggle', () => {
      if (!hint.open) return;
      row.help = Math.max(row.help, i === 0 && j === 0 ? 1 : 2);
      persist();
    }));
    report(true);
    function resume() {
      if (location.hash !== '#'+id) return;
      if (pair.tagName === 'DETAILS') pair.open = true;
      expand(true);
      field.focus({preventScroll:true});
      box.scrollIntoView({block:'center'});
    }
    addEventListener('hashchange', resume);
    resume();
  });
  const schools = document.getElementById('schools');
  if (schools && location.hash === '#schools') schools.open = true;
})();
