// One renderer for the existing expert-eye route and its portable copy.
function startProfileReason(portable) {
  'use strict';
  const { scenes, keys, numbers, grade, week, result, attempt, feedbackCode } = profileReasonCore();
  const { ui, problems } = profileReasonRu();
  const params = new URLSearchParams(location.search);
  const noHints = params.get('hints') === '0';
  const clean = noHints || params.has('c') || document.documentElement.dataset.viewMode === 'class' ||
    ['clean', 'wl', 'class', 'student', 'projector', 'embed'].some(k => params.get(k) === '1') || self !== top;
  const root = document.querySelector('main');
  const print = document.getElementById('reminder');
  const origin = portable ? 'https://mathexam.space' : '';
  const local = noHints ? '?clean=1&amp;hints=0' : clean ? '?clean=1' : '';
  const storeKey = 'ege_expert_eye_reason_v1:';
  const states = new Map(), drafts = new Map();
  let n, stage, key, s, p, persist = !clean, opened = false;
  const $ = selector => root.querySelector(selector);
  const esc = v => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const t = (id, args = {}) => esc(ui[id].replace(/\{(\w+)\}/g, (_, k) => String(args[k])));
  const math = v => esc(v).replaceAll('log₍ₓ₋₂₎','log<sub>x − 2</sub>')
    .replaceAll('log₍ₓ₋₁₎','log<sub>x − 1</sub>').replaceAll('log₍ₓ₊₁₎','log<sub>x + 1</sub>')
    .replaceAll('log₁⁄₂','log<sub>1/2</sub>');
  function load(id) {
    if (states.has(id)) return states.get(id);
    const a = { input:'', tries:0, hint:0, audit:[] };
    if (persist) {
      try {
        const raw = localStorage.getItem(storeKey + id);
        if (raw) {
          let v;
          try { v = JSON.parse(raw); } catch { v = null; }
          if (v && typeof v.input === 'string' && v.input.length <= 180 && Array.isArray(v.audit) &&
              [0,1,2].includes(v.hint) && Number.isSafeInteger(v.tries) && v.tries >= 0) {
            for (const field of ['input','tries','hint','first','started','viewed','read','before','helped','code','audit','cue']) {
              if (Object.hasOwn(v,field)) a[field] = v[field];
            }
            for (const time of ['started','viewed']) {
              if (!Number.isSafeInteger(a[time]) || a[time] < 1 || a[time] > 8e15) delete a[time];
            }
            const [number,scene] = id.split(':');
            if (a.code && a.code !== grade(number, scene, a.input)) delete a.code;
          }
        }
      } catch { persist = false; }
    }
    states.set(id,a);
    return a;
  }
  function save() {
    if (!persist || stage === 'pair') return;
    // Keep only a checked mathematical entry. Free text never leaves the tab.
    const copy = { ...s };
    if (!copy.code || ['format','empty'].includes(copy.code)) {
      copy.input = '';
      delete copy.code;
    }
    try { localStorage.setItem(storeKey + key, JSON.stringify(copy)); }
    catch { persist = false; }
  }
  function address() {
    const u = new URL(location.href);
    const q = portable ? new URLSearchParams(u.hash.slice(1)) : u.searchParams;
    n = numbers.includes(q.get('task')) ? q.get('task') : '13';
    stage = scenes.includes(q.get('scene')) ? q.get('scene') : 'pair';
    key = n + ':' + stage;
    if (stage === 'pair') {
      if (!states.has(key)) states.set(key, { errors:0, x:9 });
      s = states.get(key);
    } else s = load(key);
    p = stage === 'pair' ? problems[n] : problems[n][stage];
    opened = stage !== 'later' || !!s.viewed;
  }
  function go(num, scene) {
    const u = new URL(location.href);
    if (portable) u.hash = 'task=' + num + '&scene=' + scene;
    else {
      u.searchParams.set('task', num);
      u.searchParams.set('scene', scene);
      u.hash = '';
    }
    if (u.href !== location.href) history.pushState(null, '', u);
    address();
    render('#rs-focus');
  }
  function btn(action, title, style = '', extra = '') {
    return '<button type="button" data-do="' + action + '" class="' + style + '" ' + extra + '>' + title + '</button>';
  }
  function nav(items, label, current, prefix) {
    return '<nav class="rs-' + label + '" aria-label="' + t(label) + '">' +
      items.map(id => btn(prefix + id, label === 'numbers' ? id : t(id), '',
        (label === 'numbers' ? 'aria-label="№' + id + '" ' : '') + 'aria-pressed="' + (current === id) + '"')).join('') + '</nav>';
  }
  function pair() {
    const good = s.pick === keys[n][0];
    let html = '<h2 class="rs-question">' + math(p.q) + '</h2><p class="rs-answer">' +
      t('common') + ' <b>' + math(p.answer) + '</b></p><p class="rs-call">' + t('choose') + '</p><div class="rs-papers">';
    for (const id of ['a','b']) {
      html += '<article class="rs-paper' + (good && s.pick === id ? ' rs-found' : '') + '">' +
        '<h3>' + t(id) + '</h3><p>' + math(p[id]) + '</p>' +
        btn('pick-' + id,t('missing'),'','aria-label="' + t(id) + ' · ' + t('missing') + '" aria-pressed="' +
          (s.pick === id) + '"' + (good ? ' disabled' : '')) + '</article>';
    }
    html += '</div>';
    if (s.pick && !good) html += '<p class="feedback error" id="rs-retry" tabindex="-1" role="status">' + t('retry') + '</p>';
    if (!good) return html;
    html += '<section id="rs-repair" tabindex="-1">' + (noHints ? '' : '<p class="feedback">' + math(p.gap) + '</p>') + '<h3>' +
      t('patch') + '</h3><div class="rs-options">' + p.options.map(([line], i) =>
        btn('pickStep-' + i, math(line),'','aria-pressed="' + (s.step === i) + '"' + (s.fixed ? ' disabled' : ''))).join('') + '</div>';
    if (s.step != null) {
      html += '<div id="rs-comment" tabindex="-1" role="status" class="feedback ' + (s.fixed ? 'success' : 'error') +
        '">' + (s.fixed ? '<b>' + t('done') + ' · ' + t(s.errors ? 'newPick' : 'firstPick') + '</b><br>' : '') +
        (noHints ? (s.fixed ? '' : t('different')) : math(p.options[s.step][1])) + '</div>';
    }
    if (s.fixed && n === '19' && !noHints) {
      html += '<label class="rs-model">' + t('move') +
        '<input type="range" min="1" max="23" value="' + s.x + '" id="rs-slider"><output id="rs-product">' +
        product() + '</output></label>';
    }
    if (s.fixed) html += '<div class="row">' + btn('scene-own', t('transfer'),'primary') + btn('again', t('again')) + '</div>';
    return html + '</section>';
  }
  function product() {
    return t('product', {x:s.x, y:24-s.x, p:s.x*(24-s.x)}) + ' · ' + t('gap', {d:Math.abs(12-s.x)});
  }
  // The two legs from the upper vertex have directions (-2,3) and (3,2).
  // Construct the right-angle mark along those same rays at every scale.
  function triangle() {
    const k = s.scale || 1, x = 20 + 44*k, y = 156 - 66*k, end = 20 + 143*k;
    const d = 10 / Math.sqrt(13);
    const caption = t('scaleLabel', { k: decimal(k), b:decimal(13*k), h:decimal(6*k), area:decimal(39*k*k) });
    return '<svg viewBox="0 0 330 190" role="img" aria-label="' + t('scaleAlt') + '">' +
      '<path d="M20 156 L' + x + ' ' + y + ' L' + end + ' 156 Z" stroke="currentColor" stroke-width="2" fill="#d9eee2"/>' +
      '<g fill="none" stroke="#214f77" stroke-width="2">' +
      '<path d="M' + x + ' ' + y + ' V156 h10 v-10 h-10"/>' +
      '<path d="M' + (x-2*d) + ' ' + (y+3*d) + ' l' + 3*d + ' ' + 2*d + ' l' + 2*d + ' ' + (-3*d) + '"/></g>' +
      '<g text-anchor="middle" fill="currentColor" font-size="16"><text x="' + (20+x)/2 + '" y="177">' + decimal(4*k) +
      '</text><text x="' + (x+end)/2 + '" y="177">' + decimal(9*k) + '</text><text x="' + (x+16) +
      '" y="' + (y+156)/2 + '">' + decimal(6*k) + '</text></g></svg><output>' + caption + '</output>';
  }
  function decimal(number) { return number.toLocaleString('ru-RU', {maximumFractionDigits:4}); }
  function delayed() {
    const start = load(n + ':own').started;
    if (s.viewed) return t(start && s.viewed >= start + week ? 'delayed' : 'early');
    if (!start) return t('wait');
    if (Date.now() >= start + week) return t('ready');
    return t('due', {date: new Date(start + week).toLocaleString('ru-RU', {dateStyle:'short',timeStyle:'short'})});
  }
  function worksheet() {
    return '<p>' + t('printHeader') + '</p><h1>' + t('paper', {n}) + '</h1><p>' + t('paperNote') +
      '</p>' + scenes.slice(1).map((scene,i) => '<article><h3>' + (i+1) + '. ' + t(scene) + '</h3><p>' +
      math(problems[n][scene].q) + '</p><div class="rs-lines"></div></article>').join('');
  }
  function record(a) {
    const label = result(a);
    const items = [t(label)];
    if (a.tries) items.push(t('tries',{count:a.tries}));
    if (a.cue && !['guided','cueTaken'].includes(label)) items.push(t('cueTaken'));
    if (a.read && a.code === 'ok' && !a.before) items.push(t('afterReading'));
    return items.join(' · ');
  }
  function personal() {
    return '<h2>' + t('teacherTitle', {n}) + '</h2><p>' + math(p.q) + '</p><hr><p class="rs-copy">' +
      esc(drafts.get(key)?.trim() || ui.noDraft) + '</p><h3>' + t('answer') + '</h3><p>' + esc(s.input || ui.noAnswer) +
      '</p><p>' + record(s) + '</p>' + (stage === 'later' ? '<p>' + delayed() + '</p>' : '') +
      '<hr><p>' + t('teacherNote') + '</p>';
  }
  function feedback() {
    if (!s.code) return '';
    if (s.code === 'ok') return '<p class="feedback success" role="status"><b>' + t(result(s)) + '</b><br>' + t('check') + '</p>';
    const reason = noHints && !['empty','format'].includes(s.code) ? t('noAdvice') :
      s.code === 'trap' ? math(p.trap) : t(s.code, {example:ui[keys[n][2]]});
    return '<p class="feedback error" role="status">' + reason +
      (s.cue && !noHints && !['wrong','empty','format'].includes(s.code) ? '<br>' + t('cueTaken') + '.' : '') +
      (s.auto && !noHints && !s.read ? '<br>' + t('extra') : '') + '</p>';
  }
  function work() {
    let html = stage === 'later' ? '<p class="rs-status">' + delayed() + '</p>' : '';
    if (!opened) return html + btn('open', t('today'),'primary');
    const kind = keys[n][2], ok = s.code === 'ok';
    html += '<h2 class="rs-question">' + math(p.q) + '</h2><form id="rs-form" autocomplete="off">' +
      '<label for="rs-draft">' + t('draft') + '</label><textarea rows="3" id="rs-draft" maxlength="5000" aria-describedby="rs-note">' +
      esc(drafts.get(key) || '') + '</textarea><p id="rs-note" class="muted">' + t('draftNote') + '</p>' +
      '<label for="rs-answer">' + t('answer') + '</label><p id="rs-example" class="muted">' + t(kind) + '</p>' +
      '<div class="rs-entry"><input type="text" data-no-keys id="rs-answer" aria-describedby="rs-example" maxlength="180" value="' +
      esc(s.input) + '"><button type="submit" class="primary"' + (ok ? ' disabled' : '') + '>' + t('verify') + '</button></div>';
    const symbols = kind === 'set' ? ['(',')','[',']',';','∪','∞','{','}','−','/'] : kind === 'roots' ? ['−','/',';'] : ['−','/'];
    html += '<div class="rs-symbols" role="group" aria-label="' + t('inputTools') + '">' +
      symbols.map((sign,i) => btn('symbol-' + i,sign)).join('') + '</div></form>';
    html += '<div id="rs-result" tabindex="-1" data-code="' + esc(s.code || '') + '">' + feedback() + '</div>';
    if (!noHints) {
      if (s.hint) html += '<ol tabindex="-1" class="rs-tips">' + p.hints.slice(0,s.hint).map(x => '<li>' + math(x) + '</li>').join('') + '</ol>';
      if (!s.read) {
        html += '<div class="row">';
        if (!ok && s.hint < 2) html += btn('hint',t(s.hint ? 'hint2' : 'hint1'));
        if (ok) html += btn('read',t('compare'),'primary');
        else if (s.tries || s.hint === 2) html += '<details><summary>' + t('worked') + '</summary><p>' + t('helpNote') + '</p>' + btn('read',t('show')) + '</details>';
        html += '</div>';
      } else {
        html += '<section class="rs-proof" id="rs-proof" tabindex="-1"><h3>' + t('proof') + '</h3><ol>' +
          p.proof.map(x => '<li>' + math(x) + '</li>').join('') + '</ol>';
        if (n === '17' && stage === 'own') {
          html += '<label class="rs-model">' + t('scale') +
            '<input id="rs-scale" type="range" min="1" max="2" step="0.05" value="' + (s.scale || 1) +
            '"><span id="rs-triangle">' + triangle() + '</span></label>';
        }
        html += '<b>' + t('reflect') + '</b>' +
          p.audit.map((line,i) => '<label><input type="checkbox" data-audit="' + i + '"' + (s.audit[i] ? ' checked' : '') +
            '> ' + math(line) + '</label>').join('') + '<p>' + t('self') + '</p></section>';
      }
    }
    html += '<div class="row rs-continue">' + btn('teacher', t('teacher'),'rs-subtle');
    if (ok || s.read) html += stage === 'own' ? btn('scene-change',t('next'),'primary') :
      btn('next',t('nextN',{n:nextNumber()}),'primary');
    return html + '</div>';
  }
  function nextNumber() { return numbers[(numbers.indexOf(n)+1) % numbers.length]; }
  function render(focus) {
    const list = scenes.slice(1).map(id => {
      const a = load(n + ':' + id);
      return '<li>' + t(id) + ' · ' + record(a) + '</li>';
    }).join('');
    const mode = clean ? 'clean' : persist ? 'note' : 'memory';
    root.innerHTML = '<header class="rs-head"><div><p class="eyebrow">' + t('overline') + '</p><h1>' +
      t('title') + '</h1></div>' + nav(numbers,'numbers',n,'num-') + '</header>' +
      nav(scenes,'scenes',stage,'scene-') +
      '<section class="card rs-card"><p class="eyebrow" id="rs-focus" tabindex="-1">' + t('level',{n,stage:ui[stage]}) +
      (noHints ? ' · ' + t('noTips') : '') + '</p>' + (stage === 'pair' ? pair() : work()) + '</section>' +
      '<footer><nav class="row" aria-label="' + t('navigation') + '"><a href="' + origin + '/ege-profil/part-two/index.html' +
      local + '#fipi/2027/' + n + '">' + t('material',{n}) + '</a><a href="' + origin + '/books/ege/profile.html' + local +
      '#n' + n + '">' + t('chapter',{n}) + '</a><a href="' + origin + '/ege-profil/trainers/expert-eye.html' + local +
      '">' + t('back') + '</a></nav><details id="rs-stats"><summary>' + t('record',{n}) + '</summary><ul>' + list +
      '</ul><p>' + t(mode) + '</p></details><p class="muted">' + t('worksheet') + '</p>' +
      (!portable && !noHints ? btn('download',t('save'),'rs-subtle') + '<p class="muted">' + t('saved') + '</p>' : '') + '</footer>';
    print.innerHTML = worksheet();
    const item = focus && $(focus);
    if (item) {
      item.focus({preventScroll:true});
      const box = item.getBoundingClientRect();
      if (box.bottom > innerHeight || box.top < 0) item.scrollIntoView({block:'nearest'});
    }
  }
  function download() {
    // Serialize the immutable program, never outerHTML or a live state object.
    const css = Array.from(document.styleSheets).filter(x => /\/(?:strategy|reason)\.css(?:\?|$)/.test(x.href || ''))
      .map(sheet => Array.from(sheet.cssRules, r => r.cssText).join('\n')).join('\n');
    const html = '<!doctype html><html lang="ru"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>MathExam · ' + t('title') +
      '</title><style>' + css + '</style></head><body><nav class="study-nav no-print">' +
      '<a href="https://mathexam.space/ege-profil/">MathExam · ' + t('online') + '</a>' +
      '<button id="rs-print">' + t('print') + '</button></nav>' +
      '<main class="no-print"></main><section class="print-only" id="reminder"></section><script>\n' +
      [profileReasonCore,profileReasonRu,startProfileReason].map(fn => fn.toString()).join('\n').replace(/<\/script/gi,'<\\/script') +
      '\nstartProfileReason(true);<\/script></body></html>';
    const link = document.createElement('a');
    link.download = 'MathExam_EGE_13-19.html';
    link.href = URL.createObjectURL(new Blob([html], {type:'text/html;charset=utf-8'}));
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  function teacher() {
    const dialog = document.createElement('dialog');
    dialog.className = 'rs-teacher no-print';
    dialog.innerHTML = personal() + '<div class="row">' + btn('print-work', t('print')) + btn('close', t('clear')) + '</div>';
    dialog.querySelector('[data-do="close"]').onclick = () => dialog.close();
    dialog.querySelector('[data-do="print-work"]').onclick = () => {
      print.innerHTML = personal();
      window.print();
    };
    dialog.onclose = () => { dialog.remove(); print.innerHTML = worksheet(); };
    document.body.append(dialog);
    dialog.showModal();
  }
  function edit(input) {
    const previous = s.code;
    s.input = input.value;
    delete s.code;
    delete s.auto;
    if (previous) {
      const start = input.selectionStart, end = input.selectionEnd;
      save();
      render();
      const field = $('#rs-answer');
      field.focus({preventScroll:true});
      field.setSelectionRange(start,end);
      $('#rs-result').textContent = ui.edited;
    }
  }
  function click(event) {
    const button = event.target.closest('button[data-do]');
    if (!button) return;
    const [action,id] = button.dataset.do.split('-');
    switch (action) {
      case 'num': go(id,stage); break;
      case 'scene': go(n,id); break;
      case 'next': go(nextNumber(),'pair'); break;
      case 'download': download(); break;
      case 'teacher': teacher(); break;
      case 'open':
        opened = true;
        s.viewed = Date.now();
        save();
        render('#rs-focus');
        break;
      case 'pick':
        s.pick = id;
        if (s.pick !== keys[n][0]) s.errors++;
        render(s.pick === keys[n][0] ? '#rs-repair' : '#rs-retry');
        break;
      case 'pickStep':
        s.step = Number(id);
        s.fixed = s.step === keys[n][1];
        if (!s.fixed) s.errors++;
        render('#rs-comment');
        break;
      case 'again':
        states.delete(key);
        address();
        render('#rs-focus');
        break;
      case 'symbol': {
        const input = $('#rs-answer');
        if (input.value.length - input.selectionEnd + input.selectionStart >= input.maxLength) return;
        input.setRangeText(button.textContent, input.selectionStart, input.selectionEnd, 'end');
        input.focus();
        edit(input);
        break;
      }
      case 'hint':
        s.hint++;
        save();
        render('.rs-tips');
        break;
      case 'read':
        s.read = true;
        save();
        render('#rs-proof');
        break;
    }
  }
  root.id = 'rs-lab';
  if (portable) document.getElementById('rs-print').onclick = () => window.print();
  root.addEventListener('click', click);
  root.addEventListener('submit', e => {
    e.preventDefault();
    if (s.code === 'ok') return;
    s.input = $('#rs-answer').value;
    attempt(n,stage,s,Date.now());
    s.code = feedbackCode(s,!noHints);
    if (s.tries === 3 && !['ok','empty','format'].includes(s.code) && !noHints && !s.read && !s.hint) {
      s.hint = 1;
      s.auto = true;
    }
    save();
    render('#rs-result');
  });
  root.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'rs-draft') drafts.set(key,el.value);
    if (el.id === 'rs-answer') edit(el);
    if (el.id === 'rs-scale') {
      s.scale = Number(el.value);
      $('#rs-triangle').innerHTML = triangle();
    }
    if (el.id === 'rs-slider') {
      s.x = Number(el.value);
      $('#rs-product').innerHTML = product();
    }
    if (el.hasAttribute('data-audit')) {
      s.audit[Number(el.dataset.audit)] = el.checked;
      save();
    }
  });
  window.addEventListener('popstate', () => { address(); render(); });
  window.addEventListener('afterprint', () => { print.innerHTML = worksheet(); });
  address();
  render();
}
