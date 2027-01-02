// One tab, one set of drafts. Never read or award exam points here.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (window.MathExamBridge || window.MATHEXAM_BRIDGE_OFF || self !== top ||
      /trainer-board/.test(location.pathname) || window.MathExamBookEdition ||
      ['board','teacher','exam','clean','room','c','embed','demo','print','learning','groupLesson','mode','challenge','embedded','homework','token','invite','projector','g7-board','private','wl'].some(k => params.has(k))) return;
  const key = 'mathexam.return.v1';
  const $ = id => document.getElementById(id);
  const offline=location.protocol==='file:' || !!document.currentScript?.dataset.engine;
  const printStyle=document.createElement('style');
  printStyle.textContent='@media print { [data-bridge-ui] { display: none !important; } }';
  document.head.append(printStyle);
  // A standalone file must never reuse another file's tab or durable journal.
  // A foreign window name belongs to its owner. Never parse or overwrite it.
  const prefix='MathExam/v3/';
  function fallback(k,v) {
    if(!offline)return;
    try {
      if(window.name && !window.name.startsWith(prefix))return;
      const data=window.name?JSON.parse(window.name.slice(prefix.length)):{};
      const state=data.path===location.pathname?data:{path:location.pathname};
      if(v===undefined)return state[k];
      state[k]=v;
      window.name=prefix+JSON.stringify(state);
      return true;
    }catch{return false;}
  }
  const memory = new Map(), blocked = new Set();
  const read = k => {
    try {
      const item=JSON.parse(sessionStorage.getItem(k));
      if(!offline)return item;
      if(item?.path===location.pathname)return item.rows;
    }catch{}
    return fallback(k)??memory.get(k)??null;
  };
  const write = (k, v) => {
    if (window.MATHEXAM_BRIDGE_OFF) return false;
    if(offline)memory.set(k,v);
    try {
      sessionStorage.setItem(k,JSON.stringify(offline?{path:location.pathname,rows:v}:v));
      return true;
    } catch { return !!fallback(k,v); }
  };
  function remember(path, label) {
    const recent = read(key);
    const list = Array.isArray(recent) ? recent.filter(r => r?.id || r?.path !== path) : [];
    return write(key, [{path, label}, ...list.slice(0, 191)]);
  }
  // No grades or written arguments leave this browser. A record describes one
  // attempt. Evidence for the answer is independent of the proof review.
  const ledgerKey = 'mathexam.ledger.v1';
  const host = document.currentScript?.dataset.engine || location.pathname.replace(/\/index\.html$/, '/');
  const paused = () => !!window.MATHEXAM_BRIDGE_OFF || window.self !== window.top ||
    !!window.MathExamLearning?.managed || !!window.OgeCourseSharedMode ||
    !!window.MathExamBookEdition || !!window.EgeClassroom?.active;
  function ledger() {
    if(offline){
      const rows=read(ledgerKey);
      return Array.isArray(rows)?rows.filter(x=>typeof x?.id==='string'):[];
    }
    if (!blocked.has(ledgerKey)) try {
      const raw = localStorage.getItem(ledgerKey);
      const list = raw===null ? [] : JSON.parse(raw);
      if (!Array.isArray(list)) throw Error('Unknown local journal');
      memory.set(ledgerKey,list.filter(x=>x && typeof x.id==='string'));
    } catch { blocked.add(ledgerKey); }
    return memory.get(ledgerKey)||[];
  }
  function mark(id, event, options={}) {
    if (paused() || typeof id!=='string' || !id || id.length>300 ||
        !['new','neutral','help','correct','hint','step','support','explanation'].includes(event)) return;
    const list = ledger();
    const prev = list.find(x=>x.id===id);
    const series = id.split(':')[0];
    const previous = list.find(x=>x.series===series);
    // Only the host can open a new attempt. Reading an explanation after
    // solving cannot erase an earned result or validate a written proof.
    if (event!=='new' && prev?.answer==='correct') return {...prev};
    const row = event==='new' ? {id} : {...prev,id};
    if (event==='neutral' || options.corrected) row.error=true;
    if (event!=='new' && !['neutral','correct'].includes(event)) {
      row.assisted=true;
      row.help=[...new Set([...(Array.isArray(row.help)?row.help:[]),event])];
    }
    if (options.assisted) row.assisted=true;
    if (event==='correct') {
      if(/^(?:profile:written:|ege:19:|oge2[0-5]:row:|oge24:|work19:)/.test(id))options={...options,proof:true};
      row.answer='correct';
      if (options.proof) row.proof='proof_pending';
    }
    row.method=row.assisted?'assisted':row.error && row.answer==='correct'?'self_fixed':'clean';
    row.status=row.proof || (!row.assisted && row.answer!=='correct' ? 'in_progress' : row.method);
    row.series=series;
    // A neutral miss cannot end an independent run. Written results never
    // advance it, even when the host accepts the final number.
    row.streak=row.assisted ? 0 : (previous?.streak||0) +
      (row.answer==='correct' && !row.proof ? 1 : 0);
    const rows=[row,...list.filter(x=>x.id!==id).slice(0,1199)];
    memory.set(ledgerKey,rows);
    if(offline)write(ledgerKey,rows);
    else if (!blocked.has(ledgerKey)) try { localStorage.setItem(ledgerKey,JSON.stringify(rows)); }
    catch { blocked.add(ledgerKey); }
    return {...row};
  }
  // Only private practice sheets need a durable copy on a new visit.
  // Do not persist the tab's general navigation history or temporary dialogs.
  const sheet=path=>!offline && path.startsWith('/trainers/oge-1-5-trainers/');
  function sheets(){
    try{
      const list=JSON.parse(localStorage.getItem(key));
      return Array.isArray(list)?list.filter(r=>typeof r?.path==='string'&&sheet(r.path)):[];
    }catch{return [];}
  }
  function storeSheet(id,path,draft){
    if(!sheet(path))return;
    const rows=sheets().filter(r=>r.id!==id||r.path!==path);
    if(draft)rows.unshift({id,path,draft});
    try{localStorage.setItem(key,JSON.stringify(rows.slice(0,100)));}catch{}
  }
  function stack() {
    const saved=read(key);
    return Array.isArray(saved) ? saved.filter(r=>r && typeof r.path==='string') : [];
  }
  function push(id, path, draft) {
    if (paused() || !/^\/(?!\/)[a-zA-Z0-9./_-]+(?:#[a-zA-Z0-9=/_-]+)?$/.test(path)) return false;
    if (!id || typeof id!=='string' || id.length>192) return false;
    try { if (JSON.stringify(draft).length>64000) return false; } catch { return false; }
    if(sheet(path)&&!id.startsWith('oge:row:'))storeSheet(id,path,draft);
    const rest=stack().filter(r=>r.id!==id||r.path!==path);
    return write(key,[{id,path,draft},...rest.slice(0,191)]);
  }
  function take(id, path) {
    if (paused()) return;
    const rows=stack(), entry=rows.find(r=>r.id===id && r.path===path);
    if (!entry) return;
    write(key, rows.filter(r=>r!==entry));
    return entry.draft;
  }
  const peek=(id,path)=>paused()?undefined:(stack().find(r=>r.id===id&&r.path===path)||
    (sheet(path)&&sheets().find(r=>r.id===id&&r.path===path)))?.draft;
  const latest=(prefix,path)=>paused()?undefined:stack().find(r=>r.path===path&&r.id?.startsWith(prefix))?.draft;
  addEventListener('pagehide',()=>{
    if(paused()||!sheet(host))return;
    for(const row of stack())if(row.path===host&&row.id?.startsWith('oge:row:'))storeSheet(row.id,host,row.draft);
  });
  window.MathExamBridge=Object.freeze({mark,push,take,peek,latest,enabled:()=>!paused(),
    read:id=>paused()?undefined:ledger().find(r=>r.id===id)});

  // The fraction trainer owns its generated condition, current step and
  // guidance. Keep a separate tab-only fallback for a detour to a prerequisite.
  if (paused()) return;
  if (host==='/trainers/oge-task6-fractions.html' && !(typeof task6Lesson!=='undefined' && task6Lesson)) {
    const problem=()=>typeof order!=='undefined' && typeof pos!=='undefined' && Number.isInteger(order[pos]) ? order[pos] : null;
    const bookmark = 'oge:6:row';
    function capture() {
      if (paused() || answeredCur) return;
      const h = hintSessions[problem()];
      const i = h?.index;
      push(bookmark,host, {
        task:problem(), question:TASKS[problem()].html, field:$('ans').value.slice(0,128),
        step:i, open:h?.open, prompt:h?.plan.steps[i]?.prompt,
        draft:$('stepAnswer')?.value.slice(0,128)
      });
    }
    // The native return restores the full hint (including experiments).
    // This fallback covers F5 on the same row without replacing a live hint.
    const row = problem()===null ? null : peek(bookmark,host);
    if (row && row.task === problem() && row.question === TASKS[problem()].html &&
        row.field === $('ans')?.value && row.open && !hintSessions[problem()]?.open &&
        Number.isInteger(row.step) && row.step >= 0 && typeof row.draft === 'string' &&
        !currentRecord().status && guidedTasks.has(problem())) {
      const h = hintSession();
      if (row.step < h.plan.steps.length && row.prompt === h.plan.steps[row.step].prompt) {
        h.index = row.step;
        hintStepState().draft = row.draft.slice(0,128);
        $('hintToggle').click();
      }
    }
    document.addEventListener('input', e => {
      if (['ans','stepAnswer'].includes(e.target.id)) capture();
    });
    document.addEventListener('click',e=>{
      if (e.target.closest('#restart,#again,#chips .chip:not(.on),#reveal')) take(bookmark,host);
      if (['hintToggle','stepCheck'].includes(e.target.id)) capture();
    });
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
        mark(id,'support');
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
        take(bookmark,host);
        mark('oge6:'+n,'correct',{assisted,corrected:rec.status==='solved-retry'});
      } else if (rec.wrongAttempts>0) {
        const input=document.getElementById('ans');
        if(!input || !input.hasAttribute('aria-invalid')) return;
        const v=parseInput(input.value);
        if(!v.ok)return;
        mark('oge6:'+n,assisted?'explanation':'neutral',{assisted});
      }
    };
    document.addEventListener('click',e=>{if(e.target.closest('#check'))verdict()});
    document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='ans')verdict()});
  }

  // The fixed pair is entered only by its own link. A normal QR or a lesson
  // on the teacher's board keeps the original selection and layout.
  function panel(parent, label, href, action) {
    const area = document.createElement('section');
    area.dataset.bridgeUi='1';
    area.className = 'noprint';
    area.style.cssText = 'margin:1rem auto;max-width:44rem;padding:1rem;background:#eef8f6;color:#163345;border-radius:12px';
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    link.style.cssText = 'color:#075f62;display:inline-block;padding:12px 0;font-weight:650';
    if (action) link.addEventListener('click', action);
    area.append(link);
    parent.after(area);
    return area;
  }
  const route=params.get('route'), online=location.protocol!=='file:';
  const bank = window.__oge15;
  if (bank && !bank.boardMode && typeof bank.debug === 'function') {
    const pair = online && ['bisector','bisector-return'].includes(route);
    const draft = 'oge:15:bisIso';
    if (pair && bank.SUBS.bisIso) {
      bank.trainWith('bisIso', {...bank.SUBS.bisIso.proto});
      const field = $('ans'), problem = bank.debug().tr.t.text;
      const prior = peek(draft,host);
      if (prior?.problem === problem && typeof prior.value === 'string') field.value = prior.value.slice(0,128);
      const save = () => push(draft,host, {problem,value:field.value.slice(0,128)});
      field.addEventListener('input',save);
      panel($('main'),'№24 · Докажи, что в фигуре есть равные отрезки →',
        '/trainers/oge-task24-proofs.html?route=bisector',save);
    }
  }
  if (host==='/trainers/oge-task15-triangles.html') {
    const task=()=>document.querySelector('#taskText');
    // Native trainer generates a new triangle on each load. The second tab
    // keeps this exact diagram, numbers, working and cursor alive in the first.
    function connectProof(){
      const question=task(), hostEl=document.querySelector('#after');
      if (paused() || route?.startsWith('bisector') || !question || !hostEl || document.querySelector('[data-mx-proof-route]')) return;
      const link=document.createElement('a');
      link.dataset.bridgeUi='1';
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
    let before;
    document.addEventListener('click',e=>{
      if(paused()||!e.target.closest('#check'))return;
      const tr=bank?.debug().tr;
      if(tr)before={tr,hinted:tr.hinted,count:tr.feedbackCount||0};
    },true);
    document.addEventListener('click',e=>{
      if(paused()||!task())return;
      const input=document.getElementById('ans');
      const tr=bank?.debug().tr;
      if(!tr)return;
      // Native #15 attributes its unsolicited diagnostic to a hint. The
      // independent row adapter suppresses it before paint.
      if(e.target.closest('#check')&&before?.tr===tr && !before.hinted &&
         tr.feedbackCount>before.count && document.querySelector('[data-mx-row]') &&
         $('fb')?.classList.contains('diag')){
        tr.hinted=false;
        tr.feedbackCount=before.count;
      }
      const id='oge15:'+tr.t.variantId+':'+JSON.stringify(tr.t.p);
      if(tr.shown)mark(id,'step');
      else if(tr.done)mark(id,'correct',{assisted:!!tr.hinted,corrected:!!tr.missed});
      else if(tr.hinted)mark(id,'explanation');
      if(e.target.closest('#ladBtn') && input?.disabled) mark(id,'help');
      const feedback=document.getElementById('fb')?.classList;
      if(e.target.closest('#check') && feedback?.contains('show')) {
        if (input?.disabled) mark(id,'correct');
        else if (feedback.contains('diag')) mark(id,tr.hinted?'help':'neutral');
        else if (feedback.contains('bad')) mark(id,'neutral');
      }
    });
  }
  if (host==='/trainers/oge-task24-proofs.html') {
    const pair = online && route === 'bisector';
    if (pair) {
      startStudy('t3');
      const area = panel($('view'),'← Вернуться к своей записи в №15',
        '/trainers/oge-task15-triangles.html?route=bisector-return');
      const label = document.createElement('label');
      label.textContent = '№24 · Какие углы равны и почему? Запиши довод до подсказки.';
      const field = document.createElement('textarea');
      field.rows = 3;
      field.maxLength = 3000;
      field.style.cssText = 'display:block;width:100%;box-sizing:border-box;font:inherit;margin-top:8px';
      const key = 'oge:24:t3:proof', old = peek(key,host);
      if (typeof old === 'string') field.value = old.slice(0,3000);
      field.addEventListener('input', () => push(key,host,field.value));
      label.append(field);
      area.prepend(label);
      const help = document.createElement('small');
      help.textContent = 'Обоснование требует сверки. Запись остаётся только в этой вкладке.';
      help.dataset.bridgeUi='1';
      area.append(document.createElement('br'),help);
      const draw = () => { area.hidden = !ST?.queue || curTask()?.id !== 't3' || ST.mode !== 'study'; };
      new MutationObserver(draw).observe($('view'),{childList:true});
    }
    if (params.get('from')==='triangle15') {
      const note=document.createElement('p');
      note.textContent='№15 остаётся в первой вкладке. Сформулируй, почему теорема применима, и сверь обоснование с учителем.';
      document.querySelector('nav.oge-wayfinding')?.after(note);
    }
    document.addEventListener('click',e=>{
      const control=e.target.closest('button');
      if(typeof ST==='undefined' || !ST) return;
      const n=ST.queue?.[ST.qi];
      if(n==null || ST.mode==='exam')return;
      const id='oge24:'+n;
      queueMicrotask(()=>{
        if(ST.solvedNow && !ST.gaveUp && ST.queue?.[ST.qi]===n)
          mark(id,'correct',{proof:true,assisted:typeof selfSolved==='function' && !selfSolved(ST)});
      });
      if(['surrender()','useHint()','hintPlace()'].includes(control?.getAttribute('onclick')))mark(id,'help');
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
  // Extra practice stays inside a requested hint. No new control in an
  // independent problem, offline file, teacher view or framed lesson.
  if (!offline && !paused() && /^https?:$/.test(location.protocol) &&
      (host.startsWith('/trainers/oge-1-5-trainers/') || /^[/]oge[/](?:[1-5]|[7-9]|1[0-4]|2[0-3]|25)-/.test(scope))) {
    const study=document.createElement('script');
    study.src='/assets/oge-study-return.js';
    document.head.append(study);
  }
  const number=host==='/trainers/task19-trainer.html'?19:host==='/trainers/oge13-inequalities-series.html'?13:
    Number(host.match(/^\/trainers\/oge-task(\d+)-/)?.[1]);
  if (!offline && !paused() && (host==='/trainers/oge-written-practice.html' || (number>=7 && number<=25) ||
    (host.startsWith('/trainers/oge-1-5-trainers/') && !document.querySelector('.pv-question')))) {
    const adapter=document.createElement('script');
    adapter.src='/assets/oge-row-return.js';
    adapter.dataset.number=String(number||0);
    document.head.append(adapter);
  }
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
      link.dataset.bridgeUi='1';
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
    const previous = peek(id,scope)||read(draftKey);
    // A draft never moves to a different question at the same URL.
    const prompt = question.textContent;
    const row = previous?.prompt === prompt && typeof previous.text === 'string'
      ? {prompt, text:previous.text.slice(0,3000), help:[1,2].includes(previous.help) ? previous.help : 0}
      : {prompt, text:'', help:0};
    const box = document.createElement('div');
    box.dataset.bridgeUi='1';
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
      const stored = push(id,scope,row);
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
      mark(scope+id,row.help===1?'hint':'step');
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
