(function (root) {
  'use strict';

  const cards = root.ProfilePartTwoTransferCards || [];
  const memory = new Map();
  const memoryOnly = new Set();
  const prefix = 'mathexam.part2.transfer.v1.';
  const hash = id => '#transfer-check/' + id;
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  function read(id) {
    if (memoryOnly.has(id)) return memory.get(id) || {};
    try {
      const saved = JSON.parse(root.localStorage.getItem(prefix + id));
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
    } catch (_) {}
    return memory.get(id) || {};
  }

  function write(id, changes) {
    const next = Object.assign({}, read(id), changes);
    memory.set(id, next);
    try {
      root.localStorage.setItem(prefix + id, JSON.stringify(next));
      memoryOnly.delete(id);
      return true;
    }
    catch (_) { memoryOnly.add(id); return false; }
  }

  function started(id) {
    const r = read(id);
    return Boolean(r.baseDraft || r.changedDraft || r.base || r.submitted || r.revealed);
  }

  function createConnections(lessons, optimal, transfer = root.ProfilePartTwoTransfer) {
    const data = root.ProfilePracticeConnectionData;
    if (!data) return null;
    const {families, pairedChanges} = data;
    const sameAnswer = new Map();
    for (const [first,second] of data.equalAnswers || []) {
      sameAnswer.set(first,second);
      sameAnswer.set(second,first);
    }

    const byFamily = new Map();
    const tasks = new Map();
    const rules = new Map(families.map(row => [row.family, row]));
    function add(row) {
      tasks.set(row.id, row);
      if (!byFamily.has(row.family)) byFamily.set(row.family, []);
      byFamily.get(row.family).push(row);
    }
    lessons.forEach(lesson => lesson.tasks.forEach((task, index) => {
      const guided = index < 3;
      add({id: task.id, family: lesson.id, title: lesson.title, index, guided,
        href: '#task/' + encodeURIComponent(task.id) + (guided ? '/guided' : '/independent')});
    }));
    (optimal?.stations || []).forEach(station => station.tasks.forEach((task, index) => {
      add({id: 'optimal-choice/' + station.id + '/' + (index + 1), family: 'oc/' + task.kind,
        title: station.title, index, station: station.id, guided: station.id !== 'mixed' && index === 0,
        href: optimal.href(station.id, index)});
    }));
    for (const rows of byFamily.values()) rows.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const transferByFamily = new Map();
    for (const card of transfer?.cards || []) {
      const family = tasks.get(card.anchor)?.family;
      if (!pairedChanges[family]) continue;
      if (!transferByFamily.has(family)) transferByFamily.set(family, []);
      transferByFamily.get(family).push(card);
    }

    function choices(id, excluded = [], seen = () => false) {
      const source = tasks.get(id);
      const rule = rules.get(source?.family);
      if (!rule) return null;
      const peers = byFamily.get(rule.family);
      const index = peers.indexOf(source);
      const allowed = row => row && row.id !== id && !excluded.includes(row.id);
      const closest = peers[rule.near[index]];
      const alternatives = peers.filter(allowed);
      const differentAnswer = row => row.id !== sameAnswer.get(id);
      const near = allowed(closest) ? closest :
        alternatives.find(row => differentAnswer(row) && !seen(row)) || alternatives.find(row => !seen(row)) ||
        alternatives.find(differentAnswer) || alternatives[0] ||
        peers.find(row => row.id !== id && row.id !== excluded[0]);
      const otherFamily = byFamily.get(rule.target) || [];
      const researched = otherFamily[rule.changed[index]];
      const alternative = allowed(researched) ? researched : otherFamily.find(allowed);
      if (!near || !alternative) return null;
      const paired = transferByFamily.get(rule.family) || [];
      // When several cards teach this skill, keep the source-specific card first.
      // A previously started card is offered again only once the others have been tried.
      const mapped = paired.find(card => card.anchor === id);
      const changedCard = (mapped && !transfer.started(mapped.id) && mapped) ||
        paired.find(card => !transfer.started(card.id)) || mapped || paired[0];
      return {skill: rule.skill, near, nearSeen: seen(near), change: changedCard ? pairedChanges[rule.family] : rule.change,
        changed: changedCard ? {id: changedCard.id, title: changedCard.title, href: transfer.hash(changedCard.id), paired: true} : alternative,
        changedSeen: changedCard ? transfer.started(changedCard.id) : seen(alternative)};
    }
    return {tasks, choices};
  }

  function recommend(number, lessonId) {
    const group = cards.filter(card => card.number === number);
    const preferred = group.filter(card => card.anchor.startsWith(lessonId + '-'));
    const pool = preferred.length ? preferred : group;
    const card = pool.find(item => !read(item.id).submitted) || pool[0];
    if (!card) return null;
    return { card, sameSkill: preferred.length > 0, repeat: Boolean(read(card.id).submitted) };
  }

  const byId=new Map(cards.map(card=>[card.id,card]));
  const fieldLimit=1200;
  const roleNames={teacher:'Учитель',student:'Ученик',local:'Участник'};
  const roomLink=id=>'/trainers/trainer-board.html?'+new URLSearchParams({trainer:'/trainers/ege-part-two-workshop.html'+(id?hash(id):'#transfer-check')});
  function onlineLink(id){
    return root.self===root.top && /^https?:$/.test(root.location.protocol) && !root.MathExamTrainerOffline ?
      '<p><a data-transfer-board href="'+escape(roomLink(id))+'">Открыть на совместной доске</a></p>':'';
  }
  function catalogue(main) {
    const groups = [];
    for (let number = 13; number <= 19; number++) {
      const rows = cards.filter(card => card.number === number).map(card =>
        '<li><a href="' + hash(card.id) + '">' + escape(card.title) + '</a></li>').join('');
      groups.push('<section class="card"><h2>№' + number + '</h2><ul>' + rows + '</ul></section>');
    }
    main.innerHTML = '<a class="back" href="#map">← Все номера второй части</a>' +
      '<h1>Пробы с изменённым условием</h1><p>Выберите задачу. У каждой есть постоянная ссылка: её можно скопировать из адресной строки и передать ученику.</p>' +
      '<div class="task-grid">' + groups.join('') + '</div>'+onlineLink();
  }

  function mount(main, id) {
    if (!id) { catalogue(main); return true; }
    const card=byId.get(id);
    if(!card)return false;
    return practice(main,card,{read:()=>read(id),write:changes=>write(id,changes),memory:()=>memoryOnly.has(id)});
  }

  function practice(main,card,source){
    const room=!!source.room;
    let state=source.read();
    function save(change){
      const persisted=source.write(change);
      state=source.read();
      const note=main.querySelector('[data-transfer-storage]');
      if(!room && !persisted && note)note.textContent='Браузер сохраняет текст только до закрытия страницы.';
      if(room)showAuthors();
    }
    function showAuthors(){
      for(const item of main.querySelectorAll('[data-transfer-author]')){
        const who=source.author(item.dataset.transferAuthor);
        item.textContent=who?' · '+roleNames[who]:'';
      }
    }
    const author=key=>room?'<span class="caption" data-transfer-author="'+key+'"></span>':'';
    function error(text, field) {
      main.querySelector('[data-transfer-feedback]').textContent = text;
      main.querySelector(field).focus();
    }
    function draw(focus) {
      const hadBase = typeof state.base === 'string';
      const submitted = typeof state.submitted === 'string';
      const list = items => '<ol>' + items.map(item => '<li>' + escape(item) + '</li>').join('') + '</ol>';
      const original = hadBase ? '<p><strong>'+(room?'Первая запись':'Ваша первая запись')+'</strong>'+author('baseBy')+'</p><p class="condition" style="white-space:pre-wrap">' + escape(state.base) + '</p>' :
        '<label class="field">Решение исходной задачи'+author('baseEdit')+'<textarea id="transfer-base" rows="4"></textarea></label>' +
        '<button type="button" data-transfer-action="change">Изменить условие</button>';
      let changed = '';
      if (hadBase) {
        const answer = submitted ? '<p><strong>'+(room?'Попытка до открытия эталона':'Ваша попытка до открытия эталона')+'</strong>'+author('changedBy')+'</p><p class="condition" style="white-space:pre-wrap">' + escape(state.submitted) + '</p>' :
          '<label class="field">Решение изменённой задачи'+author('changedEdit')+'<textarea id="transfer-changed" rows="5"></textarea></label>' +
          '<button type="button" data-transfer-action="submit">Зафиксировать попытку</button>';
        changed = '<section class="panel"><h2 tabindex="-1" id="transfer-change-title">Изменённая задача</h2><p>' + escape(card.change) + '</p>' + answer + '</section>';
      }
      let review = '';
      if (submitted && !state.revealed) review = '<button type="button" data-transfer-action="compare">Сравнить с эталоном</button>';
      if (submitted && state.revealed) {
        const criteria = card.rubric.map((text, i) => '<label class="field"><span><input type="checkbox" data-criterion="' + i + '"' +
          (state['criterion' + i] ? ' checked' : '') + '> ' + escape(text) + author('criterion'+i) + '</span></label>').join('');
        review = '<section class="panel"><h2 tabindex="-1" id="transfer-review-title">Сравнение решений</h2>'+author('reviewBy')+'<h3>Исходная задача</h3>' + list(card.baseSolution) +
          '<h3>Изменённая задача</h3>' + list(card.changedSolution) + '<fieldset><legend>Что есть в моей записи</legend>' + criteria +
          '</fieldset><label class="field">Что я уточню после сравнения'+author('revisionEdit')+'<textarea id="transfer-revision" rows="3"></textarea></label></section>';
      }
      main.innerHTML = (room?'':'<a class="back" href="#transfer-check">← Все пробы с изменённым условием</a>')+'<p class="eyebrow">№' + card.number +
        ' · перенос метода</p><h1>' + escape(card.title) + '</h1><section class="panel"><h2>Исходная задача</h2><p>' + escape(card.question) + '</p>' +
        original + '</section>' + changed + review +
        '<p data-transfer-feedback role="status"></p><p class="caption" data-transfer-storage>'+(room?'Общая запись этой комнаты. До '+fieldLimit+' знаков в каждом поле. Полноту решения обсуждают с учителем.':'Запись сохраняется в этом браузере. Полноту письменного решения проверяет учитель.')+'</p>' +
        (room?'<button type="button" data-transfer-anchor>Вернуться к учебной задаче</button>':
        '<p><a href="' + (card.anchor.startsWith('optimal-choice/') ? '#topic/' + escape(card.anchor) : '#task/' + escape(card.anchor) + '/guided') + '">Вернуться к учебной задаче</a> · <a href="#map">К карте курса</a></p>'+onlineLink(card.id));
      if (room){
        showAuthors();
        const back=main.querySelector('[data-transfer-anchor]');
        back.onclick=()=>{if(main.contains(back) && source.active())source.back();};
      }
      if (source.memory?.()) main.querySelector('[data-transfer-storage]').textContent = 'Браузер сохраняет текст только до закрытия страницы.';
      const fields = [['base', 'baseDraft'], ['changed', 'changedDraft'], ['revision', 'revision']];
      for (const [name, key] of fields) {
        const field = main.querySelector('#transfer-' + name);
        if (!field) continue;
        field.value = typeof state[key] === 'string' ? state[key] : '';
        if(room)field.maxLength=fieldLimit;
        field.oninput = () => {if(main.contains(field) && (!room || source.active()))save({[key]:field.value});};
      }
      for (const box of main.querySelectorAll('[data-criterion]')) {
        box.onchange = () => {if(main.contains(box) && (!room || source.active()))save({['criterion'+box.dataset.criterion]:box.checked});};
      }
      for (const button of main.querySelectorAll('[data-transfer-action]')) {
        button.onclick = () => {
          if(!main.contains(button) || (room && !source.active()))return;
          const action = button.dataset.transferAction;
          if (action === 'compare') {
            save({ revealed: true });
            return draw('#transfer-review-title');
          }
          const base = action === 'change';
          const selector = base ? '#transfer-base' : '#transfer-changed';
          const response = main.querySelector(selector).value;
          if (!response.trim()) return error('Запишите хотя бы первый ход или конкретное затруднение.', selector);
          const key = base ? 'base' : 'submitted';
          if (typeof source.read()[key] !== 'string') save({ [key]: response });
          else state = source.read();
          draw(base ? '#transfer-change-title' : '[data-transfer-action="compare"]');
        };
      }
      if (focus) main.querySelector(focus)?.focus();
    }
    draw();
    return true;
  }

  // Only this projection travels in the room. Free text stays in three bounded
  // fields. Escape markup delimiters on the wire so mathematical comparisons
  // cannot look like HTML to the common bridge; decoded text is always escaped
  // by the renderer before entering a document.
  const pack=text=>text.replace(/[%<]/g,c=>c==='%'?'%25':'%3C');
  const unpack=text=>text.replace(/%25|%3C/g,t=>t==='%25'?'%':'<');
  const writer=id=>typeof id==='string' && Object.hasOwn(roleNames,id);
  function emptyRoom(card){
    return {phase:0,base:'',changed:'',revision:'',baseEdit:'',changedEdit:'',revisionEdit:'',
      baseBy:'',changedBy:'',reviewBy:'',checks:card.rubric.map(()=>({on:false,by:''}))};
  }
  function validRoom(card,v){
    const keys=Object.keys(emptyRoom(card));
    if(!v || typeof v!=='object' || Array.isArray(v) || Object.keys(v).length!==keys.length ||
       !keys.every(key=>Object.hasOwn(v,key)) || !Number.isInteger(v.phase) || v.phase<0 || v.phase>3)return false;
    for(const text of ['base','changed','revision']){
      const value=v[text],by=v[text+'Edit'];
      if(typeof value!=='string' || value.length>3*fieldLimit || unpack(value).length>fieldLimit ||
         pack(unpack(value))!==value || (by!==''&&!writer(by)) || (value&&!by))return false;
    }
    if(v.phase<1 && (v.changed || v.changedEdit) || v.phase<3 && (v.revision || v.revisionEdit))return false;
    if((v.phase>=1 ? !writer(v.baseBy) || !unpack(v.base).trim() : v.baseBy!=='') ||
       (v.phase>=2 ? !writer(v.changedBy) || !unpack(v.changed).trim() : v.changedBy!=='') ||
       (v.phase>=3 ? !writer(v.reviewBy) : v.reviewBy!==''))return false;
    return Array.isArray(v.checks) && v.checks.length===card.rubric.length && v.checks.every(c=>
      c && Object.keys(c).length===2 && typeof c.on==='boolean' && Object.hasOwn(c,'by') &&
      (c.by==='' ? !c.on : v.phase===3 && writer(c.by)));
  }
  function mountRoom(main,card,work,session){
    function view(){
      const v={baseDraft:unpack(work.base),changedDraft:unpack(work.changed),revision:unpack(work.revision),revealed:work.phase>=3};
      if(work.phase>=1)v.base=v.baseDraft;
      if(work.phase>=2)v.submitted=v.changedDraft;
      work.checks.forEach((c,i)=>{v['criterion'+i]=c.on;});
      return v;
    }
    function edit(changes){
      if(!session.active())return;
      const by=session.actor(),[key,value]=Object.entries(changes)[0];
      if(key==='revealed' && work.phase===2){work.phase=3;work.reviewBy=by;}
      else if(key==='base' && work.phase===0 && value.trim()){work.base=pack(value.slice(0,fieldLimit));work.baseEdit||=by;work.baseBy=by;work.phase=1;}
      else if(key==='submitted' && work.phase===1 && value.trim()){work.changed=pack(value.slice(0,fieldLimit));work.changedEdit||=by;work.changedBy=by;work.phase=2;}
      else if(key.startsWith('criterion') && work.phase===3){
        const i=Number(key.slice(9));if(!Number.isInteger(i)||!work.checks[i])return;
        work.checks[i]={on:value,by};
      }else{
        const field={baseDraft:['base',0],changedDraft:['changed',1],revision:['revision',3]}[key];
        if(!field || work.phase!==field[1])return;
        work[field[0]]=pack(value.slice(0,fieldLimit));work[field[0]+'Edit']=by;
      }
      session.send();
    }
    return practice(main,card,{room:true,read:view,write:edit,active:session.active,back:session.back,
      author:key=>key.startsWith('criterion')?work.checks[Number(key.slice(9))].by:work[key]});
  }
  function anchorId(card){
    if(!card.anchor.startsWith('optimal-choice/'))return card.anchor;
    const [,station,number]=card.anchor.split('/');
    return root.ProfileOptimalChoice.roomId(station,Number(number)-1);
  }
  root.ProfilePartTwoTransfer = { recommend, started, createConnections, mount, hash, cards, byId, anchorId, emptyRoom, validRoom, mountRoom };
})(window);
