// The active problem and drafts stay in this tab. Only aggregate progress persists.
(function (bank, store) {
  'use strict';
  const $ = id => document.getElementById(id);
  const {modules} = bank;
  const query = new URLSearchParams(location.search);
  const requested = Number(query.get('task') || query.get('m'));
  const valid = n => Number.isInteger(n) && n>=1 && n<=19;
  const last = store.snapshot().currentId;
  let n = valid(requested) ? requested : valid(last) ? last : 1;
  let mode='topic', variantPoints=0, solved=0, active, serial=0;
  const drafts = new Map();
  const session = Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const catalog = $('book-route').querySelector('a');
  const node = (tag,text) => {
    const el=document.createElement(tag);
    if (text!=null) el.textContent=text;
    return el;
  };
  const status = {unseen:'',in_progress:'начато',assisted_pass:'с опорой',clean_pass:'решено',mastered:'закреплено'};
  const stageName = {solo:'Самостоятельно',transfer:'Перенос',revisit:'Через 3 дня'};
  const level = () => $('difficulty').value;
  function nextStage(t) {
    if (level()==='warmup' || !t.cleanSolves) return 'solo';
    if (!t.transferPassedClean) return 'transfer';
    return t.revisitDueAt<=Date.now() ? 'revisit' : 'solo';
  }
  function refresh() {
    const {tasks}=store.snapshot();
    let done=0;
    for (const m of modules) {
      const t=tasks[m.id], button=$('line-'+m.id);
      const mastered=t.status==='mastered';
      done+=Number(mastered);
      button.classList.toggle('active',m.id===n);
      button.setAttribute('aria-current',String(m.id===n));
      button.lastChild.classList.toggle('done',mastered);
      button.lastChild.textContent=status[t.status];
    }
    $('stateinfo').textContent=store.persistent?'Статистика на устройстве':'Статистика только до закрытия';
    $('mastered-label').textContent=done+' из 19';
    $('course-progress').value=done;
    const t=tasks[n], p=t.practice;
    $('topic-score').textContent=!p.attempts?'':'Попыток '+p.attempts+' · баллов за самостоятельные решения '+p.points;
    $('variant-score').textContent=variantPoints+' из 32 баллов';
    const due=t.revisitDueAt;
    let note=level()==='warmup'?'Разминка · без зачёта закрепления':stageName[active.stage];
    if (active.assisted) note+=' · с опорой';
    if (t.status==='mastered') note+=' · номер закреплён';
    else if (due) note+=due>Date.now()?' · повтор с '+new Date(due).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):
      active.stage==='revisit'?'':' · откройте новую задачу для повтора';
    else if (t.cleanSolves && active.stage!=='transfer') note+=' · следующая задача на перенос';
    $('stage').textContent=note;
  }
  function record(correct,points,tag,submitted=true) {
    const topic=store.record(n,{id:active.id,source:'extra',stage:active.stage,difficulty:active.task.difficulty,
      condition:signature(active.task),correct,assisted:active.assisted,points,errorTag:tag,submitted});
    return topic.recent.find(row=>row.id==='extra:'+active.id);
  }
  function assist(tag) {
    if (!active.done && !active.assisted) {
      active.assisted=true;
      record(false,0,tag,false);
      refresh();
    }
  }
  function feedback(text,kind='') {
    $('feedback').className='feedback '+kind;
    $('feedback').textContent=text;
  }
  function values() {
    if (n<=12) return {answer:$('short-answer').value};
    const out={};
    for (const input of $('answers').querySelectorAll('input')) {
      if (input.type!=='radio' || input.checked) out[input.name]=input.value;
    }
    return out;
  }
  function renderFields() {
    $('answers').replaceChildren();
    if (n<=12) return;
    const proof=n===14 || n===17;
    const letters='АБВГДЕ';
    if (proof) {
      const list=node('div');
      list.className='proof-pool';
      list.append(node('b','Выберите три утверждения и расставьте их по порядку.'));
      active.task.fields[0].options.forEach(({label},i)=>{
        const item=node('p');
        item.append(node('b',letters[i]+'. '),label);
        list.append(item);
      });
      $('answers').append(list);
    }
    for (const field of active.task.fields) {
      const box=node(field.options?'fieldset':'div');
      box.append(node(field.options?'legend':'label',field.label));
      box.dataset.field=field.id;
      if (field.options) {
        if (proof) box.className='proof-step';
        for (const [i,option] of field.options.entries()) {
          const label=node('label'), input=node('input');
          input.type='radio';
          input.name=field.id;
          input.value=option.value;
          input.checked=active.values[field.id]===String(option.value);
          if (proof) input.setAttribute('aria-label',letters[i]+'. '+option.label);
          label.append(input,node('span',proof?letters[i]:option.label));
          box.append(label);
        }
      } else {
        const input=node('input');
        input.type='text';
        input.name=field.id;
        input.id='field-'+field.id;
        box.firstChild.htmlFor=input.id;
        input.maxLength=500;
        input.autocomplete='off';
        input.placeholder=field.placeholder || '';
        input.value=active.values[field.id] || '';
        box.append(input);
        const symbols={angles:['π','−',';'],interval:['∪','∞','−','√',';','{','}'],exact:['√','−','/']};
        if (symbols[field.kind]) {
          const keys=node('span');
          keys.className='math-keys';
          for (const symbol of symbols[field.kind]) {
            const key=node('button',symbol);
            key.type='button';
            key.onmousedown=e=>e.preventDefault();
            key.onclick=()=>{
              if (input.disabled) return;
              input.setRangeText(symbol,input.selectionStart,input.selectionEnd,'end');
              box.classList.remove('right');
              input.focus();
            };
            keys.append(key);
          }
          box.append(keys);
        }
      }
      $('answers').append(box);
    }
  }
  function keepDraft() {
    if (!active || active.done || n<=12) return;
    const text=$('written-solution').value, input=values();
    if (!text && !Object.values(input).some(Boolean) && !active.attempted) return;
    active.text=text;
    active.values=input;
    const queue=drafts.get(n) || [];
    queue.push(active);
    drafts.set(n,queue);
  }
  function renderDrafts() {
    const queue=drafts.get(n) || [];
    $('draft-picker').hidden=!queue.length;
    $('draft-list').replaceChildren();
    if (!queue.length) return;
    $('draft-label').textContent=mode==='topic'?'Другие черновики в этой вкладке':'Черновики доступны в режиме «По теме».';
    if (mode!=='topic') return;
    for (const draft of queue) {
      const button=node('button','Черновик '+draft.serial+' · '+(draft.text.trim().slice(0,45) || 'Ответы по пунктам'));
      button.onclick=()=>{
        queue.splice(queue.indexOf(draft),1);
        keepDraft();
        openTask(draft);
      };
      $('draft-list').append(button);
    }
  }
  function link(id,href,label) {
    const a=node('a',label+' ↗');
    a.id=id;
    a.href=href;
    a.target='_blank';
    a.rel='noopener noreferrer';
    return a;
  }
  function openTask(draft,initial=false) {
    const m=modules[n-1];
    if (draft) {
      active=draft;
      $('difficulty').value=active.task.difficulty;
    } else {
      const topic=store.get(n);
      const stage=nextStage(topic);
      let task=bank.generate(n,level());
      // Do not pass the previous condition off as a transfer just by drawing a new seed.
      const seen=new Set([topic.lastCondition,topic.soloCondition,active && signature(active.task)]);
      for (let i=0;i<24 && seen.has(signature(task));i++) {
        task=bank.generate(n,level(),(task.seed+i+1)>>>0);
      }
      active={task,stage,serial:++serial,id:session+'-'+serial,text:'',values:{},assisted:seen.has(signature(task)),attempted:false,done:false};
    }
    const task=active.task;
    $('jump').value=n;
    $('scaffold').open=false;
    $('theory').textContent=m.theory;
    $('topic-title').textContent=m.title;
    $('topic-group').textContent=m.group+' · №'+n+' ';
    const badge=node('span',n<=12?'Бланк №1':'Проверка по пунктам · до '+task.maxPoints+' б.');
    badge.className='badge';
    $('topic-group').append(badge);
    $('task-text').innerHTML=task.text;
    $('task-text').dataset.seed=task.seed;
    $('task-visual').innerHTML=task.visual || '';
    $('short-zone').classList.toggle('hidden',n>12);
    $('written-zone').classList.toggle('hidden',n<=12);
    $('short-answer').value='';
    $('short-answer').inputMode='text';
    $('written-solution').value=active.text;
    renderFields();
    for (const id of ['check-short','short-answer','written-solution','check-written','hint','next','show-model']) $(id).disabled=false;
    $('model').hidden=true;
    $('model').replaceChildren();
    $('show-model').textContent='Разбор · с опорой';
    $('variant-step').textContent='Задание '+n+' из 19';
    $('next').textContent=mode==='variant'?(n===19?'Подвести итог':'К следующему номеру'):'Новое задание';
    $('book-route').replaceChildren(link('chapter-check','/books/ege/profile.html#try'+n,'Решить с подсказками · №'+n),
      link('chapter-back','/books/ege/profile.html#n'+n,'К главе книги'));
    const leaf=({6:31,7:34,13:57,15:67,16:71,18:81,19:85})[n];
    if (leaf) $('book-route').append(link('pdf-page','my-book.html#p'+leaf,'Мой PDF · с. '+leaf));
    $('book-route').append(catalog);
    $('book-route').hidden=false;
    feedback(draft?'Черновик и условие восстановлены.'+(active.assisted?' Задача уже решалась с опорой.':''):
      n>12?'Запишите ход решения. Введите ответы по пунктам для проверки.':'Введите целое число или десятичную дробь. Можно использовать запятую или точку.');
    if (active.revealed) reveal();
    if (query.get('from')==='book') $('return-to-guide').querySelector('a').href='profile.html#n'+n;
    store.remember(n);
    renderDrafts();
    refresh();
    if (!initial) document.querySelector('.trainer').scrollIntoView({block:'start'});
  }
  // Only a compact fingerprint of generated, public givens, no pupil input.
  function signature(task) {
    let value=0;
    for (const c of task.text+(task.visual || '')) value=(Math.imul(31,value)+c.charCodeAt(0))|0;
    return value;
  }
  function reveal() {
    assist('solution');
    active.revealed=true;
    const steps=node('ol');
    for (const line of active.task.model) {
      const li=node('li');
      li.innerHTML=line;
      steps.append(li);
    }
    $('model').replaceChildren(node('h3','Проверьте своё решение'),steps,node('strong',active.task.answerLine));
    $('model').hidden=false;
    $('show-model').disabled=true;
    if (!active.done) feedback('Разбор открыт. Теперь проверьте ответ с опорой.','hint');
  }
  function check() {
    if (active.done) return;
    const task=active.task;
    const result=bank.grade(task,values());
    if (result.formatError) {
      feedback(result.message,'hint');
      return;
    }
    for (const box of $('answers').children) box.classList.toggle('right',result.correctIds.includes(box.dataset.field));
    const first=!active.attempted;
    // Another tab can have completed the same condition since this page opened.
    const entry=record(result.isCorrect,result.points,result.isCorrect?undefined:result.tag);
    const earned=entry.awarded;
    if (entry.assisted) active.assisted=true;
    if (first) {
      active.earned=earned;
      if (mode==='variant') {
        variantPoints+=earned;
        if (earned===task.maxPoints) solved++;
      }
    }
    active.attempted=true;
    refresh();
    const verdict=' За первую попытку '+active.earned+' из '+task.maxPoints+' б.';
    feedback((result.isCorrect?'Верно. ':'')+result.message+verdict+
      (active.assisted?' Решение с опорой не засчитано как самостоятельное.':''),result.isCorrect?'ok':'bad');
    if (!result.isCorrect) return;
    active.done=true;
    for (const input of document.querySelectorAll('#answers input, #answers button, #written-solution, #check-written, #short-answer, #check-short, #hint')) input.disabled=true;
    $('show-model').textContent='Сверить решение';
  }
  function next() {
    if (mode==='variant') {
      if (!active.attempted && !active.revealed) {
        feedback('Сначала проверьте ответ или откройте разбор.','hint');
        return;
      }
      if (!active.attempted) record(false,0,'solution');
      if (n===19) {
        feedback('Вариант завершён. Самостоятельно решено '+solved+' из 19. Учебный результат — '+variantPoints+' из 32 первичных баллов. Письменное обоснование требует проверки учителем.','ok');
        active.done=true;
        $('next').disabled=true;
        return;
      }
      n++;
    } else {
      keepDraft();
      if (mode==='mix') n=pickTopic();
    }
    openTask();
  }
  function pickTopic() {
    const topics=store.snapshot().tasks;
    const available=modules.filter(m=>topics[m.id].status!=='mastered');
    const pool=available.length?available:modules;
    return pool[Math.floor(Math.random()*pool.length)].id;
  }
  function change(nextMode,id=n) {
    keepDraft();
    mode=nextMode;
    n=id;
    $('difficulty').disabled=mode==='variant';
    if (mode==='variant') {
      n=1;
      variantPoints=solved=0;
      $('difficulty').value='exam';
    }
    if (mode==='mix') n=pickTopic();
    for (const button of document.querySelectorAll('[data-mode]')) {
      const selected=button.dataset.mode===mode;
      button.setAttribute('aria-pressed',String(selected));
      button.classList.toggle('primary',selected);
    }
    $('variant-banner').classList.toggle('visible',mode==='variant');
    openTask(mode==='topic' && drafts.get(n)?.shift());
  }
  for (const m of modules) {
    $('jump').add(new Option('№'+m.id+' · '+m.title,m.id));
    if (m.id===1 || m.id===13) {
      const label=node('div',m.group);
      label.className='group-label';
      $('modules').append(label);
    }
    const button=node('button');
    button.id='line-'+m.id;
    button.className='module';
    for (const [cls,text] of [['number',m.id],['title',m.title],['state','']]) {
      const label=node('span',text);
      label.className='module-'+cls;
      button.append(label);
    }
    button.onclick=()=>change('topic',m.id);
    $('modules').append(button);
  }
  for (const button of document.querySelectorAll('[data-mode]')) button.onclick=()=>change(button.dataset.mode);
  $('answers').oninput=event=>event.target.closest('[data-field]')?.classList.remove('right');
  $('jump').onchange=()=>change('topic',Number($('jump').value));
  $('check-short').onclick=$('check-written').onclick=check;
  $('short-answer').onkeydown=$('answers').onkeydown=e=>{ if (e.key==='Enter' && e.target.type==='text' && !e.isComposing) {e.preventDefault();check();} };
  $('hint').onclick=()=>{assist('hint');feedback(active.task.hint,'hint');};
  $('scaffold').querySelector('summary').onclick=()=>assist('theory');
  $('scaffold').ontoggle=()=>{if ($('scaffold').open) assist('theory');};
  $('show-model').onclick=reveal;
  $('next').onclick=next;
  $('difficulty').onchange=()=>{keepDraft();openTask();};
  $('reset-progress').onclick=()=>{
    if (!confirm('Сбросить счётчики попыток и баллов в практике? Этапы курса и черновики сохранятся.')) return;
    store.resetPractice();
    variantPoints=solved=0;
    if (mode==='variant') n=1;
    else keepDraft();
    openTask();
  };
  window.addEventListener('storage',e=>{if (!e.key || e.key===store.key) refresh();});
  window.addEventListener('pageshow',refresh);
  openTask(null,true);
})(ProfileBank,ProfileStore);
