/* Local summary. A transfer adds self-reported marks, never graded exam attempts.
   No identity, messages, URLs, dates, answers or arbitrary strings in the code. */
(() => {
  'use strict';
  const key = {
    plan:'mathExam.schoolJourney.selection.v1',
    results:'mathexam.praktika.v1.results', last:'mathexam.praktika.v1.last',
    seen:'mathexam.praktika.v1.seen.', profile:'ege_prof_map_v1',
    series:'mathexam.localProgress.signed.v1'
  };
  const path = location.pathname.replace(/index\.html$/, '');
  if (path !== '/progress/' && path !== '/trainers/negative-numbers-line.html') return;
  if (window.MathExamLocalProgressLoaded) return;
  window.MathExamLocalProgressLoaded = true;
  const page = document.getElementById('mx-progress');
  const params = new URLSearchParams(location.search);
  if (window.self !== window.top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
    window.MathExamLearning?.managed || window.OgeCourseSharedMode || document.body.dataset.profileBoard ||
    ['wl','board','learning','embed','embedded','groupLesson','room','projector','teacher','exam','print','offline',
      'preview','selftest','clean','challenge','practice','mode'].some(name => params.has(name))) {
    if (page) document.getElementById('mx-p-note').textContent = 'Личные результаты доступны только в обычном режиме на сайте.';
    return;
  }
  const counters = ['solo','corrected','assisted','shown','skipped','errors'];
  const bounded = (v, max=1000000) => Number.isInteger(v) && v >= 0 && v <= max;
  const validSeries = s => Array.isArray(s) && s.length === counters.length &&
    s.every(x => bounded(x)) && s.slice(0,5).reduce((a,b) => a+b,0) === 4;
  if (!page) {
    document.addEventListener('mx:series', event => {
      const row = counters.map(name => event.detail?.[name]);
      if (event.detail?.size !== 4 || !validSeries(row)) return;
      try { localStorage.setItem(key.series,JSON.stringify(row)); } catch (_) { /* The trainer still works. */ }
    });
    return;
  }

  const el = id => document.getElementById('mx-p-' + id);
  const journey = window.MathExamSchoolJourney;
  if (!journey?.goals || !journey?.nodes || !Array.isArray(window.practiceCatalog)) {
    el('note').textContent = 'Не удалось загрузить список тем. Обновите страницу, когда появится связь.';
    return;
  }
  const tasks = new Map();
  for (const route of window.practiceCatalog) for (const skill of route.skills) {
    skill.keys.forEach((id,n) => tasks.set(id, {title:route.title, task:n < 10, skill:skill.id}));
  }
  const ids = [...tasks.keys()].sort();
  const goals = journey.goals.map(g => g.id).sort();
  const nodes = journey.nodes.map(n => n.id).sort();
  const stages = Array.from({length:14},(_,i) => (13 + Math.floor(i/2)) + '-' + (1 + i%2));
  const topics = ['base', ...Array.from({length:25},(_,i) => 'n' + (i+1))];
  const plain = obj => obj && typeof obj === 'object' && !Array.isArray(obj);
  const count = (rows, test) => rows.filter(test).length;
  const progress = (s, status) => count([...s.marks.values()], x => x === status);
  const stageCount = s => count(stages, (_,i) => s.stages & (1 << i));
  let storageOK = true;
  function read(k) {
    try {
      const value = localStorage.getItem(k);
      return value === null ? null : JSON.parse(value);
    } catch (_) { storageOK=false; return null; }
  }
  function snapshot() {
    storageOK = true;
    const plan = read(key.plan);
    const raw = read(key.results);
    const checks = read(key.profile);
    const rows = plain(raw) ? raw : {};
    const marks = new Map();
    const temp = 'mathexam.praktika.v1.temporary.';
    // A temporary copy in Practicum is more recent than persistent data.
    // Don't import over it or let the student export an outdated record.
    try {
      for (let i=0; i<sessionStorage.length; i++) {
        if (sessionStorage.key(i)?.startsWith(temp)) storageOK=false;
      }
      for (let i=0; i<localStorage.length; i++) {
        const name = localStorage.key(i);
        if (name?.startsWith(key.seen) && read(name) === true) {
          const id=name.slice(key.seen.length);
          if (tasks.get(id)?.task) marks.set(id,'seen');
        }
      }
    } catch (_) { storageOK=false; }
    for (const [id, value] of Object.entries(rows)) {
      if (tasks.get(id)?.task && ['ok','retry'].includes(value)) marks.set(id,value);
    }
    const last = ids.indexOf(read(key.last));
    if ((raw !== null && !plain(raw)) || (checks !== null && !Array.isArray(checks))) storageOK=false;
    const goal = goals.indexOf(plan?.goal), node = nodes.indexOf(plan?.node);
    const selected = goal >= 0 && node >= 0 ? goal*nodes.length+node+1 : 0;
    const flags = stages.reduce((acc,id,i) => acc + (Array.isArray(checks) && checks.includes(id) ? 1 << i : 0),0);
    const oge = Object.values(read('mathexam.skillLab.v1') || {}).filter(plain);
    const base = Object.values(read('mathexam_ege_baza_progress_v2') || {}).filter(r =>
      plain(r) && Number.isInteger(r.pos) && r.pos >= 1 && r.pos <= 21);
    const topic = topics.indexOf(read('mathexam.skillLab.session.v2')?.topic)+1;
    const summary = [count(oge,r=>r.independent>0),count(oge,r=>r.helped>0),
      ...['solved_independent','solved_with_hint','needs_review'].map(status=>count(base,r=>r.status===status))];
    const series = read(key.series);
    return {selected, last:last+1, stages:flags, marks, topic, summary, series:validSeries(series) ? series : []};
  }

  // The compact wire format uses sorted, known IDs. A changed dictionary is
  // rejected before applying a single mark. The checksum detects copying errors.
  const checksum = bytes => bytes.reduce((a,b)=>Math.imul(a^b,16777619)>>>0,2166136261);
  const dictionary = checksum(new TextEncoder().encode([goals,nodes,ids].flat().join('|')));
  const kinds = ['seen','retry','ok'];
  function encode(s) {
    const bytes=[];
    const put = n => {
      while (n >= 128) { bytes.push((n & 127) | 128); n >>>= 7; }
      bytes.push(n);
    };
    put(dictionary);
    [s.selected,s.last,s.stages,s.topic,...s.summary,s.series.length,...s.series].forEach(put);
    let start=0;
    ids.forEach((id,i) => {
      if (!s.marks.has(id)) return;
      put((i-start)*3 + kinds.indexOf(s.marks.get(id)));
      start=i+1;
    });
    const check=checksum(bytes);
    bytes.push(check & 255,(check >>> 8) & 255);
    return 'MX1-'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  }
  function decode(raw) {
    const token = raw.replace(/\s/g,'');
    const invalid = () => { throw Error('code'); };
    if (!/^MX1-[A-Za-z0-9_-]{16,9000}$/.test(token)) invalid();
    const bytes=Array.from(atob(token.slice(4).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
    const tail=bytes.splice(-2);
    if ((checksum(bytes)&65535)!==(tail[0]+(tail[1]<<8))) invalid();
    let pos=0;
    function take(max=1000000) {
      let n=0;
      for (let i=0;i<5 && pos<bytes.length;i++) {
        const digit=bytes[pos++];
        n+=(digit&127)*128**i;
        if (digit<128 && bounded(n,max)) return n;
        if (n>max) invalid();
      }
      invalid();
    }
    if (take(4294967295)!==dictionary) throw Error('dictionary');
    const s={selected:take(nodes.length*goals.length),last:take(ids.length),stages:take((1<<14)-1),
      topic:take(topics.length),summary:Array.from({length:5},()=>take()),marks:new Map()};
    s.series=Array.from({length:take(6)},()=>take());
    if (s.series.length && !validSeries(s.series)) invalid();
    let next=0;
    while (pos<bytes.length) {
      const value=take(ids.length*3);
      const i=next+Math.floor(value/3);
      if (!tasks.get(ids[i])?.task) invalid();
      s.marks.set(ids[i],kinds[value%3]);
      next=i+1;
    }
    if (encode(s)!==token) invalid();
    return s;
  }

  const asPlan = selected => ({goal:goals[Math.floor((selected-1)/nodes.length)],node:nodes[(selected-1)%nodes.length]});
  // Restore the current exercise's public detour and set. The draft itself
  // belongs to Practicum and never leaves its original storage key.
  function resumeTask(id) {
    const q = new URLSearchParams({task:id});
    const context = read('mathexam.praktika.v1.lastContext');
    if (context?.key === id) {
      const same = k => tasks.get(k)?.task && tasks.get(k).skill===tasks.get(id).skill;
      if (same(context.from) && context.from!==id) {
        q.set('from',context.from);
        if (same(context.origin) && context.origin!==id && context.origin!==context.from) q.set('origin',context.origin);
      }
      if (typeof context.set==='string' && context.set.length<=640) {
        const group=[...new Set(context.set.split(','))];
        if (group.length<=10 && group.every(same)) q.set('set',group.join(','));
      }
    }
    return '/praktika/?'+q;
  }

  function render(box,s,preview=false) {
    box.replaceChildren();
    function card(title, text, label, href) {
      const block=document.createElement('article');
      for (const [tag,copy] of [['h3',title],['p',text]]) {
        const item=document.createElement(tag);
        item.textContent=copy;
        block.append(item);
      }
      box.append(block);
      if (preview || !href) return block;
      const a=document.createElement('a');
      a.href=href;
      a.textContent=label;
      block.append(a);
      return block;
    }
    const last=ids[s.last-1];
    const retry=[...s.marks.keys()].find(id => s.marks.get(id)==='retry');
    const done=progress(s,'ok'), repeat=progress(s,'retry'), seen=progress(s,'seen');
    const practice=card('Практикум', 'По самооценке самостоятельно — '+done+'. Повторить — '+repeat+'. Знакомых без оценки — '+seen+'.'+
      (last?' Последняя тема — «'+tasks.get(last).title+'».':''),
      last?'Вернуться к заданию':'Открыть Практикум',last && !preview?resumeTask(last):'/praktika/');
    if (!preview && retry && retry!==last) {
      const a=document.createElement('a');
      a.href='/praktika/?task='+encodeURIComponent(retry);
      a.textContent='Повторить · '+tasks.get(retry).title;
      practice.append(a);
    }
    const plan=asPlan(s.selected);
    card('Мой маршрут',s.selected?journey.goal(plan.goal).title+'. Сейчас — «'+journey.find(plan.node).title+'».':'Выберите цель и тему. Их можно будет продолжить здесь.',
      s.selected?'Вернуться к плану':'Составить план','/#learning-journey');
    if (s.series.length) {
      const [solo,corrected,assisted,shown,skipped,errors]=s.series;
      card('Отрицательные числа','Последние 4 задачи. Сразу — '+solo+', после исправления — '+corrected+', с помощью — '+assisted+
        ', с разбором — '+shown+', пропущено — '+skipped+'. Ошибок — '+errors+'.','К числовой прямой','/trainers/negative-numbers-line.html');
    }
    const [independent,helped,solo,assisted,review]=s.summary;
    const topic=topics[s.topic-1];
    if (topic || independent || helped) card('ОГЭ · тренировка навыков',
      'Задач с самостоятельным решением — '+independent+', с помощью — '+helped+'. В разных попытках одна задача может попасть в обе группы.',
      topic?'Последняя тема · '+(topic==='base'?'основы':'№ '+topic.slice(1)):'Открыть задания',
      '/oge/skills/'+(topic?'?topic='+topic:''));
    if (solo || assisted || review) card('ЕГЭ база · дополнительные попытки',
      'Самостоятельно — '+solo+', с помощью — '+assisted+', повторить — '+review+'. Остальные результаты и резервные копии доступны в курсе.',
      'К результатам курса','/ege-baza/#progress');
    if (s.stages) card('ЕГЭ профиль · мой план','Отмечено шагов — '+stageCount(s)+' из 14. Галочки отражают самооценку по заданиям № 13–19.',
      'К плану подготовки','/ege-profil/#part-two-map');
  }

  function merge(s) {
    const here=snapshot();
    if (!storageOK) throw Error('storage');
    const changes=[];
    const add=(k,v)=>changes.push([k,JSON.stringify(v)]);
    if (s.selected && localStorage.getItem(key.plan)===null) add(key.plan,asPlan(s.selected));
    if (s.last && localStorage.getItem(key.last)===null) add(key.last,ids[s.last-1]);
    const rows=read(key.results) || {};
    let changed=false;
    for (const [id,status] of s.marks) {
      // Never award an independent mark over local help or a local draft.
      if (here.marks.has(id) || Object.hasOwn(rows,id)) continue;
      if (status==='seen' || (status==='ok' && read('mathexam.praktika.v1.draft.'+id))) add(key.seen+id,true);
      else { rows[id]=status; changed=true; }
    }
    if (changed) add(key.results,rows);
    if (s.stages & ~here.stages) add(key.profile,[...new Set([...(read(key.profile) || []),...stages.filter((id,i)=>s.stages&(1<<i))])]);
    if (!storageOK) throw Error('storage');
    // Every write is additive and idempotent. Retry safely after a quota error.
    for (const [k,v] of changes) localStorage.setItem(k,v);
    return changes.length;
  }

  let candidate=null;
  function dismiss() {
    candidate=null;
    el('preview').hidden=true;
    el('incoming').replaceChildren();
    el('status').textContent='';
  }
  function refresh() {
    const local=snapshot();
    render(el('results'),local);
    el('note').textContent=storageOK?'':'Часть записей временная или недоступна. Проверьте настройки браузера и сохранения Практикума. Перенос из этого браузера приостановлен.';
    document.getElementById('mx-transfer').hidden=false;
    el('apply').disabled=!storageOK;
    el('export').hidden=!storageOK;
    const hasContent=local.selected || local.last || local.stages || local.marks.size || local.topic || local.summary.some(Boolean) || local.series.length;
    el('code').value=hasContent && storageOK ? encode(local):'';
    el('copy').disabled=!el('code').value;
    el('copied').textContent=hasContent?'':'Когда появится первая отметка или выбор темы, здесь будет код.';
  }
  el('copy').onclick=async () => {
    const code=el('code');
    try {
      await navigator.clipboard.writeText(code.value);
      el('copied').textContent='Код скопирован.';
    } catch (_) {
      code.focus();code.select();
      el('copied').textContent='Код выделен. Выберите «Копировать» на устройстве.';
    }
  };
  el('input').oninput=dismiss;
  el('cancel').onclick=()=>{dismiss(); el('input').value='';el('input').focus();};
  el('check').onclick=()=>{
    dismiss();
    try {
      candidate=decode(el('input').value);
      render(el('incoming'),candidate,true);
      el('preview').hidden=false;
      el('status').textContent='Сводка готова. Отметки на этом устройстве пока не изменились.';
    } catch (error) {
      el('status').textContent=error.message==='dictionary'?'Список заданий изменился. Получите новый код на первом устройстве.':'Проверьте, полностью ли скопирован код, начиная с MX1-.';
    }
  };
  el('apply').onclick=()=>{
    if (!candidate || !storageOK) return;
    try {
      if (encode(candidate)!==el('input').value.replace(/\s/g,'')) { dismiss();return; }
      const changes=merge(candidate);
      dismiss();refresh();el('input').value='';
      el('status').textContent=changes?'Новые отметки добавлены. Свои результаты можно посмотреть выше.':'Новых отметок для добавления нет. Местные результаты сохранены.';
    } catch (_) {
      refresh();
      el('status').textContent='Не все отметки удалось добавить. Проверьте доступ к хранилищу и повторите перенос.';
    }
  };
  window.addEventListener('storage',()=>{dismiss();refresh();});
  window.addEventListener('pageshow',e=>{ if (e.persisted) { dismiss();refresh(); } });
  refresh();
})();
