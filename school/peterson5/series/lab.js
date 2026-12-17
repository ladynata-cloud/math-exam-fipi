(function () {
'use strict';
const L = globalThis.P5Lab;
if (!L?.topics || !L.ids.every(id => L.bank.has(id))) return;
const key = 'mathexam.peterson5.series.v1';
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const title = id => L.topics.find(t=>t.id===id).title;
const names = ['Открой правило на примере','Отработай один приём','Заметь ловушку в условии','Выбери способ решения','Реши нестандартную задачу'];
function notebook(item) {
  if (item.level<4 && !['p05','p06','p07','p08','p09','p10','p11','p14','p15','p23','p24'].includes(item.id)) return '';
  const question = item.id==='p06' ? 'В каком порядке будешь перебирать варианты? Как убедишься, что ничего не пропущено?' :
    'Что дано? Какой вывод отсюда следует и почему?';
  return '<details class="lab-notes" '+(item.note?'open':'')+'><summary>Моё рассуждение</summary><label>'+question+
    '<textarea maxlength="1200" name="note">'+esc(item.note||'')+'</textarea></label><small>Сверь запись с разбором или обсуди её с учителем. Автоматически проверяются только ответы на шаги.</small></details>';
}
const description = 'Для отметки «Решает самостоятельно» реши подряд три задачи со ступени «Закрепление» или выше без подсказок и ошибок. Хотя бы одна из них должна быть на применение или уровня «Петерсон+».';
const link = (to,label,cls='') => '<a class="'+cls+'" href="#lab'+(to?'/'+to:'')+'">'+esc(label)+'</a>';
const exam = route => route.startsWith('chapter/');
const completed = item => item.answers.length===L.task(item).steps.length;
const finished = run => run.items.every(completed);
const label = route => {
  const [id,n] = route.split('/');
  if (exam(route)) return 'Контрольная · '+L.chapters[n-1];
  if (id==='plus') return 'Петерсон+ · нестандартные задачи';
  if (id==='mix') return 'Смешанная тренировка';
  if (id==='review') return 'Повторение';
  return title(id)+' · '+L.levels[n];
};
let available = true, previous = null;
const empty = () => ({stats:{}, runs:{}, scores:{}});
function warn() {
  const node = document.getElementById('storage-warning');
  if (node) { node.hidden=false; node.textContent='Не удалось сохранить серии в этом браузере. Скачай результаты перед закрытием страницы.'; }
}
function mergeScores(data,raw) {
    for (let i=1;i<=4;i++) {
      const s = raw.scores?.[i];
      if (s && Number.isInteger(s.score) && s.score>=0 && s.score<=s.total &&
          s.total===L.topics.filter(t=>t.chapter===L.chapters[i-1]).length) data.scores[i] ||= {score:s.score,total:s.total};
    }
}
function load() {
  const data = empty();
  try {
    previous = localStorage.getItem(key);
    if (!previous) return data;
    let raw;
    try { raw = JSON.parse(previous) || {}; }
    catch { localStorage.setItem(key+'.backup',previous); return data; }
    data.stats = L.progress(raw.stats);
    for (const run of Object.values(raw.runs||{})) {
      const clean = L.restore(run);
      if (clean && !data.runs[clean.route]) data.runs[clean.route]=clean;
    }
    mergeScores(data,raw);
  } catch { available=false; warn(); }
  return data;
}
let data = load();
function fresh() {
  try {
    if (available && previous!==localStorage.getItem(key)) { data=load(); return false; }
  } catch { available=false; warn(); }
  return true;
}
function save() {
  if (!available) return;
  try {
    previous=JSON.stringify(data);
    localStorage.setItem(key,previous);
  } catch { available=false; warn(); }
}
function importState(input) {
  fresh();
  mergeScores(data,input||{});
  for (const [id,s] of Object.entries(L.progress(input?.stats))) data.stats[id] ||= s;
  for (const raw of Object.values(input?.runs||{})) {
    const run = L.restore(raw);
    if (run) data.runs[run.route] ||= run;
  }
  save();
}
function status(id) {
  const s = data.stats[id];
  return !s ? 'Начать' : L.mastered(s) ? 'Решает самостоятельно' : 'Самостоятельно '+s.independent+' из '+s.total;
}
function summary() {
  fresh();
  const count = L.due(data.stats).length;
  const ready = Object.values(data.stats).filter(L.mastered).length;
  return '<section class="series-call"><div><p class="eyebrow">Новые варианты · 43 темы</p><h2>Тренировки по темам</h2><p>'+
    (Object.keys(data.stats).length ? 'Решает самостоятельно · '+ready+' из 43 тем' : 'Перебор, доказательства, логика и задачи со звёздочкой')+
    '</p></div><div class="row">'+(count?link('review','Повторить сегодня · '+count,'button quiet'):'')+link('','Выбрать тренировку →','button')+'</div></section>';
}
function dashboard() {
  const count = L.due(data.stats).length;
  const pending = Object.values(data.runs).filter(r=>!finished(r));
  const start = pending.length ? '<section class="lab-resume"><h2>Продолжить</h2>'+pending.map(r=>link(r.route,label(r.route)+' →')).join('')+'</section>' : '';
  return '<a href="#home">← К курсу</a><h1>Тренировки по темам</h1>'+start+
    '<div class="lab-modes">'+link('mix','Смешанная тренировка · 6 задач','button')+
    link('plus','Петерсон+ · 6 нестандартных задач','button quiet')+
    (count?link('review','Повторить сегодня · '+count,'button quiet'):'<span>На сегодня повторений нет</span>')+'</div>'+
    '<p class="small">Повторение появится здесь через 1, 3, 7 и 14 дней после первого самостоятельного решения. После ошибки или подсказки вернёмся к теме на следующий день.</p>'+
    '<div class="lab-picks"><h2>Учимся рассуждать</h2><div class="row">'+
    [['p06','Перебор'],['p08','Контрпримеры'],['p09','Хотя бы один'],['p10','Доказательства'],['p23','Равносильность'],['p35/4','Совместная работа ★']].map(([id,n])=>link(id,n,'button quiet')).join('')+'</div></div>'+
    '<details><summary>Как отмечается самостоятельное решение?</summary><p>'+description+'</p></details>'+
    L.chapters.map((name,i)=>{
      const group = L.topics.filter(t=>t.chapter===name), s=data.scores[i+1];
      return '<section class="lab-group"><h2>'+name+'</h2>'+group.map(t=>
        '<a href="#lab/'+t.id+'"><b>'+t.id.slice(1)+'</b><span>'+esc(t.title)+'</span><small>'+status(t.id)+' →</small></a>').join('')+
        '<div class="lab-modes">'+link('chapter/'+(i+1),'Контрольная по главе · '+group.length,'button quiet')+
        '<span class="small">'+(s?'Последний результат · '+s.score+' из '+s.total:'По одной задаче из каждой темы. Разбор в конце.')+'</span></div></section>';
    }).join('');
}
function stages(id) {
  const s = data.stats[id];
  const date = s?.due && new Date(s.due*86400000).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
  return link('','← Все тренировки')+'<p class="eyebrow">Тема '+id.slice(1)+'</p><h1>'+esc(title(id))+'</h1>'+
    '<p>Выбери ступень. Начни с трёх задач. После ошибки или подсказки появятся ещё три для закрепления.</p><div class="lab-levels">'+
    L.levels.map((name,i)=>'<a href="'+(i?'#lab/'+id+'/'+i:'#topic/'+id+'/discover')+'"><b>'+(i+1)+'</b><span><strong>'+name+'</strong><br>'+names[i]+'</span><small>'+
      (data.runs[id+'/'+i] && !finished(data.runs[id+'/'+i])?'Продолжить':s?.solved[i]?'Самостоятельно · '+s.solved[i]:'')+' →</small></a>').join('')+'</div>'+
    (s?'<h2>'+status(id)+'</h2><p>'+(s.due?(s.due<=L.day()?link('review','Пора повторить →'):'Следующее повторение · '+date):'Четыре повторения пройдены.')+'</p>':'')+
    '<p class="small">'+description+'</p><a href="#lesson/'+id+'/0">К номерам учебника →</a>';
}
function display(value) { return Array.isArray(value) ? value.join(' → ') : value; }
function report(run,fmt) {
  const score = run.items.filter(L.correct).length;
  const single = L.ids.includes(run.route.split('/')[0]);
  const {id,level} = run.items[0];
  const details = run.items.map((item,i)=>{
    const t=L.task(item), ok=L.correct(item);
    return '<details '+(!ok?'open':'')+'><summary>'+(i+1)+'. '+esc(title(item.id))+' · '+(ok?'самостоятельно':exam(run.route)?'есть ошибка':'с помощью или исправлением')+'</summary><p>'+fmt(t.prompt)+'</p>'+
      (item.note?'<p class="lab-note">Моё рассуждение · '+esc(item.note)+'</p>':'')+
      t.steps.map((s,j)=>{
        const v=item.answers[j], reason=L.diagnose(s,v);
        return '<p><strong>'+fmt(s.question)+'</strong></p>'+
          (item.wrong[j]?'<p>Первая ошибка · '+esc(display(item.wrong[j]))+'</p>':'')+
          '<p>Твой ответ · '+esc(display(v))+'</p>'+(reason?'<p class="lab-error">'+esc(reason)+'</p><p>Возможный ответ · '+fmt(s.kind==='set'?s.answer.join(' '):display(s.answer))+'</p>':'')+
          '<p>'+fmt(s.explanation)+'</p>';
      }).join('')+link(item.id,'Повторить эту тему →')+'</details>';
  }).join('');
  return link('','← Все тренировки')+'<h1>'+esc(label(run.route))+'</h1><section class="lab-score"><h2>'+score+' из '+run.items.length+' самостоятельно</h2>'+
    (single?'<p>'+status(id)+'</p>':'')+'<div class="row">'+
    (single && score===run.items.length && level<4?link(id+'/'+(level+1),'Дальше · '+L.levels[level+1],'button'):'')+
    (run.route!=='review'?'<button data-new>Новый вариант</button>':L.due(data.stats).length?'<button data-new>Продолжить повторение</button>':'')+
    (single?link(id,'Все ступени','button quiet'):link('','К тренировкам','button quiet'))+'</div></section><h2>Разбор решений</h2>'+details;
}
function controls(s,v,fmt) {
  if (s.kind==='choice') return s.choices.map((a,i)=>
    '<label class="lab-option"><input type="radio" name="value" value="'+i+'" '+(a===v?'checked':'')+'><span>'+fmt(a)+'</span></label>').join('');
  if (s.kind==='order') {
    const selected=Array.isArray(v)?v:[];
    return '<p class="small">Нажимай на фрагменты по порядку. Нажми на выбранный фрагмент, чтобы убрать его.</p><div class="lab-selected">'+
      selected.map((a,i)=>'<button type="button" data-remove="'+i+'"><b>'+(i+1)+'.</b> '+fmt(a)+'</button>').join('')+'</div>'+
      s.choices.map((a,i)=>selected.includes(a)?'':'<button type="button" class="quiet" data-add="'+i+'">'+fmt(a)+'</button>').join('');
  }
  return '<label class="lab-field">'+(s.kind==='set'?'Числа через пробел, в любом порядке':'Твой ответ')+
    '<input name="value" type="text" maxlength="200" autocomplete="off" value="'+esc(v||'')+'"></label>';
}
function mount(host,route,fmt) {
  fresh();
  let run=data.runs[route], message='';
  const id=route.split('/')[0], single=L.ids.includes(id), test=exam(route);
  const show = html => { host.innerHTML='<div class="lab">'+html+'</div>'; };
  if (!route) { show(dashboard()); return; }
  if (!/^(p\d\d(\/[1-4])?|chapter\/[1-4]|mix|plus|review)$/.test(route) || (/^p[0-9]/.test(route) && !single)) {
    show(link('','← К тренировкам')+'<h1>Выбери тему в списке тренировок</h1>'); return;
  }
  if (single && route===id) { show(stages(id)); return; }
  function start() {
    if (!fresh()) return conflict();
    run=L.plan(route,data.stats,run?.items);
    if (run) { data.runs[route]=run; save(); draw(); }
    else show(link('','← К тренировкам')+'<h1>Сейчас нет заданий на повторение</h1>');
  }
  function conflict() {
    show('<h1>Результаты изменились в другой вкладке</h1><p>Открой сохранённую версию, чтобы продолжить с последнего шага.</p><button data-refresh>Продолжить</button>');
    host.querySelector('[data-refresh]').onclick=()=>mount(host,route,fmt);
  }
  function draw(focus=false) {
    if (finished(run)) {
      show(report(run,fmt));
      const btn=host.querySelector('[data-new]');
      if (btn) btn.onclick=()=>{window.scrollTo(0,0); start();};
      window.scrollTo(0,0);
      return;
    }
    const index=run.items.findIndex(item=>!completed(item)), item=run.items[index];
    const t=L.task(item), j=item.answers.length, s=t.steps[j];
    const prev=item.answers.map((v,i)=>'<li>'+fmt(t.steps[i].question)+' <strong>'+esc(display(v))+'</strong>'+
      (test?'':'<br>'+fmt(t.steps[i].explanation))+'</li>').join('');
    show((single?link(id,'← Все ступени'):link('','← Все тренировки'))+
      '<div class="lab-head"><p class="eyebrow">'+esc(test?label(route):title(item.id)+' · '+L.levels[item.level])+'</p>'+
      '<span>Задача '+(index+1)+' из '+run.items.length+'</span></div>'+
      '<progress max="'+run.items.length+'" value="'+index+'"></progress>'+
      (test?'<p class="small">Ответы фиксируются сразу. Подсказок нет. Разбор откроется после всей работы.</p>':
      run.extra && index>=3?'<p class="small">Ещё три варианта для закрепления после ошибки или подсказки.</p>':'')+
      '<article><h1>'+fmt(t.prompt)+'</h1>'+notebook(item)+(prev?'<ol>'+prev+'</ol>':'')+
      '<form><fieldset><legend tabindex="-1"><small>Шаг '+(j+1)+' из '+t.steps.length+'</small>'+fmt(s.question)+'</legend>'+
      controls(s,item.draft,fmt)+'</fieldset><div role="status" class="lab-error">'+esc(message)+'</div>'+
      (item.hint?'<aside><b>Подсказка</b><p>'+fmt(s.hint)+'</p></aside>':'')+
      (item.reveal?'<aside><b>Разбор шага</b><p>'+fmt(s.explanation)+'</p><p>Возможный ответ · '+fmt(s.kind==='set'?s.answer.join(' '):display(s.answer))+'</p></aside>':'')+
      '<div class="row"><button type="submit">'+(test?'Записать ответ':'Проверить')+'</button>'+
      (test||item.reveal?'':'<button type="button" class="quiet" data-help>'+(item.hint?'Показать разбор шага':'Подсказка')+'</button>')+
      '</div></form></article>');
    const form=host.querySelector('form');
    const update=fn=>{ if (!fresh()) return conflict(); fn(); save(); };
    const note=host.querySelector('textarea[name=note]');
    if (note) note.oninput=()=>update(()=>{item.note=note.value;});
    form.oninput=()=>update(()=>{
      item.draft=s.kind==='choice'?s.choices[Number(form.elements.value.value)]:form.elements.value.value;
      message=''; form.querySelector('[role=status]').textContent='';
    });
    form.querySelectorAll('[data-remove],[data-add]').forEach(b=>b.onclick=()=>update(()=>{
      item.draft ||= [];
      if (b.hasAttribute('data-add')) item.draft.push(s.choices[b.dataset.add]);
      else item.draft.splice(Number(b.dataset.remove),1);
      message=''; draw();
      host.querySelector('[data-add],button[type=submit]').focus({preventScroll:true});
    }));
    const help=form.querySelector('[data-help]');
    if (help) help.onclick=()=>update(()=>{
      item.help=true;
      if (item.hint) item.reveal=true;
      item.hint=true; message=''; draw();
      host.querySelector('aside:last-of-type').scrollIntoView({block:'nearest'});
    });
    form.onsubmit=ev=>{
      ev.preventDefault();
      update(()=>{
        const value=Array.isArray(item.draft)?item.draft:(item.draft||'').trim();
        if (!value.length || (s.kind==='order' && value.length!==s.answer.length)) {
          form.querySelector('[role=status]').textContent=s.kind==='order'?'Собери все фрагменты.':'Сначала дай ответ.';
          return;
        }
        const error=L.diagnose(s,value);
        if (!test && error) {
          item.wrong[j] ||= value;
          message=error;
          form.querySelector('[role=status]').textContent=error;
          form.querySelector('[role=status]').scrollIntoView({block:'nearest'});
          return;
        }
        item.answers.push(value); delete item.draft; item.reveal=item.hint=false; message='';
        if (completed(item)) {
          if (!test) L.record(data.stats,item,L.correct(item));
          const justAdded = single && !run.extra && !L.correct(item);
          if (justAdded) {
            run.extra=true;
            for (let n=0;n<3;n++) run.items.push(L.variant(id,item.level,run.items));
          }
          if (test && finished(run)) {
            for (const x of run.items) L.record(data.stats,x,L.correct(x));
            data.scores[route.split('/')[1]]={score:run.items.filter(L.correct).length,total:run.items.length};
          }
          if (!test && !finished(run)) {
            show('<section class="lab-score"><p class="eyebrow">Задача '+(index+1)+' из '+run.items.length+'</p><h1>Верно!</h1><p>'+fmt(s.explanation)+'</p><p>'+
              (L.correct(item)?'Все шаги выполнены самостоятельно.':justAdded?'Добавлены три задачи для закрепления.':'Задача решена с помощью или исправлением.')+'</p><div class="row"><button data-next>Следующая задача →</button>'+link('','К тренировкам')+'</div></section>');
            host.querySelector('[data-next]').onclick=()=>fresh()?draw(true):conflict();
            window.scrollTo(0,0);
            return;
          }
        }
        draw(true);
      });
    };
    if (focus) {
      host.querySelector('legend').focus({preventScroll:true});
      if (!j) window.scrollTo(0,0);
      else host.querySelector('legend').scrollIntoView({block:'center'});
    }
  }
  if (run && !(route==='review' && finished(run) && L.due(data.stats).length)) draw(); else start();
}
Object.assign(L,{mount,summary,exportState:()=>{fresh();return data;},importState,storageKey:key});
})();
