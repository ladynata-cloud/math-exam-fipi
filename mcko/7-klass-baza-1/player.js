(() => {
  'use strict';
  const {buildVariant, evaluateTaskAgainst: grade, isTaskAnswered: answered} = Mcko7Tasks;
  const {encode, decode, extract} = Mcko7Code;
  const t = Mcko7Text;
  const $ = selector => document.querySelector(selector);
  const modal = $('#modal');
  const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;');
  const action = (id, label, cls = '', attrs = '') =>
    `<button type="button" class="${cls}" data-action="${id}" ${attrs}>${label}</button>`;
  const press = active => `aria-pressed="${!!active}"`;
  const variant = seed => t.variant({seed});
  const number = id => t.question({id});
  const clock = sec => [Math.floor(sec / 60), sec % 60].map(v => String(v).padStart(2,'0')).join(':');
  const duration = 45 * 60;
  const url = new URL(location.href);
  const mode = url.searchParams.get('mode');
  const student = mode === 'student';
  const board = mode === 'projector';
  const seedParam = url.searchParams.get('seed');
  const valid = value => /^[1-9]\d{3}$/.test(value);
  const seed = valid(seedParam) ? Number(seedParam) : 7001;
  const base = new URL('./', url).href;
  const keyFor = n => `mcko7.v1.${student ? 'student' : 'practice'}.${n}`;
  const storageKey = keyFor(seed);
  let lastDraft = null;
  const state = {seed, answers: {}, anchors: {}, doubts: {}, name: '', elapsedSec: 0,
    deadline: 0, paused: false, pauseUsed: false, submitted: false, current: 1};
  let review = null, group = [], current = 1, tasks, notice = '', toastTimer;
  let waitingTeacher = url.hash === '#teacher' && !student && !board;
  let boardInputs = false, boardQr = true, printMode = 'student', outdated = false;
  const data = () => review || state;
  const studentUrl = () => `${base}?seed=${data().seed}&mode=student`;
  const qr = () => QR.svg(QR.encode(studentUrl()), {label: t.link});
  const reportUrl = token => `${base}#review=${token}`;
  const scores = () => tasks.map(task => grade(task, data()));
  const count = (results, field) => results.filter(r => r[field]).length;
  const flags = {ok:'✓', err:'×', shaky:'?', skip:'–', empty:'', maybe:'?', full:'•'};
  const nameOf = (r,i) => r.name || `${t.work} ${i + 1}`;

  function tell(message) {
    const el = $('#toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3000);
  }

  function dialog(title, body, cls = '') {
    modal.className = cls;
    modal.innerHTML = `<div class="dialog-head"><h2 id="modalTitle">${title}</h2>
      ${action('close','×','quiet close',`aria-label="${t.close}"`)}</div>${body}`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }

  async function copy(value, field) {
    try {
      await navigator.clipboard.writeText(value);
      if (modal.open) {
        $('#modal .copy-status').textContent = t.copied;
      } else tell(t.copied);
    } catch {
      field.value = value;
      field.focus();
      field.select();
      if (modal.open) $('#modal .copy-status').textContent = t.manual;
      else tell(t.manual);
    }
  }

  // A shared tab, a projected task or an example must never replace a local attempt.
  function save() {
    if (review || board || outdated) return;
    state.current = current;
    try {
      if (localStorage.getItem(storageKey) !== lastDraft) return changedElsewhere();
      const raw = JSON.stringify(state);
      localStorage.setItem(storageKey, raw);
      lastDraft = raw;
    }
    catch { notice = t.noStorage; $('#storage').textContent = notice; }
  }

  function restore() {
    if (board) return;
    try {
      lastDraft = localStorage.getItem(storageKey);
      const saved = JSON.parse(lastDraft);
      if (!saved || saved.seed !== seed || !Number.isInteger(saved.current) ||
        saved.current < 0 || saved.current > 10 || (!saved.submitted && !saved.current)) return;
      for (const field of ['answers', 'doubts', 'anchors']) {
        if (!saved[field] || typeof saved[field] !== 'object') return;
      }
      if (typeof saved.name !== 'string' || !Number.isFinite(saved.elapsedSec) || !Number.isFinite(saved.deadline)) return;
      for (const key of Object.keys(state)) state[key] = saved[key];
      current = state.current;
    } catch { notice = t.noStorage; }
  }

  function changedElsewhere() {
    outdated = true;
    notice = t.other;
    $('#storage').textContent = notice;
    if (!review && !board) $('#storage').scrollIntoView({block:'nearest'});
  }

  window.addEventListener('storage', e => {
    if (!board && (e.key === storageKey || e.key === null) && e.newValue !== lastDraft) changedElsewhere();
  });

  function tick() {
    if (review || board || outdated || state.paused || !state.deadline || state.submitted) return;
    const left = Math.ceil((state.deadline - Date.now()) / 1000);
    state.elapsedSec = Math.max(0, duration - left);
    if (left <= 0) {
      state.elapsedSec = duration;
      finish();
      tell(t.expired);
    } else if ($('#time')) $('#time').textContent = clock(left);
  }

  function start() {
    if (review || board || state.submitted || state.deadline || state.paused) return;
    state.deadline = Date.now() + (duration - state.elapsedSec) * 1000;
    save();
    header();
  }

  function finish() {
    modal.close();
    state.submitted = true;
    state.deadline = 0;
    go(0);
  }

  function go(id) {
    current = id;
    save();
    render();
    $('#paper h2')?.focus({preventScroll:true});
    if ($('#tracker').getBoundingClientRect().top < 0) $('#tracker').scrollIntoView();
  }

  function header() {
    const s = data();
    let tools = '';
    if (review) {
      tools = (group.length ? action('group',t.group) : '') + action('leave',t.leave);
    } else if (board) {
      tools = action('fields',boardInputs ? t.hide : t.show) + action('qr',t.toggleQR,'',press(boardQr))
        + action('exitBoard',t.exitBoard);
    } else if (!student) {
      tools = action('more',`↻ ${t.more}`,'quiet') + action('teacher',`${t.teacher} · QR`,'solid');
    }
    $('#tools').innerHTML = tools;
    $('#banner').innerHTML = review ? `<p>${t.inspect} · <b>${esc(review.name || variant(s.seed))}</b></p>` : '';
    const time = s.submitted
      ? `<div class="elapsed">${t.elapsed} · <b>${clock(s.elapsedSec)}</b>${s.pauseUsed ? ' · '+t.usedPause : ''}</div>`
      : action('timer',`<b id="time">${clock(duration - s.elapsedSec)}</b> ${state.paused ? t.pausedShort : state.deadline ? 'Ⅱ '+t.pause : '▷ '+t.start}`,'timer');
    $('#intro').innerHTML = `<div><div class="kicker">${t.course}</div><h1>${variant(s.seed)}</h1></div>
      ${board ? (boardQr ? `<div class="corner">${qr()}</div>` : '') : time}`;
    $('#storage').textContent = notice || (!s.submitted && !board ? t.saved : '');
    if ($('#hintTime')) $('#hintTime').textContent = state.deadline ? t.running : t.timeNote;
  }

  function tracker() {
    const s = data();
    const nav = tasks.map(task => {
      const id = task.id;
      const status = s.submitted ? grade(task,s).status :
        s.doubts[id] ? 'maybe' : answered(task,s) ? 'full' : 'empty';
      const label = `${number(id)} · ${t.status[status]}`;
      return action('go',`${id}<i>${flags[status]}</i>`,status,
        `data-id="${id}" aria-label="${label}" title="${label}" ${id === current ? 'aria-current="step"' : ''}`);
    }).join('');
    const right = s.submitted ? action('summary',t.summary,'quiet') : board ? '' :
      `<b>${t.answered({count: tasks.filter(task => answered(task, s)).length})}</b>${action('submit',t.done,'quiet')}`;
    $('#tracker').innerHTML = `<nav class="strip" aria-label="${t.course}">${nav}</nav><div class="track-actions">${right}</div>`;
  }

  function gridInput() {
    const row = data().answers[7] || {};
    return `<div class="matrix">${['A','B','V'].map((key,i) =>
      `<div role="group" aria-label="${t.graph} ${t.graphRow[i]}"><b>${t.graphRow[i]}</b>${
        [1,2,3,4,5].map(n => action('match',n,'',`data-key="${key}" data-index="${n}" aria-label="${t.formula} ${n}" ${press(row[key] === String(n))}`)).join('')
      }</div>`).join('')}</div>`;
  }

  function inputs(task) {
    const id = task.id;
    const field = task.type === 'matching' ? gridInput() :
      `<div class="entry"><input id="value" aria-label="${t.answer}" placeholder="${t.input}" maxlength="16"
        inputmode="decimal" autocomplete="off" spellcheck="false" value="${esc(data().answers[id] ?? '')}">
        ${action('sign','±','key',`aria-label="${t.sign}"`)}${action('comma',',','key',`aria-label="${t.comma}"`)}</div>`;
    const a = task.anchor;
    return `<div class="input-panel"><b>${t.answer}</b>${field}
      ${a ? `<fieldset><legend>${esc(a.question)}</legend>${a.options.map((label,i) =>
        action('reason',`<b>${i+1}</b>${esc(label)}`,'choice',`data-index="${i}" ${press(data().anchors[id] === i)}`)).join('')}</fieldset>` : ''}
      ${(a || task.type === 'matching') ? `<small>${t.removeChoice}</small>` : ''}
      ${action('doubt',`<span>?</span> ${t.doubt}`,'quiet doubt',press(data().doubts[id]))}
    </div>`;
  }

  function trainerLink(trainer) {
    return `<a class="topic" href="${esc(trainer.url)}" target="_blank" rel="noopener noreferrer">${esc(trainer.title)} <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14 14 2M3 2h11v11" fill="none" stroke="currentColor" stroke-width="2"/></svg></a>`;
  }

  function feedback(task) {
    const r = grade(task, data());
    const idx = data().anchors[task.id];
    const a = task.anchor;
    const note = r.isSkipped ? t.status.skip : r.trapMsg || (!r.primaryOk ? t.fallback : '');
    return `<div class="feedback ${r.status}"><strong>${flags[r.status]} ${t.status[r.status]}</strong>
      <p>${review ? t.given : t.yourAnswer} · <b>${esc(r.userDisplay)}</b></p>
      ${!r.primaryOk ? `<p>${t.correct} · <b>${esc(task.displayAnswer)}</b></p>` : ''}
      ${a ? `<p>${t.reason} · ${esc(a.options[idx] ?? t.reasonMissing)}</p>` : ''}
      ${[note, r.anchorFailMsg, r.doubt ? t.doubtful : ''].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}
      ${!r.reliableOk ? trainerLink(r.trainer) : ''}
    </div>`;
  }

  function question(task) {
    const s = data();
    const panel = s.submitted ? feedback(task) : board && !boardInputs ? '' : inputs(task);
    const solution = `<details class="solution"><summary>${t.solution}</summary><p>${task.solution}</p>
      ${task.anchor ? `<p>${t.reason} · ${esc(task.anchor.options[task.anchor.correctIdx])}</p>` : ''}</details>`;
    const next = current !== 10 ? action('go',t.next+' →','solid',`data-id="${current+1}"`)
      : s.submitted ? action('summary',t.summary,'solid') : board ? '' : action('submit',t.done,'solid');
    return `<div class="problem ${panel ? '' : 'solo'}"><div class="condition">
      <h2 tabindex="-1">${number(task.id)} ${s.submitted ? `<span>· ${esc(task.shortName)}</span>` : ''}</h2>
      <div class="prompt">${task.promptHtml}</div>${task.extraHtml}</div>${panel}</div>
      ${s.submitted ? solution : ''}
      <div class="bottom">${action('go','← '+t.previous,'quiet',`data-id="${current-1}" ${current === 1 ? 'disabled' : ''}`)}
      ${!s.submitted && !board ? `<small id="hintTime">${state.deadline ? t.running : t.timeNote}</small>` : ''}${next}</div>`;
  }

  function summary() {
    const results = scores();
    const stats = [[t.raw, 'primaryOk'], [t.sure, 'reliableOk'], [t.skipped,'isSkipped']];
    const issues = results.map((r,i) => ({...r, id:i+1})).filter(r => !r.reliableOk);
    const routes = [true,false].map(basic => {
      const links = issues.filter(r => (r.trainer.kind === 'likbez') === basic);
      if (!links.length) return '';
      return `<h3>${basic ? t.basics : t.route}</h3>${links.map(r =>
        `<div class="route">${action('go',`№ ${r.id} · ${t.status[r.status]}`,r.status,`data-id="${r.id}"`)}
        ${trainerLink(r.trainer)}</div>`).join('')}`;
    }).join('');
    return `<div class="results"><h2 tabindex="-1">${t.report}</h2>
      <div class="stats">${stats.map(([label,key]) =>
        `<div><b>${count(results,key)}</b>${label}</div>`).join('')}</div>
      <p>${t.scoring} ${t.choices}</p>${routes || `<p>${t.clean}</p>`}
      ${review ? '' : `<section class="share"><h3>${t.share}</h3><p>${t.private}</p>
        <label>${t.label}<input id="label" maxlength="14" placeholder="${t.labelHint}" value="${esc(state.name)}" autocomplete="off"></label>
        <input readonly id="code" aria-label="${t.code}" value="${encode(state)}">
        <div class="row">${action('copyCode',t.copyCode,'solid')}${action('copyReview',t.copyLink)}</div></section>
        <div class="row">${action('more','↻ '+t.more,'solid')}${action('retry',t.retry)}</div>`}
    </div>`;
  }

  function render() {
    header();
    if (state.paused && !review) {
      $('#tracker').hidden = true;
      $('#paper').innerHTML = `<div class="pause"><h2 tabindex="-1">${t.paused}</h2>
        <p>${waitingTeacher ? t.pausedTeacher : t.pausedNote}</p>${action('resume',t.resume,'solid')}</div>`;
      $('#intro .timer').disabled = true;
      $('#tools').innerHTML = '';
      return;
    }
    $('#tracker').hidden = false;
    tracker();
    $('#paper').innerHTML = current ? question(tasks[current-1]) : summary();
  }

  function confirmSubmit() {
    const missing = tasks.filter(x => grade(x,state).isSkipped).map(x => x.id);
    const partial = !answered(tasks[6],state) && !missing.includes(7);
    const reasons = tasks.filter(x => x.anchor && answered(x,state) && state.anchors[x.id] == null).map(x => x.id);
    dialog(t.submitTitle,`<p>${t.lock}</p>
      ${missing.length ? `<p>${t.missed} · № ${missing.join(', ')}</p>` : ''}
      ${partial ? `<p>${t.incomplete} · № 7</p>` : ''}
      ${reasons.length ? `<p>${t.noReason} · № ${reasons.join(', ')}</p>` : ''}
      <div class="row">${action('close',t.return)}${action('finish',t.submit,'solid')}</div>`);
  }

  function teacher() {
    waitingTeacher = false;
    dialog(`${t.assign} · №${seed}`, `<div class="issue"><div class="qr">${qr()}</div>
      <div><p>${t.teacherHelp}</p><input id="url" aria-label="${t.link}" value="${esc(studentUrl())}" readonly>
      <div class="row">${action('copyLink',t.copyLink,'solid')}${action('board',t.projector)}</div>
      <small class="copy-status" role="status"></small></div></div>
      <h3>${t.print}</h3><p>${t.printHelp}</p>
      <div class="prints">${['student','key','both'].map((v,i) => action('print',
        `${[t.studentSheet,t.key,t.both][i]} <small>${[t.sheetNote,t.keyNote,t.bothNote][i]}</small>`,
        '',`data-mode="${v}"`)).join('')}</div>
      <details><summary>${t.quickKey}</summary>
      <ol>${tasks.map(task => `<li>${esc(task.displayAnswer)}${task.anchor ?
        ' · '+esc(task.anchor.options[task.anchor.correctIdx]) : ''}</li>`).join('')}</ol></details>
      <div class="row">${action('check',t.check,'solid')}${action('demo',t.demo)}${action('more','↻ '+t.more)}</div>`,'wide');
  }

  // Generate only the selected print job. Ctrl+P always defaults to the blank sheets.
  window.addEventListener('beforeprint', () => {
    if (state.paused && !review) return;
    $('#printout').innerHTML = Mcko7Print.render({seed:data().seed, tasks, studentUrl:studentUrl(), mode:student ? 'student' : printMode});
  });
  window.addEventListener('afterprint', () => {
    $('#printout').replaceChildren();
    printMode = 'student';
  });

  function check() {
    dialog(t.checkTitle,`<p>${t.checkIntro}</p>
      <textarea id="batch" maxlength="60000" aria-label="${t.paste}" placeholder="MX7-…" rows="5"></textarea>
      <div class="row">${action('decode',t.decode,'solid')}${action('demo',t.demo)}</div>
      <div id="batchResult" aria-live="polite"></div>`,'wide');
    $('#batch').focus();
  }

  function decodeBatch() {
    const codes = extract($('#batch').value);
    const selected = codes.slice(0,50);
    group = selected.map(decode).filter(Boolean);
    const bad = selected.length - group.length;
    const message = !codes.length ? t.noCodes : bad ? t.invalid({count:bad}) : '';
    const note = `<p role="alert">${message} ${codes.length > 50 ? t.limit : ''}</p>`;
    if (group.length) showGroup(note);
    else $('#batchResult').innerHTML = note;
  }

  function showGroup(note = '') {
    const totals = tasks.map(() => 0);
    const rows = group.map((r,i) => {
      const results = buildVariant(r.seed).map(task => grade(task,r));
      const link = `data-row="${i}"`;
      const cells = results.map((result,j) => {
        if (!result.reliableOk) totals[j]++;
        const title = `${number(j+1)} · ${t.status[result.status]} · ${esc(result.userDisplay)}`;
        return `<td>${action('inspect',flags[result.status],result.status,`${link} data-id="${j+1}" aria-label="${title}" title="${title}"`)}</td>`;
      }).join('');
      return `<tr><th>${action('inspect',esc(nameOf(r,i)),'quiet',link)}
        <small>№${r.seed} · ${clock(r.elapsedSec)} ${r.pauseUsed ? t.usedPause : ''}</small></th>
        <td>${count(results,'primaryOk')}</td><td>${count(results,'reliableOk')}</td>${cells}</tr>`;
    }).join('');
    const weak = totals.map((n,i) => ({n,task:tasks[i]})).filter(x => x.n)
      .sort((a,b) => b.n-a.n).slice(0,3);
    dialog(t.checkTitle,`${note}<p>${t.groupNote}</p>
      <div class="scroll"><table class="group"><thead><tr><th>${t.work}</th><th>${t.score}</th><th>${t.secure}</th>
      ${tasks.map(x => `<th>${x.id}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
      <p>${['ok','err','skip','shaky'].map(k => flags[k]+' '+t.status[k]).join('　')}</p>
      ${weak.length ? `<h3>${t.focus}</h3>${weak.map(({task,n}) =>
        `<p>№ ${task.id} · ${esc(task.shortName)} · ${n}/${group.length}</p>`).join('')}` : ''}
      ${action('check',t.check)}`,'wide');
  }

  function inspect(record, id = 0) {
    modal.close();
    review = {...record,submitted:true};
    tasks = buildVariant(record.seed);
    go(id);
  }

  function demo() {
    group = [];
    const example = {seed:data().seed,answers:{},anchors:{},doubts:{},pauseUsed:false,elapsedSec:1344,name:t.preview};
    for (const task of tasks) {
      example.answers[task.id] = task.demoError;
      if (task.anchor) example.anchors[task.id] = task.demoAnchorIdx;
      if (task.demoDoubt) example.doubts[task.id] = true;
    }
    inspect(example);
  }

  function another() {
    const start = Math.floor(Math.random() * 9000);
    for (let i = 0; i < 9000; i++) {
      const next = 1000 + (start + i) % 9000;
      if (next === seed) continue;
      try { if (localStorage.getItem(keyFor(next))) continue; } catch { /* Storage is optional. */ }
      const other = buildVariant(next);
      if (other.every((task,j) => task.answer !== tasks[j].answer)) {
        location.assign(`${base}?seed=${next}${student ? '&mode=student' : ''}`);
        return;
      }
    }
    tell(t.exhausted);
  }

  function recordValue(value) {
    start();
    state.answers[current] = value;
    save();
    tracker();
  }

  function specialKey(which) {
    const field = $('#value');
    if (!field) return;
    if (which === 'sign') {
      const negative = /^[−-]/.test(field.value);
      if (!negative && field.value.length >= field.maxLength) return;
      field.value = negative ? field.value.slice(1) : '-' + field.value.replace(/^\+/, '');
    } else {
      if (field.value.length >= field.maxLength) return;
      field.setRangeText(',', field.selectionStart, field.selectionEnd, 'end');
    }
    recordValue(field.value);
    field.focus();
  }

  function select(button) {
    start();
    const {action:kind, key, index} = button.dataset;
    const on = button.getAttribute('aria-pressed') !== 'true';
    if (kind === 'match') {
      state.answers[7] ??= {};
      state.answers[7][key] = on ? index : '';
    } else if (kind === 'reason') {
      if (on) state.anchors[current] = Number(index);
      else delete state.anchors[current];
    } else state.doubts[current] = on;
    button.parentElement.querySelectorAll(`[data-action="${kind}"]`).forEach(el =>
      el.setAttribute('aria-pressed',String(el === button && on)));
    save();
    tracker();
  }

  document.addEventListener('input', e => {
    if (review || state.paused) return;
    tick();
    if (!e.target.isConnected) return;
    if (e.target.id === 'value' && !state.submitted) recordValue(e.target.value);
    if (e.target.id === 'label') {
      state.name = e.target.value;
      $('#code').value = encode(state);
      save();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter') tick();
    if (e.target.isConnected && e.target.id === 'value' && e.key === 'Enter' && !e.isComposing) {
      if (current < 10) go(current+1);
      else if (!board) confirmSubmit();
    }
  });

  document.addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const {action:kind, id, row} = btn.dataset;
    tick();
    if (!btn.isConnected) return;
    switch (kind) {
      case 'close': modal.close(); break;
      case 'timer':
        if (!state.deadline) return start();
        state.pauseUsed = state.paused = true;
        state.deadline = 0;
        save();
        render();
        $('[data-action=resume]').focus();
        break;
      case 'resume':
        state.paused = false;
        start();
        render();
        if (waitingTeacher) teacher();
        break;
      case 'go': go(Number(id)); break;
      case 'summary': go(0); break;
      case 'sign': case 'comma': specialKey(kind); break;
      case 'reason': case 'match': case 'doubt': select(btn); break;
      case 'submit': confirmSubmit(); break;
      case 'finish': finish(); break;
      case 'teacher': teacher(); break;
      case 'check': check(); break;
      case 'demo': demo(); break;
      case 'decode': decodeBatch(); break;
      case 'group': showGroup(); break;
      case 'inspect': inspect(group[Number(row)],Number(id) || 0); break;
      case 'leave':
        if (outdated) return location.reload();
        review = null;
        tasks = buildVariant(seed);
        current = state.current;
        tick();
        render();
        break;
      case 'more': another(); break;
      case 'retry':
        dialog(t.retryTitle,`<p>${t.resetNote}</p><div class="row">${action('close',t.return)}${action('restart',t.retry,'solid')}</div>`);
        break;
      case 'restart':
        try {
          if (!outdated && localStorage.getItem(storageKey) === lastDraft) localStorage.removeItem(storageKey);
        } catch { /* memory only */ }
        location.reload();
        break;
      case 'copyCode': copy(encode(state), $('#code')); break;
      case 'copyReview': copy(reportUrl(encode(state)), $('#code')); break;
      case 'copyLink': copy(studentUrl(), $('#url')); break;
      case 'board': location.assign(`${base}?seed=${seed}&mode=projector`); break;
      case 'exitBoard': location.assign(`${base}?seed=${seed}`); break;
      case 'fields': boardInputs = !boardInputs; render(); break;
      case 'qr': boardQr = !boardQr; header(); break;
      case 'print':
        modal.close();
        printMode = btn.dataset.mode;
        window.print();
        printMode = 'student';
        break;
    }
  });

  // Keep the shared navigator away from the answer, timer and next button.
  window.addEventListener('DOMContentLoaded', () => {
    const host = $('#maxexam-public-assistant');
    if (!host?.shadowRoot) return;
    const style = document.createElement('style');
    style.textContent = `
      .launcher {position:static;min-height:42px;border-radius:10px;box-shadow:none;padding:7px 12px}
      .launcher-label span,.launcher-mark {display:none}
      @media(max-width:880px) {
        .launcher {width:42px;height:42px;padding:6px;justify-content:center}
        .launcher-mark {display:grid;width:28px;height:28px;font-size:19px}
        .launcher-label {display:none}
      }`;
    host.shadowRoot.append(style);
    $('#tools').before(host);
  });

  document.body.classList.toggle('board', board);
  restore();
  tasks = buildVariant(seed);
  const token = new URLSearchParams(url.hash.slice(1)).get('review') ?? url.searchParams.get('review');
  if (token !== null || url.hash === '#teacher') {
    const clean = new URL(base);
    if (seedParam) clean.searchParams.set('seed', seed);
    if (student || board) clean.searchParams.set('mode', mode);
    history.replaceState(null,'',clean);
  }
  const record = token && !student && !board ? decode(token) : null;
  if (record) inspect(record);
  else {
    render();
    tick();
    if (token !== null) tell(t.invalidLink);
    else if (seedParam !== null && !valid(seedParam)) tell(t.invalidSeed);
    if (waitingTeacher && !state.paused) teacher();
  }
  window.addEventListener('hashchange', () => {
    if (location.hash === '#teacher' || location.hash.startsWith('#review=')) location.reload();
  });
  setInterval(tick, 1000);
  window.addEventListener('pageshow', tick);
})();
