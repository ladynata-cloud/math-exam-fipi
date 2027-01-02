// One tab, one set of drafts. Never read or award exam points here.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (window.MathExamBridge || window.MATHEXAM_BRIDGE_OFF || self !== top ||
      /trainer-board/.test(location.pathname) || window.MathExamBookEdition ||
      ['board','teacher','exam','clean','room','c','embed','demo','print','learning','groupLesson','mode','challenge','embedded','homework','token','invite','projector','g7-board','private','wl'].some(k => params.has(k))) return;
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
  // No grades or written arguments leave this browser. A record describes one
  // attempt. Evidence for the answer is independent of the proof review.
  const ledgerKey = 'mathexam.ledger.v1';
  const host = document.currentScript?.dataset.engine || location.pathname.replace(/\/index\.html$/, '/');
  const paused = () => !!window.MATHEXAM_BRIDGE_OFF || window.self !== window.top ||
    !!window.MathExamLearning?.managed || !!window.OgeCourseSharedMode ||
    !!window.MathExamBookEdition || !!window.EgeClassroom?.active;
  const ledger = () => {
    try {
      const list = JSON.parse(localStorage.getItem(ledgerKey));
      if (Array.isArray(list)) return list.filter(x=>x && typeof x.id==='string');
    } catch {}
    return [];
  };
  function mark(id, event, options={}) {
    if (paused() || typeof id!=='string' || !id || id.length>300) return;
    const list = ledger();
    const prev = list.find(x=>x.id===id);
    const row = event==='new' ? {id} : {...prev,id};
    if (event==='neutral') {
      row.error=true;
      delete row.answer;
      delete row.proof;
    }
    if (event==='help' || options.assisted) row.assisted=true;
    if (options.corrected) row.error=true;
    if (event==='correct') {
      row.answer='correct';
      if (options.proof) row.proof='proof_pending';
    }
    row.method=row.assisted?'assisted':row.error && row.answer==='correct'?'self_fixed':'clean';
    row.status=row.proof || (!row.assisted && row.answer!=='correct' ? 'in_progress' : row.method);
    try { localStorage.setItem(ledgerKey,JSON.stringify([row,...list.filter(x=>x.id!==id).slice(0,199)])); }
    catch { /* Native progress and controls remain available. */ }
    return row;
  }
  function stack() {
    const saved=read(key);
    return Array.isArray(saved) ? saved.filter(r=>r && typeof r.path==='string') : [];
  }
  function push(id, path, draft) {
    if (paused() || !/^\/(?!\/)[a-zA-Z0-9./_-]+(?:#[a-zA-Z0-9=/_-]+)?$/.test(path)) return false;
    const rest=stack().filter(r=>r.id!==id);
    return write(key,[{id,path,draft},...rest.slice(0,11)]);
  }
  function take(id, path) {
    if (paused()) return;
    const rows=stack(), entry=rows.find(r=>r.id===id && r.path===path);
    if (!entry) return;
    write(key, rows.filter(r=>r!==entry));
    return entry.draft;
  }
  window.MathExamBridge=Object.freeze({mark,push,take,read:id=>ledger().find(r=>r.id===id)});

  // The fraction trainer owns its generated condition, current step and
  // guidance. Keep a separate tab-only fallback for a detour to a prerequisite.
  if (host==='/trainers/oge-task6-fractions.html' && !(typeof task6Lesson!=='undefined' && task6Lesson)) {
    const problem=()=>typeof order!=='undefined' && typeof pos!=='undefined' && Number.isInteger(order[pos]) ? order[pos] : null;
    const afterDetour=() => {
      const n=problem();
      if (paused() || n===null) return;
      const row=take('oge6:'+n,host);
      if (!row || row.prompt!==TASKS[n].html || row.mode!==TASKS[n].mode) return;
      const field=document.getElementById('ans');
      if (field && !field.disabled && !field.value && row.answer) {
        field.value=row.answer;
        field.dispatchEvent(new Event('input',{bubbles:true}));
      }
      mark('oge6:'+n,'help');
    };
    afterDetour();
    window.addEventListener('pageshow',afterDetour);
    document.addEventListener('click',e=>{
      const n=problem();
      if (paused() || n===null || typeof task6Lesson!=='undefined' && task6Lesson) return;
      const id='oge6:'+n;
      const link=e.target.closest('a[href]');
      if (link && /^\/trainers\/oge-basics\/fraction-(meaning|common-denominator)\.html$/.test(link.pathname)) {
        mark(id,'help');
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          push(id,host,{prompt:TASKS[n].html,mode:TASKS[n].mode,
            answer:document.getElementById('ans')?.value.slice(0,128)||'',
            step:document.getElementById('stepAnswer')?.value.slice(0,128)||''});
        }
      }
      if(e.target.closest('#reveal,#hintToggle[aria-expanded="false"]')) mark(id,'help');
      if(e.target.closest('#restart,#again')) {
        for(const k of order) mark('oge6:'+k,'new');
      }
    },true);
    const verdict=()=>{
      const n=problem();
      if (paused() || n===null || typeof currentRecord!=='function') return;
      const rec=currentRecord();
      const assisted=rec.status==='supported' || (typeof guidedTasks!=='undefined' && guidedTasks.has(n));
      if (['solved-first','solved-retry','supported'].includes(rec.status)) {
        mark('oge6:'+n,'correct',{assisted,corrected:rec.status==='solved-retry'});
      } else if (rec.wrongAttempts>0) mark('oge6:'+n,'neutral',{assisted});
    };
    document.addEventListener('click',e=>{if(e.target.closest('#check'))verdict()});
    document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='ans')verdict()});
  }

  if (host==='/trainers/oge-task15-triangles.html') {
    const task=()=>document.querySelector('#taskText');
    // Native trainer generates a new triangle on each load. The second tab
    // keeps this exact diagram, numbers, working and cursor alive in the first.
    function connectProof(){
      const question=task(), hostEl=document.querySelector('#after');
      if (paused() || !question || !hostEl || document.querySelector('[data-mx-proof-route]')) return;
      const link=document.createElement('a');
      link.dataset.mxProofRoute='24';
      link.href=new URL('/trainers/oge-task24-proofs.html?from=triangle15',
        location.protocol==='file:'?'https://mathexam.space':location.origin).href;
      link.textContent='К доказательству №24 · в новой вкладке';
      link.target='_blank';
      link.rel='noopener';
      link.style.cssText='display:inline-block;padding:.8rem 0;line-height:1.45;overflow-wrap:anywhere';
      hostEl.after(link);
    }
    connectProof();
    const main=document.body;
    new MutationObserver(connectProof).observe(main,{subtree:true,childList:true});
    document.addEventListener('click',e=>{
      if(paused()||!task())return;
      const input=document.getElementById('ans');
      const id='oge15:'+task().textContent.trim().slice(0,220);
      if(e.target.closest('#ladBtn') && input?.disabled) mark(id,'help');
      const feedback=document.getElementById('fb')?.classList;
      if(e.target.closest('#check') && feedback?.contains('show')) {
        if (input?.disabled) mark(id,'correct');
        else if (feedback.contains('diag')) mark(id,'help');
        else if (feedback.contains('bad')) mark(id,'neutral');
      }
    });
  }
  if (host==='/trainers/oge-task24-proofs.html') {
    if (params.get('from')==='triangle15') {
      const note=document.createElement('p');
      note.textContent='№15 остаётся в первой вкладке. Сформулируй, почему теорема применима, и сверь обоснование с учителем.';
      document.querySelector('nav.oge-wayfinding')?.after(note);
    }
    document.addEventListener('click',e=>{
      const control=e.target.closest('button');
      if(!control || typeof ST==='undefined' || !ST) return;
      const n=ST.queue?.[ST.qi];
      if(n==null || ST.mode==='exam')return;
      const id='oge24:'+n;
      queueMicrotask(()=>{
        if(ST.solvedNow && ST.queue?.[ST.qi]===n)
          mark(id,'correct',{proof:true,assisted:typeof selfSolved==='function' && !selfSolved(ST)});
      });
      if(['surrender()','useHint()','hintPlace()'].includes(control.getAttribute('onclick')))mark(id,'help');
    },true);
  }

  if (host==='/ege-profil/part-two/') {
    document.addEventListener('click',e=>{
      if(location.hash==='#work19/more/H12' &&
         e.target.closest('[data-b="hint"],[data-b="sample"],[data-b="model"]')) mark('work19:more/H12','help');
    });
    document.addEventListener('submit',e=>{
      if(e.target.querySelector('[data-vector]') && location.hash==='#work19/more/H12') {
        const result=document.querySelector('[data-result]');
        if(result?.classList.contains('ok'))mark('work19:more/H12','correct',{proof:true});
      }
    });
  }
  // Remember only a safe course URL, never duplicate a native written draft.
  if (location.protocol!=='file:' && ['/ege-profil/start/','/ege-profil/part-two/'].includes(host)) {
    document.addEventListener('input',e=>{
      if (paused() || !e.target.matches('input:not([type=search]),textarea') ||
          !e.target.closest('main,dialog') || e.target.closest('[data-trainer-download]')) return;
      const practice=params.get('practice');
      if (practice && /^[NP]\d{2}$/.test(practice)) {
        remember(host+'index.html?practice='+practice,'Профиль · '+practice);
      } else if (/^#(?:task|lesson|work19|calm|fipi)\/[a-zA-Z0-9/_-]{1,110}$/.test(location.hash)) {
        const heading=document.querySelector('main h1')?.textContent.trim().slice(0,62);
        remember(host+'index.html'+location.hash,'Профиль · '+(heading||'Задача'));
      }
    });
  }
  const scope = document.querySelector('main.mx-start[data-exam-start]')?.dataset.examStart;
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
