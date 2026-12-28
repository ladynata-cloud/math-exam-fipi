(function (window, document) {
  'use strict';
  const host = document.getElementById('lcm-jumps');
  if (!host || window.top !== window) return;

  const buttons = Array.from(host.querySelectorAll('[data-jump]'));
  const feedback = host.querySelector('[role="status"]');
  const goBack = host.querySelector('[data-back]');
  let example, steps, positions, history, first;
  const title = document.getElementById('jump-heading');
  const lesson = window.NumberTheoryJumpLesson;
  const rails = host.querySelector('[data-rails]');
  const form = host.querySelector('[data-transfer-form]');
  const field = form.elements.answer;
  const remark = host.querySelector('[data-transfer-feedback]');
  const transferStart = host.querySelector('[data-transfer-start]');
  const tally = host.querySelector('[data-tally]');
  const key = 'mathexam.grade6-nok.j3.v1';
  function read() {
    let raw;
    try { raw = JSON.parse(window.localStorage.getItem(key)) || {}; } catch { raw = {}; }
    const draft = typeof raw.draft === 'string' ? raw.draft.slice(0,50) : '';
    const studyDone = raw.studyDone === true;
    return {
      studyDone, transfer: studyDone && raw.transfer === true, assisted: raw.assisted === true,
      done: studyDone && raw.done === true && lesson.validate(lesson.transfer.a,lesson.transfer.b,draft) === 'correct',
      opened: raw.opened === true, draft,
      response: typeof raw.response === 'string' && (Object.hasOwn(lesson.feedback,raw.response) || raw.response === 'hint') ? raw.response : '',
      trail: Array.isArray(raw.trail) ? raw.trail.filter(i => i === 0 || i === 1).slice(0,10) : []
    };
  }
  let progress = read();
  const canonical = () => steps && steps[0] === lesson.study.a && steps[1] === lesson.study.b;
  function save() {
    if (!canonical()) return;
    const old = read();
    if (old.done) {
      progress.done = true; progress.draft = old.draft; progress.assisted = old.assisted; progress.response = 'correct';
    } else progress.assisted ||= old.assisted;
    progress.studyDone ||= old.studyDone;
    progress.transfer ||= old.transfer;
    progress.trail = history.slice();
    try { window.localStorage.setItem(key,JSON.stringify(progress)); } catch {}
  }
  function view() {
    const active = canonical();
    const testing = active && progress.transfer;
    rails.hidden = testing; form.hidden = !testing;
    title.textContent = testing ? 'Общий знаменатель без линеек' : 'Где впервые встретятся прыжки?';
    transferStart.hidden = !active || !progress.studyDone;
    host.querySelector('[data-authored-case]').hidden = active;
    const equivalence = host.querySelector('[data-model-equivalence]');
    equivalence.hidden = transferStart.hidden;
    equivalence.textContent = equivalence.hidden ? '' : 'В целом 36 равных долей. 1/12 = 3/36, а 1/18 = 2/36.';
    const answerEquivalence = form.querySelector('[data-transfer-equivalence]');
    answerEquivalence.hidden = !testing || !progress.done;
    answerEquivalence.textContent = answerEquivalence.hidden ? '' : 'Теперь 1/5 = 8/40, а 1/8 = 5/40. Разбиение на одинаковые доли сохранило обе величины.';
    field.value = progress.draft;
    field.readOnly = progress.done;
    form.querySelector('[type="submit"]').disabled = progress.done;
    form.querySelector('[data-transfer-hint]').hidden = progress.done;
    remark.textContent = !testing ? '' : progress.response === 'hint'
      ? 'Выпиши несколько кратных одного знаменателя. Для каждого проверь деление на другой; двигайся по возрастанию.'
      : lesson.feedback[progress.response] || '';
    tally.hidden = !active || !progress.studyDone;
    if (!tally.hidden) {
      const independent = Number(progress.done && !progress.assisted);
      const supported = Number(progress.studyDone) + Number(progress.done && progress.assisted);
      tally.textContent = 'Самостоятельно: ' + independent + '. С помощью: ' + supported + '.';
    }
  }
  transferStart.addEventListener('click', () => {
    if (!canonical() || !progress.studyDone) return;
    progress.transfer = true; save(); view(); field.focus();
  });
  field.addEventListener('input', () => {
    if (!progress.done) { progress.draft = field.value; progress.response = ''; remark.textContent = ''; save(); }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!canonical() || !progress.transfer || progress.done) return;
    progress.draft = field.value;
    progress.response = lesson.validate(lesson.transfer.a,lesson.transfer.b,field.value);
    if (progress.response === 'correct') progress.done = true;
    else if (progress.response !== 'emptyInput') progress.assisted = true;
    save(); view();
    if (progress.done) { remark.tabIndex = -1; remark.focus(); } else field.focus();
  });
  form.querySelector('[data-transfer-hint]').addEventListener('click', () => {
    if (!canonical() || !progress.transfer || progress.done) return;
    progress.assisted = true; progress.response = 'hint'; save(); view(); field.focus();
  });
  const svgNS = 'http://www.w3.org/2000/svg';
  function svgNode(name, attrs, label) {
    const node = document.createElementNS(svgNS, name);
    for (const [attr, value] of Object.entries(attrs)) node.setAttribute(attr, value);
    if (label !== undefined) node.textContent = label;
    return node;
  }

  function redraw() {
    const span = 3 * Math.max(...steps);
    const unit = 10 ** Math.floor(Math.log10(span));
    let limit = [1, 2, 4, 8, 10].find(n => n * unit >= span) * unit;
    limit = Math.ceil(limit / 4) * 4;
    while (limit < Math.max(...positions)) limit *= 2;
    const x = n => 16 + n / limit * 408;
    buttons.forEach((button, lane) => {
      const step = steps[lane], position = positions[lane];
      const name = lane ? 'Нижняя' : 'Верхняя';
      button.setAttribute('aria-label', name + ' линейка. Сейчас ' + position + '. Прыгнуть на ' + step);
      button.querySelector('span').textContent = name + ' · +' + step;
      button.querySelector('output').textContent = position;
      const svg = button.querySelector('svg');
      const body = document.createDocumentFragment();
      body.append(svgNode('line', {x1: 16, x2: 424, y1: 38, y2: 38, class: 'jl-axis'}));
      for (let i = 0; i <= 4; i++) {
        const value = i * limit / 4, px = x(value);
        body.append(svgNode('line', {x1:px, x2:px,y1:36,y2:43,class:'jl-axis'}), svgNode('text',{x:px,y:61,'text-anchor':'middle'},String(value)));
      }
      for (let n = step; n <= position; n += step) {
        const start = x(n - step), end = x(n);
        body.append(svgNode('path', {d:'M '+start+' 38 Q '+((start+end)/2)+' 3 '+end+' 38',class:'jl-arc'}));
        body.append(svgNode('circle',{cx:end,cy:38,r:2.4,class:'jl-landing'}));
      }
      body.append(svgNode(lane ? 'rect' : 'circle',lane
        ? {x:x(position)-4.5,y:33.5,width:9,height:9,class:'jl-current'}
        : {cx:x(position),cy:38,r:5,class:'jl-current'}));
      svg.replaceChildren(body);
    });
    goBack.disabled = !history.length;
  }

  function move(lane) {
    if (positions[lane] >= 2 * first) {
      feedback.textContent = 'На этой линейке уже достаточно отметок. Можно прыгать по второй или вернуться на один шаг.';
      return;
    }
    positions[lane] += steps[lane];
    history.push(lane);
    save(); redraw();
    feedback.textContent = 'Верхняя точка на ' + positions[0] + ', нижняя на ' + positions[1] + '.';
  }
  buttons.forEach((button,i) => button.addEventListener('click', () => move(i)));
  goBack.addEventListener('click', () => {
    if (!history.length) return;
    const lane = history.pop();
    positions[lane] -= steps[lane];
    save(); redraw();
    feedback.textContent = 'Один прыжок назад. Верхняя точка на ' + positions[0] + ', нижняя на ' + positions[1] + '.';
  });
  host.querySelector('[data-meet]').addEventListener('click', () => {
    const [a,b] = positions;
    if (a !== b) feedback.textContent = 'Точки стоят на разных числах. Передвинь одну из них и сравни положения.';
    else if (a === 0) feedback.textContent = 'Ноль — место старта. Ищи первую общую остановку после нуля.';
    else if (a !== first) feedback.textContent = 'Обе точки на одном числе, но есть общая отметка ближе к нулю. Проследи предыдущие прыжки.';
    else {
      if (canonical()) { progress.studyDone = true; save(); view(); }
      feedback.textContent = 'Первая общая остановка — ' + first + '. Верхней точке понадобилось ' + (a / steps[0]) + ' прыжков, нижней — ' + (b / steps[1]) + '.';
    }
  });
  host.querySelector('[data-return]').addEventListener('click', () => {
    host.hidden = true;
    if (canonical()) { progress.opened = false; save(); }
    // The fragment opens the model on entry. Once back in the exercise,
    // reloading must resume this history entry's work instead of reopening it.
    if (canonical() && window.location.hash === '#lcm-jumps') {
      try {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      } catch { /* Closing the model still works when browser history is unavailable. */ }
    }
    document.getElementById('jump-launch')?.focus();
  });
  window.NumberTheoryJumpLines = Object.freeze({
    launcher(item, mode) {
      if (mode !== 'guided') { host.hidden = true; return null; }
      if (example !== item.id) {
        example = item.id;
        steps = [item.a, item.b]; positions = [0, 0]; history = [];
        first = window.NumberTheoryMath.lcm(...steps);
        if (canonical()) {
          progress = read();
          for (const lane of progress.trail) {
            if (positions[lane] + steps[lane] > first * 2) continue;
            positions[lane] += steps[lane]; history.push(lane);
          }
        }
        const direct = canonical() && window.location.hash === '#lcm-jumps';
        if (direct) { progress.opened = true; save(); }
        feedback.textContent = ''; host.hidden = !canonical() || !progress.opened; redraw(); view();
        if (direct) window.requestAnimationFrame(() => title.focus());
      }
      const link = document.createElement('button');
      link.type = 'button'; link.id = 'jump-launch'; link.className = 'quiet';
      link.setAttribute('aria-controls', host.id);
      link.textContent = 'Попрыгать по двум линейкам';
      link.addEventListener('click', () => {
        host.hidden = false;
        if (canonical()) { progress.opened = true; save(); view(); }
        title.focus();
      });
      return link;
    }
  });
})(window, document);
