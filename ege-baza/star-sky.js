/* Star atlas for the existing EGE base course: no progress writes or remote dependencies. */
(function installStarSky(root) {
  'use strict';
  // Decorative navigation. Existing course stores are read by the caller only.
  const groups = [
    { name: 'Числа и расчёты', positions: [1, 2, 6, 14, 15], color: '#f5d79b' },
    { name: 'Данные и логика', positions: [3, 5, 7, 8], color: '#a9d8ef' },
    { name: 'Алгебра', positions: [4, 16, 17, 18], color: '#c4b5ed' },
    { name: 'Планиметрия', positions: [9, 10, 12], color: '#99dcc9' },
    { name: 'Стереометрия', positions: [11, 13], color: '#a7bff6' },
    { name: 'Рассуждения', positions: [19, 20, 21], color: '#f1bacb' }
  ];
  // Percent coordinates: desktop x/y, narrow screen x/y.
  const points = {
    1: [8, 18, 9, 13], 2: [19, 9, 29, 8], 6: [28, 24, 49, 16],
    14: [13, 39, 69, 10], 15: [30, 45, 89, 18],
    3: [44, 11, 14, 34], 5: [54, 28, 38, 29],
    7: [44, 49, 62, 36], 8: [62, 46, 86, 31],
    4: [71, 13, 10, 50], 16: [85, 10, 34, 55],
    17: [92, 31, 58, 49], 18: [78, 45, 84, 54],
    9: [9, 68, 9, 69], 10: [23, 83, 29, 75],
    12: [35, 68, 49, 68], 11: [49, 80, 69, 76],
    13: [61, 89, 89, 69], 19: [73, 70, 22, 91],
    20: [87, 65, 50, 89], 21: [90, 88, 78, 92]
  };
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const mounted = new WeakMap();
  let selectedPosition = 1;
  let motionChoice = null;
  function tasksOnly(tasks) {
    const seen = new Set();
    return (Array.isArray(tasks) ? tasks : []).filter(task => task &&
      Number.isInteger(task.pos) && points[task.pos] && !seen.has(task.pos) && seen.add(task.pos)
    ).slice().sort((a, b) => a.pos - b.pos);
  }
  function knownCount(value, total) {
    return Number.isSafeInteger(value) && value >= 0 && Number.isSafeInteger(total) && total >= value;
  }
  function status(task) {
    if (!knownCount(task.independent, task.total) || !knownCount(task.started, task.total)) return 'unknown';
    return task.independent > 0 ? 'independent' : task.started > 0 ? 'started' : 'unstarted';
  }
  function progressText(task) {
    return knownCount(task.independent, task.total)
      ? 'Тем с самостоятельным решением: ' + task.independent + ' из ' + task.total + '.'
      : 'Часть результатов сейчас недоступна.';
  }
  // Engraved symbols for the selected exam topic. The actual title, progress
  // and navigation remain ordinary text and links even when art is hidden.
  const emblems = {
    1: '<path d="M7 16 24 7 41 16 24 25Z" fill="#765730"/><path d="M7 16V33L24 42V25 M24 42 41 33V16"/><path stroke="#92f2ff" d="M15.5 11.5 32.5 20.5V28L36.5 26V18.5L19.5 9.5"/><path d="M12 29 18 32"/>',
    2: '<path fill="#6d5734" d="m5 32 27-27 11 11-27 27Z"/><path d="m10 27 6 6m-2-10 3 3m1-7 6 6m-2-10 3 3m1-7 6 6"/>',
    3: '<path d="M6 40H43M9 40V28H15V40M21 40V20H27V40M33 40V23H39V40"/><path d="m8 20 12-9 8 3L40 6" stroke="#97efff"/>',
    4: '<text x="24" y="30" font-size="18" text-anchor="middle" stroke="none" fill="currentColor" font-family="Georgia,serif" font-style="italic">f(x)</text><path d="M9 36H39" stroke="#92f2ff"/>',
    5: '<rect x="9" y="9" width="30" height="30" rx="7" fill="#304b74" transform="rotate(15 24 24)"/><path stroke-width="5" stroke="#fff7d9" d="M19 15h0m14 4h0m-9 5h0m-9 5h0m14 4h0"/>',
    6: '<rect x="6" y="10" width="36" height="28" rx="3"/><path d="M6 19H42M6 28H42M19 10V38"/><path stroke="#8effdd" d="m24 22 4 3 8-11" stroke-width="3"/>',
    7: '<path d="M4 42Q24-22 44 42"/><path d="M5 29.2 26 2.32" stroke="#92f2ff"/><circle cx="16" cy="15.12" r="3" stroke="none" fill="#ffebbc"/>',
    8: '<path stroke="#92f2ff" d="M24 15V23H12V32M24 23H36V32"/><path d="M17 6H31V15H17ZM6 32H18V41H6ZM30 32H42V41H30Z"/>',
    9: '<path stroke="#8bbfe6" opacity=".65" stroke-width="1" d="M8 8H40V40H8ZM8 16H40M8 24H40M8 32H40M16 8V40M24 8V40M32 8V40"/><path d="M8 32 24 8 40 16 32 40Z" fill="#ffda7f40"/>',
    10: '<path d="M5 23 24 6 43 23M10 19V40H38V19M21 40V27H29V40"/><path stroke="#92f2ff" d="M21 17H27V23H21Z"/>',
    11: '<path d="M10 13V35C10 44 38 44 38 35V13"/><path stroke="#92f2ff" fill="#45badb4a" d="M10 25C10 18 38 18 38 25V35C38 44 10 44 10 35ZM10 25C10 32 38 32 38 25"/><ellipse cx="24" cy="13" rx="14" ry="6"/>',
    12: '<circle cx="24" cy="24" r="18" stroke="#92f2ff"/><path d="M24 6 8.41 33H39.59Z" fill="#ffda7f27"/>',
    13: '<path stroke="#98eaf8" stroke-dasharray="2 3" d="M7 23 26 18 41 23M26 18 24 43M26 18 24 5"/><path d="M24 5 7 23 24 43 41 23ZM7 23 22 29 41 23M24 5 22 29 24 43" fill="#74cfff20"/>',
    14: '<path stroke="#92f2ff" d="M9 9H39V39H9Z"/><path d="M9 9H29V39H9Z" fill="#ffc56455"/><path d="M19 9V39"/>',
    15: '<path d="M11 38 37 10"/><g stroke="#92f2ff"><circle cx="14" cy="14" r="6"/><circle cx="34" cy="34" r="6"/></g>',
    16: '<path d="M5 24H11L17 37 24 11H43"/><text x="33" y="32" font-size="20" text-anchor="middle" stroke="none" fill="#a3f6ff" font-family="Georgia,serif" font-style="italic">x</text>',
    17: '<path d="M8 14H40M24 8V39M16 39H32"/><path stroke="#92f2ff" d="M12 14 5 27H19ZM36 14 29 27H43Z"/><path d="M5 27q7 13 14 0M29 27q7 13 14 0" fill="#997346"/>',
    18: '<path d="M4 30H44L39 26M44 30 39 34"/><path stroke="#92f2ff" d="M12 30V17H34V30"/><circle cx="12" cy="30" r="3" fill="#142343"/><circle cx="34" cy="30" r="3" fill="#ffdf88"/>',
    19: '<rect x="5" y="12" width="17" height="24" rx="4"/><rect x="26" y="12" width="17" height="24" rx="4" stroke="#92f2ff"/><path d="M10 28Q10 24 15 22C19 19 14 15 10 19M10 28H17"/><path stroke="#92f2ff" d="M36 18 31 25H39M37 21V29"/>',
    20: '<path d="M9 32V12Q9 7 15 7H33Q39 7 39 12V32H9ZM15 32 8 41M33 32 40 41M12 37H36"/><path stroke="#92f2ff" d="M14 12H34V21H14Z"/><path stroke-width="4" d="M16 26h0M32 26h0"/>',
    21: '<path stroke="#92f2ff" d="M8 16 24 7 40 16V33L24 41 8 33Z"/><g fill="#e5a347"><circle cx="8" cy="16" r="3"/><circle cx="24" cy="7" r="3"/><circle cx="40" cy="16" r="3"/><circle cx="40" cy="33" r="3"/><circle cx="24" cy="41" r="3"/><circle cx="8" cy="33" r="3"/></g>'
  };
  const constellation = pos => groups.find(group => group.positions.includes(pos));

  function emblem(pos, catalog = false) {
    if (!Object.hasOwn(emblems, pos)) return '';
    return `<svg class="${catalog ? 'exam-topic-emblem' : 'sky-emblem'}" aria-hidden="true" focusable="false" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${emblems[pos]}</svg>`;
  }

  function detail(task) {
    if (!task) return '';
    const count = Number.isSafeInteger(task.total) && task.total >= 0 ? task.total : null;
    return `<div class="sky-detail-head">
        ${emblem(task.pos)}
        <div><p class="sky-detail-number">Задание №${task.pos}</p><p class="sky-detail-family">${constellation(task.pos).name}</p></div>
      </div>
      <h3>${escape(task.title)}</h3>
      <p class="sky-detail-description">${escape(task.description)}</p>
      ${count === null ? '' : `<p class="sky-detail-count">Тренажёров: <strong>${count}</strong></p>`}
      <p class="sky-detail-progress">${escape(progressText(task))}</p>
      <div class="sky-detail-actions">
        <a class="sky-action" data-sky-open href="#task?pos=${task.pos}">Открыть темы <svg width="15" height="15" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><path d="M2 8H14M8 2L14 8 8 14"/></svg></a>
        <a class="sky-action sky-action-secondary" data-sky-skills href="#task?pos=${task.pos}&amp;skills=1">Карта навыков</a>
      </div>`;
  }
  function lines(narrow, available, active) {
    const offset = narrow ? 2 : 0;
    return `<svg class="sky-lines ${narrow ? 'sky-lines-narrow' : 'sky-lines-wide'}" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      ${groups.map((group, index) => {
        const sequence = group.positions.filter(pos => available.has(pos));
        if (sequence.length < 2) return '';
        const coords = sequence.map(pos => points[pos][offset] * 10 + ',' + points[pos][offset + 1] * 10).join(' ');
        return `<g data-sky-line="${index}" data-lit="${sequence.includes(active)}" stroke="${group.color}">
          <polyline class="sky-line-shadow" points="${coords}" vector-effect="non-scaling-stroke"/>
          <polyline class="sky-line" points="${coords}" vector-effect="non-scaling-stroke"/>
        </g>`;
      }).join('')}
    </svg>`;
  }
  function markup(rawTasks) {
    const tasks = tasksOnly(rawTasks);
    if (!tasks.length) return '';
    const selection = tasks.find(task => task.pos === selectedPosition) || tasks[0];
    const available = new Set(tasks.map(task => task.pos));
    const total = tasks.reduce((sum, task) => sum + (Number.isSafeInteger(task.total) ? task.total : 0), 0);
    return `<section class="star-sky" aria-labelledby="sky-title" data-motion="paused" data-sky-paused="false">
      <div class="sky-header">
        <p class="sky-eyebrow">От первых шагов к экзамену</p>
        <h2 id="sky-title">Звёздная карта курса</h2>
        <p class="sky-intro">Выбери номер задания — откроются его темы и навыки.</p>
        <button class="sky-pause" type="button" data-sky-pause aria-pressed="false" aria-label="Остановить движение метеоритов и кометы">Пауза</button>
      </div>
      <div class="sky-layout">
        <div class="sky-chart" role="group" aria-label="Звёзды — номера заданий базового ЕГЭ">
          <svg class="sky-dial" viewBox="0 0 1000 562" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" focusable="false">
            <g transform="translate(500 321) rotate(-12)">
              <circle r="229"/><circle r="224"/>
              <circle r="220" pathLength="360" stroke-width="5" stroke-dasharray=".3 2.7"/>
              <circle r="218" pathLength="360" stroke-width="10" stroke-dasharray=".4 14.6"/>
              <circle r="165"/><circle r="110"/><circle r="55"/>
              <path d="M-600 0H600M0-600V600M-520-300L520 300M520-300L-520 300M-300-520L300 520M300-520L-300 520"/>
            </g>
          </svg>
          <canvas class="sky-canvas" aria-hidden="true"></canvas>
          ${lines(false, available, selection.pos)}${lines(true, available, selection.pos)}
          ${tasks.map(task => {
            const p = points[task.pos], state = status(task), current = task.pos === selection.pos;
            return `<button class="sky-point sky-point-${state}" type="button" data-star-position="${task.pos}" aria-pressed="${current}" aria-controls="sky-detail" aria-label="Задание №${task.pos}: ${escape(task.title)}. ${escape(progressText(task))}" style="--star-x:${p[0]}%;--star-y:${p[1]}%;--star-mobile-x:${p[2]}%;--star-mobile-y:${p[3]}%">
              <span class="sky-point-number">${task.pos}</span>
              ${state === 'unstarted' ? '' : `<span class="sky-point-evidence" aria-hidden="true">${state === 'independent' ? '✓' : state === 'unknown' ? '?' : ''}</span>`}
            </button>`;
          }).join('')}
        </div>
        <div id="sky-detail" class="sky-detail" data-sky-detail aria-live="polite" aria-atomic="true">${detail(selection)}</div>
      </div>
      <div class="sky-footer">
        <div class="sky-legend" aria-label="Отметки результатов"><span><i class="sky-key sky-key-unstarted" aria-hidden="true"></i>Ещё не начато</span><span><i class="sky-key sky-key-started" aria-hidden="true"></i>Есть работа</span><span><i class="sky-key sky-key-independent" aria-hidden="true"></i>Есть самостоятельное решение</span></div>
        <p class="sky-caption">Заданий: ${tasks.length} · тренажёров: ${total}. Отметки относятся к отдельным темам, а не к готовности ко всему номеру.</p>
      </div>
    </section>`;
  }
  function mount(host, rawTasks) {
    const sky = host && (host.matches && host.matches('.star-sky') ? host : host.querySelector && host.querySelector('.star-sky'));
    if (!sky) return () => {};
    const previous = mounted.get(sky);
    if (previous) previous();
    const tasks = tasksOnly(rawTasks), buttons = Array.from(sky.querySelectorAll('[data-star-position]'));
    const panel = sky.querySelector('[data-sky-detail]'), pause = sky.querySelector('[data-sky-pause]');
    const canvas = sky.querySelector('canvas'), chart = sky.querySelector('.sky-chart');
    if (!tasks.length || !panel || !pause || !canvas || !chart) return () => {};
    const doc = sky.ownerDocument || root.document;
    const media = typeof root.matchMedia === 'function' ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let disposed = false, inView = true, raf = 0, width = 1, height = 1, lastPaint = 0;
    let context = null, elapsed = 0, traceStart = 0, traceDuration = 0, trace = [];
    const lineGroups = sky.querySelectorAll('[data-sky-line]');
    // A DOM implementation may expose a canvas element without a rendering engine.
    // Check the rendering capability before getContext, which otherwise reports an error.
    if (typeof root.CanvasRenderingContext2D === 'function') {
      try { context = canvas.getContext('2d'); } catch (error) { /* Static CSS stars remain visible. */ }
    }
    const effectivePause = () => motionChoice === null ? !!(media && media.matches) : motionChoice;
    function select(pos) {
      const task = tasks.find(item => item.pos === pos);
      if (!task) return;
      selectedPosition = task.pos;
      for (const button of buttons) button.setAttribute('aria-pressed', String(Number(button.dataset.starPosition) === task.pos));
      panel.innerHTML = detail(task);
      const group = constellation(task.pos);
      for (const line of lineGroups) line.dataset.lit = String(groups[Number(line.dataset.skyLine)] === group);
      traceStart = elapsed;
      traceRoute();
      paint();
    }
    function onClick(event) {
      const button = event.target && event.target.closest ? event.target.closest('[data-star-position]') : null;
      if (button && sky.contains(button)) select(Number(button.dataset.starPosition));
    }
    // Native buttons remain usable with Tab, Enter and Space; arrow keys are a convenience.
    function onKey(event) {
      const button = event.target && event.target.closest ? event.target.closest('[data-star-position]') : null;
      if (!button || !sky.contains(button) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const current = buttons.indexOf(button);
      let next = -1;
      if (event.key === 'ArrowRight') next = (current + 1) % buttons.length;
      if (event.key === 'ArrowLeft') next = (current + buttons.length - 1) % buttons.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = buttons.length - 1;
      if (next < 0) return;
      event.preventDefault();
      buttons[next].focus();
      select(Number(buttons[next].dataset.starPosition));
    }
    // Measure the rendered controls on selection and resize. Both layouts
    // then get a correctly aligned trace without layout reads in the frame loop.
    function traceRoute() {
      const group = constellation(selectedPosition);
      const box = chart.getBoundingClientRect();
      const stars = group.positions.map(pos => buttons.find(b => Number(b.dataset.starPosition) === pos)).filter(Boolean);
      const start = stars.findIndex(button => Number(button.dataset.starPosition) === selectedPosition);
      const route = stars.map(button => {
        const r = button.getBoundingClientRect();
        return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
      });
      trace = [];
      traceDuration = 0;
      // Two waves leave the selected star in opposite directions.
      for (const direction of [-1, 1]) {
        let delay = 0;
        for (let i = start; route[i] && route[i + direction]; i += direction) {
          const [x, y] = route[i], [x2, y2] = route[i + direction];
          const dx = x2 - x, dy = y2 - y;
          const length = Math.hypot(dx, dy);
          if (!length) continue;
          const duration = .3 + length / 140;
          trace.push({ x, y, dx, dy, delay, duration, length });
          delay += duration;
        }
        traceDuration = Math.max(traceDuration, delay);
      }
    }

    function sparkle(x, y, radius, rgb, alpha) {
      const light = context.createRadialGradient(x, y, 0, x, y, radius);
      light.addColorStop(0, 'rgba(255,255,255,1)');
      light.addColorStop(.2, 'rgba(' + rgb + ',.72)');
      light.addColorStop(1, 'rgba(' + rgb + ',0)');
      context.globalAlpha = alpha;
      context.fillStyle = light;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fffdee';
      context.beginPath();
      context.moveTo(x - radius * .75, y);
      context.quadraticCurveTo(x, y, x, y - radius);
      context.quadraticCurveTo(x, y, x + radius * .75, y);
      context.quadraticCurveTo(x, y, x, y + radius);
      context.quadraticCurveTo(x, y, x - radius * .75, y);
      context.fill();
      context.globalAlpha = 1;
    }

    function drawTrace(time) {
      const phase = (time - traceStart) % (traceDuration + 3);
      for (const step of trace) {
        const t = (phase - step.delay) / step.duration;
        if (t <= 0 || t >= 1) continue;
        // Ease in and out just inside the rims, even on short phone routes.
        const edge = Math.min(.3, 14 / step.length);
        const u = edge + (1 - 2 * edge) * t * t * (3 - 2 * t);
        const tail = Math.max(0, u - 43 / step.length);
        const x = step.x + step.dx * u, y = step.y + step.dy * u;
        const x0 = step.x + step.dx * tail, y0 = step.y + step.dy * tail;
        const shine = context.createLinearGradient(x0, y0, x, y);
        shine.addColorStop(0, 'rgba(255,188,94,0)');
        shine.addColorStop(1, '#fff7c8');
        context.beginPath();
        context.strokeStyle = shine;
        context.lineWidth = 3;
        context.moveTo(x0, y0);
        context.lineTo(x, y);
        context.stroke();
        sparkle(x, y, 10, '255,200,91', .94);
      }
    }

    function drawMeteor(time) {
      const meteor = (time + 6) % 11;
      if (meteor >= 1.55) return;
      const band = Math.floor((time + 6) / 11) % 3;
      const dx = width * .32 + 34, dy = height * .33 + 16;
      const x = width * (.15 + band * .16) + meteor * dx;
      const y = -8 + meteor * dy;
      const x0 = x - dx * .28, y0 = y - dy * .28;
      const gradient = context.createLinearGradient(x0, y0, x, y);
      gradient.addColorStop(0, 'rgba(227,240,255,0)');
      gradient.addColorStop(1, '#e5faff');
      context.strokeStyle = gradient;
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(x0, y0);
      context.lineTo(x, y);
      context.globalAlpha = Math.min(1, (1.55 - meteor) * 3);
      context.stroke();
      sparkle(x, y, 6, '131,196,255', context.globalAlpha);
    }

    function drawComet(time) {
      const phase = (time + 2) % 23;
      if (phase >= 12) return;
      // Both tails follow the tangent to the flight path. The ice-blue
      // filament stays narrow inside a broader fan of luminous dust.
      const u = phase / 12, length = Math.min(130, width * .27);
      const span = width + 65 + length;
      const x = -45 + u * span;
      const y = height * (.79 - .45 * u - .08 * Math.sin(u * Math.PI));
      const dy = height * (.45 + .08 * Math.PI * Math.cos(u * Math.PI)) * length / span;
      const gradient = context.createLinearGradient(x - length, y + dy, x, y);
      gradient.addColorStop(0, 'rgba(96,182,255,0)');
      gradient.addColorStop(.68, 'rgba(119,210,255,.28)');
      gradient.addColorStop(1, '#d8fdff');
      context.fillStyle = gradient;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x - .6 * length, y + .6 * dy, x - length, y + dy + 17);
      context.lineTo(x - length, y + dy - 9);
      context.quadraticCurveTo(x - .45 * length, y + .45 * dy - 5, x, y);
      context.fill();
      context.strokeStyle = gradient;
      context.lineWidth = 1.4;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x - .6 * length, y + .6 * dy, x - length, y + dy + 5);
      context.stroke();
      sparkle(x, y, 15, '128,217,255', .94);
    }

    function paint() {
      if (!context || disposed) return;
      context.clearRect(0, 0, width, height);
      // Stationary glints twinkle at different phases, without rerolling on resize.
      for (let i = 0; i < 55; i++) {
        const x = ((i * 149 + 29) % 997) / 997 * width;
        const y = ((i * i * 31 + 113) % 991) / 991 * height;
        const alpha = .52 + .34 * Math.sin(elapsed * (.7 + i % 5 * .22) + i);
        if (i % 6 === 0) {
          sparkle(x, y, 3.8 + i % 4, '165,207,255', alpha);
        } else {
          context.fillStyle = 'rgba(223,240,255,' + alpha + ')';
          context.beginPath();
          context.arc(x, y, i % 3 === 0 ? 1.1 : .75, 0, Math.PI * 2);
          context.fill();
        }
      }
      if (elapsed > 0) {
        drawComet(elapsed);
        drawMeteor(elapsed);
        drawTrace(elapsed);
      }
    }
    function sizeCanvas() {
      if (disposed || !context) return;
      const box = chart.getBoundingClientRect();
      width = Math.max(1, box.width); height = Math.max(1, box.height);
      const ratio = Math.min(2, Math.max(1, Number(root.devicePixelRatio) || 1));
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      traceRoute();
      paint();
    }
    function canRun() {
      return !disposed && !!context && !effectivePause() && inView && !(doc && doc.hidden) && typeof root.requestAnimationFrame === 'function';
    }
    function frame(now) {
      raf = 0;
      if (!canRun()) { syncMotion(); return; }
      // The same clock drives the glints, rays and comet. Suspension never
      // advances the scene or jumps a glider to another star on resume.
      if (!lastPaint) lastPaint = now;
      if (now - lastPaint >= 32) {
        elapsed += Math.min(100, now - lastPaint) / 1000;
        lastPaint = now;
        paint();
      }
      raf = root.requestAnimationFrame(frame);
    }
    function syncMotion() {
      if (disposed) return;
      const paused = effectivePause();
      sky.dataset.skyPaused = String(paused);
      pause.setAttribute('aria-pressed', String(paused));
      pause.setAttribute('aria-label', paused ? 'Включить движение метеоритов и кометы' : 'Остановить движение метеоритов и кометы');
      pause.textContent = paused ? 'Движение' : 'Пауза';
      const running = canRun();
      sky.dataset.motion = running ? 'running' : 'paused';
      if (!running && raf) { root.cancelAnimationFrame(raf); raf = 0; }
      if (running && !raf) raf = root.requestAnimationFrame(frame);
      if (!running) lastPaint = 0;
    }
    function toggleMotion() { motionChoice = !effectivePause(); syncMotion(); }
    function onVisibility() { syncMotion(); }
    function onPreference() {
      if (media.matches && motionChoice === false) motionChoice = null;
      syncMotion();
    }
    sky.addEventListener('click', onClick);
    sky.addEventListener('keydown', onKey);
    pause.addEventListener('click', toggleMotion);
    if (doc) doc.addEventListener('visibilitychange', onVisibility);
    if (media && media.addEventListener) media.addEventListener('change', onPreference);
    else if (media && media.addListener) media.addListener(onPreference);
    let resizeObserver = null, intersectionObserver = null;
    if (typeof root.ResizeObserver === 'function') {
      resizeObserver = new root.ResizeObserver(sizeCanvas); resizeObserver.observe(chart);
    } else if (root.addEventListener) root.addEventListener('resize', sizeCanvas);
    if (typeof root.IntersectionObserver === 'function') {
      const box = chart.getBoundingClientRect();
      inView = box.bottom > 0 && box.top < (root.innerHeight || 1000);
      intersectionObserver = new root.IntersectionObserver(entries => {
        const entry = entries.find(item => item.target === chart);
        if (entry) { inView = entry.isIntersecting; syncMotion(); }
      }, { threshold: 0 });
      intersectionObserver.observe(chart);
    }
    select((tasks.find(task => task.pos === selectedPosition) || tasks[0]).pos);
    sizeCanvas();
    if (!context) pause.hidden = true;
    syncMotion();
    function cleanup() {
      if (disposed) return;
      disposed = true;
      if (raf) root.cancelAnimationFrame(raf);
      raf = 0; sky.dataset.motion = 'paused';
      sky.removeEventListener('click', onClick); sky.removeEventListener('keydown', onKey);
      pause.removeEventListener('click', toggleMotion);
      if (doc) doc.removeEventListener('visibilitychange', onVisibility);
      if (media && media.removeEventListener) media.removeEventListener('change', onPreference);
      else if (media && media.removeListener) media.removeListener(onPreference);
      if (resizeObserver) resizeObserver.disconnect();
      else if (root.removeEventListener) root.removeEventListener('resize', sizeCanvas);
      if (intersectionObserver) intersectionObserver.disconnect();
      mounted.delete(sky);
    }
    mounted.set(sky, cleanup);
    return cleanup;
  }
  root.EgeBazaStarSky = Object.freeze({ markup, mount, emblem });
})(typeof globalThis === "object" ? globalThis : this);
