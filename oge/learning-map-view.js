(function () {
  'use strict';
  var model = window.OgeLearningMap;
  var root = document.getElementById('learning-map');
  if (!model || !root) return;
  var CURSOR_KEY = 'mathexam.oge.course-navigation.v1';
  var stepsByPath = new Map();
  model.tracks.forEach(function (track) {
    track.steps.forEach(function (step) { stepsByPath.set(step.href, step.id); });
  });
  var storage;
  try { storage = window.localStorage; } catch (_) { storage = null; }
  var memoryCursor = null;
  function readCursor() {
    if (memoryCursor) return memoryCursor;
    try {
      var value = JSON.parse(storage.getItem(CURSOR_KEY));
      return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
    } catch (_) { return null; }
  }
  function node(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  // Optional introduction. The numbered course steps retain their own cursor.
  var percentCard = document.querySelector && document.querySelector('[data-oge-foundation="percent"]');
  if (percentCard && window.self === window.top && /^https?:$/.test(location.protocol) &&
      /^\/trainers\/oge-course\/(?:index\.html)?$/.test(location.pathname)) {
    var entryParams = new URLSearchParams(location.search);
    if (!['board','learning','embed','embedded','groupLesson','room','exam','teacher'].some(function(k) {
      return entryParams.has(k);
    }) && !entryParams.getAll('mode').includes('exam')) {
      var primer = node('a','oge-entry-go','Просто проценты с нуля');
      primer.href='/trainers/prosto-procenty-6.html?from=oge-course';
      percentCard.id='oge-course-percent';
      percentCard.insertBefore(primer,percentCard.querySelector('a.oge-entry-go'));
      primer.after(' ');
    }
  }
  // A voluntary follow-up in the public skill lessons never changes a trainer
  // score or the last normal course step. The destination checks the answers.
  function pendingPractice() {
    if (!storage || window.top !== window.self ||
        !/^\/trainers\/oge-course\/(?:index\.html)?$/.test(location.pathname)) return null;
    var params = new URLSearchParams(location.search);
    if (['board','learning','embed','embedded','groupLesson','exam','room','teacher'].some(function (k) {
      return params.has(k);
    }) || params.getAll('mode').indexOf('exam') >= 0) return null;
    var due = null, now = Date.now();
    [6,7,8,9,10,11,12,13,14,19].forEach(function (n) {
      try {
        var raw = storage.getItem('mathexam.skillLab.transfer.v1.n' + n);
        if (!raw || raw.length > 4096) return;
        var r = JSON.parse(raw);
        var row = function (a) {
          return Array.isArray(a) && a.length && a.length <= 4 &&
            a.every(function (v) { return typeof v === 'string' && v.length <= 24; });
        };
        if (!r || typeof r.owner !== 'string' || !r.owner || r.owner.length > 512 ||
            !Number.isInteger(r.seed) || r.seed < 0 || r.seed > 5 || !Array.isArray(r.answers) ||
            r.answers.length !== (n === 8 || n === 19 ? 2 : 3) || !r.answers.every(row) ||
            !Array.isArray(r.draft) || r.draft.length || r.passed !== false || r.checked !== false ||
            r.tip !== false || r.corrected !== false || r.began !== 0 || !Number.isSafeInteger(r.due) ||
            r.due <= 0 || r.due > now || (due && due.time <= r.due)) return;
        due = {number:n, time:r.due};
      } catch (_) { /* Other course links remain available. */ }
    });
    return due;
  }
  function render() {
    var data = model.snapshot(storage);
    var next = model.recommend(data, readCursor());
    var list = document.getElementById('course-track-list');
    var open = Array.from(list.querySelectorAll('details[open]')).map(function (el) { return el.dataset.trackId; });
    var focus = document.activeElement;
    var focusContinue = focus && focus.id === 'course-continue';
    var focusStep = !focusContinue && focus && focus.getAttribute('data-course-step');
    var focusTrack = focus && focus.tagName === 'SUMMARY' && focus.parentElement.dataset.trackId;
    var fragment = document.createDocumentFragment();
    data.tracks.forEach(function (track) {
      var card = node('details', 'course-track');
      card.dataset.trackId = track.id;
      card.open = open.indexOf(track.id) !== -1;
      var summary = node('summary');
      summary.appendChild(node('strong', 'course-track-title', track.title));
      summary.appendChild(node('span', 'course-track-description', track.summary));
      var started = track.steps.filter(function (step) { return step.started; }).length;
      var meter = node('span', 'course-track-meter');
      meter.setAttribute('aria-hidden', 'true');
      var fill = node('span');
      fill.style.width = (data.storageAvailable ? 100 * started / track.steps.length : 0) + '%';
      meter.appendChild(fill);
      summary.appendChild(meter);
      summary.appendChild(node('span', 'course-track-count', data.storageAvailable ? 'Начато тем: ' + started + ' из ' + track.steps.length : 'Результаты сейчас недоступны'));
      card.appendChild(summary);
      var steps = node('ol', 'course-steps');
      track.steps.forEach(function (step) {
        var li = node('li');
        var a = node('a', 'course-step');
        a.href = step.href;
        a.dataset.courseStep = step.id;
        a.dataset.started = String(step.started);
        if (next && next.step.id === step.id) a.dataset.current = 'true';
        var text = node('span');
        text.appendChild(node('span', 'course-step-title', step.title));
        text.appendChild(node('span', 'course-step-status', data.storageAvailable ? step.label : 'Открыть тему'));
        a.appendChild(text);
        li.appendChild(a);
        steps.appendChild(li);
      });
      card.appendChild(steps);
      fragment.appendChild(card);
    });
    list.replaceChildren(fragment);
    document.getElementById('course-progress-summary').textContent = data.storageAvailable ? 'Начато ' + data.totals.started + ' из ' + data.totals.total + ' тем' : 'Все темы доступны';
    document.getElementById('course-storage-note').textContent = data.storageAvailable && data.invalidData ? 'Часть сохранённых результатов не удалось прочитать. Здесь показаны доступные данные; прежние записи не изменены. Полоски показывают начатые темы, а не самостоятельное освоение.' : data.storageAvailable ? 'Здесь — практика в этом браузере. Полоски показывают начатые темы; результаты с подсказкой не подтверждают самостоятельное освоение.' : 'Не удалось прочитать результаты в этом браузере. Можно открыть любую тему; сохранённые данные не изменены.';
    if (next) {
      var link = document.getElementById('course-continue');
      link.href = next.step.href;
      link.dataset.courseStep = next.step.id;
      link.textContent = next.reason === 'start' ? 'Начать обучение →' : 'Продолжить →';
      document.getElementById('course-next-title').textContent = next.step.title;
      document.getElementById('course-next-note').textContent = next.reason === 'start' ? 'Начни с короткой практики. Если тема знакома, выбери другую линию ниже.' : 'Вернись к этой теме. После разбора попробуй новый пример без подсказки.';
    }
    var pending = pendingPractice();
    if (pending && next) {
      var action = document.getElementById('course-continue');
      action.href = '/oge/skills/?topic=n' + pending.number + '&repeat=1';
      action.removeAttribute('data-course-step');
      action.textContent = 'Проверить себя →';
      document.getElementById('course-next-title').textContent = 'Сегодня · задание №' + pending.number;
      document.getElementById('course-next-note').textContent = 'Пора вернуться к отложенной проверке. Реши новую задачу без подсказок.';
      list.querySelectorAll('[data-current]').forEach(function (el) { el.removeAttribute('data-current'); });
    }
    if (focusContinue) {
      document.getElementById('course-continue').focus({preventScroll:true});
    } else if (focusStep) {
      var replacement = Array.from(list.querySelectorAll('[data-course-step]')).find(function (el) { return el.dataset.courseStep === focusStep; });
      if (replacement) replacement.focus({preventScroll:true});
    } else if (focusTrack) {
      var parent = Array.from(list.querySelectorAll('[data-track-id]')).find(function (el) { return el.dataset.trackId === focusTrack; });
      if (parent) parent.querySelector('summary').focus({preventScroll:true});
    }
  }
  // Save only a validated navigation choice. Never write trainer results.
  document.addEventListener('click', function (event) {
    var target = event.target.closest && event.target.closest('a[href]');
    if (!target || event.defaultPrevented || (event.button !== undefined && event.button !== 0)) return;
    if (target.origin !== window.location.origin || target.search || target.hash || target.hasAttribute('download')) return;
    var id = stepsByPath.get(target.pathname);
    if (!id) return;
    memoryCursor = {stepId:id, at:Date.now()};
    try { storage.setItem(CURSOR_KEY, JSON.stringify(memoryCursor)); } catch (_) {}
  });
  window.addEventListener('pageshow', render);
  window.addEventListener('storage', function () { memoryCursor = null; render(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
  render();
})();
