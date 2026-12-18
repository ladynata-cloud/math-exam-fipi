(function () {
'use strict';
const L=globalThis.P5Lab;
if (!L?.journal) return;
const {esc,link,title,exam,solo,routeID,label,report,discussion,display,dashboard,stages,historyView,bindDashboard,helpLabel,bookLink}=L.journal;
const {fresh,save,attempted,touched,completed,finished,past,current}=L.records;
const snapshot=v=>Array.isArray(v)?v.slice():v;
const prompts={
  p05:'Какую пробу ты сделал? Что изменишь в следующей?',
  p06:'Как ты перебираешь варианты? Почему других вариантов нет?',
  p07:'С каким утверждением ты согласен? Как его проверил?',
  p08:'Какие условия должен выполнять твой пример? Какой вывод он опровергает?',
  p09:'Достаточно ли одного примера? Какие случаи нужно исключить?',
  p10:'С чего начнёшь доказательство? Почему вывод верен для всех случаев?',
  p11:'Что ты обозначил буквой? Как связаны величины?',
  p23:'Что следует из первого условия? Как проверить обратное утверждение?',
  p24:'Какие примеры подходят под твоё определение? Что оно исключает?'
};
function notebook(item,open) {
  const guide=prompts[item.id]&&!item.solo?prompts[item.id]:'Запиши, как ты рассуждаешь. Чем можно проверить вывод?';
  return '<details class="lab-notes" '+(open?'open':'')+'><summary>Моё рассуждение</summary><label>'+guide+
    '<textarea maxlength="1200" name="note">'+esc(item.note||'')+'</textarea></label><small>Сверь запись с разбором или обсуди её с учителем. Проверяются только ответы в заданиях.</small></details>';
}
function controls(s,v,fmt) {
  if (s.kind==='choice') return s.choices.map((a,i)=>
    '<label class="lab-option"><input type="radio" name="value" value="'+i+'" '+(a===v?'checked':'')+'><span>'+fmt(a)+'</span></label>').join('');
  if (s.kind==='order') {
    const list=Array.isArray(v)?v:[];
    return '<p class="small">Выбирай фрагменты по порядку. Повторное нажатие возвращает фрагмент вниз.</p>'+
      '<div class="lab-selected" aria-label="Мой порядок">'+list.map((a,i)=>
      '<button type="button" data-remove="'+i+'"><b>'+(i+1)+'.</b> '+fmt(a)+'</button>').join('')+'</div>'+
      s.choices.map((a,i)=>list.includes(a)?'':'<button type="button" class="quiet" data-add="'+i+'">'+fmt(a)+'</button>').join('');
  }
  return '<label class="lab-field">'+(s.kind==='set'?'Числа через пробел, в любом порядке':'Твой ответ')+
    '<input name="value" type="text" maxlength="200" autocomplete="off" value="'+esc(v||'')+'"></label>';
}
function busyReview(run,wanted) {
  if (!run || finished(run)) return false;
  const active=run.items.find(x=>!completed(x));
  return attempted(active) && active.id!==wanted;
}
// Preserve any step in progress. Only rebuild the unstarted tail of a review.
function updateReview(run,requested) {
  const stats=current().stats, due=L.due(stats);
  const wanted=due.includes(requested)?requested:null;
  let keep=run.items.filter(completed);
  const active=run.items.find(x=>!completed(x));
  const locked=attempted(active);
  const left=run.items.filter(x=>!completed(x) && (attempted(x)||due.includes(x.id))).map(x=>{
    const s=stats[x.id];
    if (attempted(x) || (!!x.solo===s.reviewSolo && (x.solo || x.level===s.level))) return x;
    return L.variant(x.id,s.reviewSolo?3:s.level,past(),s.reviewSolo);
  });
  if (wanted) {
    // After several days a topic already completed in this very run can
    // be due again. Keep the completed work as a separate review report.
    if (keep.some(x=>x.id===wanted) || (keep.length===5 && locked && active.id!==wanted)) {
      current().history.push({...run,items:keep});
      keep=[];
    }
    const i=left.findIndex(x=>x.id===wanted);
    const first=i<0?L.plan('review',stats,past(),wanted)?.items[0]:left.splice(i,1)[0];
    if (first) left.splice(locked && active.id!==wanted ? 1 : 0,0,first);
  }
  if (!left.length && !keep.length && !locked) return null;
  run.items=[...keep,...left].slice(0,6);
  return run;
}
function mount(host,requestedRoute,fmt) {
  fresh();
  const data=current();
  let route=requestedRoute, requested='';
  if (/^review\/p\d\d$/.test(route)) {requested=route.slice(7);route='review';}
  const id=routeID(route), byTopic=L.ids.includes(id), test=exam(route), whole=solo(route);
  const single=byTopic && !whole;
  let run=data.runs[route], live=true;
  const show=html=>{host.innerHTML='<div class="lab">'+html+'</div>';};
  const invalid=()=>show(link('','← Все тренировки')+'<h1>Выбери тему в списке тренировок</h1>');
  if (!route) {show(dashboard());bindDashboard(host);return;}
  if (route==='history') {show(historyView());return;}
  if (route==='history/review') {
    const last=data.runs.review;
    if (last && finished(last)) show(report(last,fmt,true));
    else show(historyView());
    return;
  }
  if (/^history\/\d+$/.test(route)) {
    const archived=data.history[Number(route.slice(8))];
    if (!archived) return invalid();
    if (!finished(archived)) {
      const notes=archived.items.filter(attempted).map(item=>'<h2>'+esc(title(item.id))+'</h2><p>'+fmt(L.task(item).prompt)+'</p>'+
        '<p>'+item.answers.map(v=>esc(display(v))).join(' · ')+'</p><p class="lab-note">'+esc(item.note||'')+'</p>'+
        (item.draft?'<p>Черновик · '+esc(display(item.draft))+'</p>':'')).join('');
      show(link('history','← История решений')+'<h1>Сохранённые записи</h1>'+notes);
    } else show(report(archived,fmt,true));
    return;
  }
  if (byTopic && route===id) {show(stages(id));return;}
  if (!/^(p\d\d\/[1-4]|solo\/p\d\d|chapter\/[1-4]|mix|plus|thinking|review)$/.test(route) ||
      ((whole||/^p\d/.test(route)) && !byTopic)) return invalid();
  function conflict() {
    const note=host.querySelector('.lab-notes textarea')?.value;
    const value=host.querySelector('.lab-field input')?.value || host.querySelector('input:checked + span')?.textContent;
    const order=[...host.querySelectorAll('[data-remove]')].map(x=>x.textContent).join('\n');
    const draft=[note,value,order].filter(Boolean).join('\n');
    const copy=draft?'<label>Скопируй свою запись, если хочешь её сохранить.<textarea readonly>'+esc(draft)+'</textarea></label>':'';
    show('<h1>Результаты изменились в другой вкладке</h1><p>Открой последнюю сохранённую версию, чтобы продолжить.</p>'+copy+'<button data-refresh>Продолжить</button>');
    host.querySelector('[data-refresh]').onclick=()=>mount(host,requestedRoute,fmt);
  }
  function guarded() {
    if (!live) return false;
    if (!fresh() || current()!==data || data.runs[route]!==run) {conflict();return false;}
    return true;
  }
  function start() {
    if (!guarded()) return;
    const next=L.plan(route,data.stats,past(),requested);
    if (next) {
      if (run && touched(run)) data.history.push(run);
      data.runs[route]=run=next;
      save();draw();
    } else show(link('','← К тренировкам')+'<h1>Сейчас нет заданий на повторение</h1>');
  }
  function update(item,fn) {
    if (!guarded()) return;
    fn();
    const now=Date.now();
    if (!run.started && attempted(item)) run.started=now;
    run.updated=now;
    save();
  }
  function markDifficulty(item) {
    L.struggle(data.stats,item);
    globalThis.PetersonWorkshop?.visit('#lab/'+item.id);
  }
  function finishedView() {
    show(report(run,fmt));
    const button=host.querySelector('[data-new]');
    if (button) button.onclick=()=>{if (!host.contains(button))return;window.scrollTo(0,0);start();};
    window.scrollTo(0,0);
  }
  function interlude(item,index,explanation) {
    const optional=run.extra && index===2;
    const success=L.correct(item);
    const info=success?'В этой задаче все ответы верны с первой попытки, без помощи.':'В этой задаче · '+helpLabel(item)+'.';
    show('<section class="lab-score"><p class="eyebrow">Задача '+(index+1)+' из '+run.items.length+'</p><h1>'+
      (success?'Верно!':'Задача решена')+'</h1><p>'+fmt(explanation)+'</p><p>'+info+'</p>'+discussion(item)+
      (optional?'<p>Основные три задачи позади. Хочешь закрепить тему на трёх новых примерах?</p>':'')+
      '<div class="row"><button data-next>'+(optional?'Ещё три задачи':'Следующая задача →')+'</button>'+
      (optional?'<button class="quiet" data-finish>Завершить серию</button>':'')+link('','К тренировкам')+'</div></section>');
    const button=host.querySelector('[data-next]');
    button.onclick=()=>{if (host.contains(button) && guarded()) draw(true);};
    if (optional) host.querySelector('[data-finish]').onclick=()=>update(item,()=>{
      if (!host.contains(button) || run.items.slice(3).some(attempted)) return;
      run.items=run.items.slice(0,3);
      run.extra=false;
      finishedView();
    });
    button.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function draw(focus=false,notesOpen=false) {
    if (finished(run)) return finishedView();
    const index=run.items.findIndex(x=>!completed(x)),item=run.items[index];
    const t=L.task(item), j=item.answers.length, s=t.steps[j], board=t.board;
    const expandable=!test && board && ['truth','square'].includes(board.kind);
    const scaffold=expandable && item.scaffolded;
    function feedbackFor(v) {
      const error=L.diagnose(s,v);
      if (!item.hint || !error.endsWith(s.hint)) return error;
      return error.slice(0,-s.hint.length).trim() || 'Пока не получилось. Сверь свой ход с подсказкой ниже.';
    }
    const message=item.lastError?feedbackFor(item.lastError):'';
    const prev=item.answers.map((v,i)=>'<li>'+fmt(t.steps[i].question)+' <strong>'+esc(display(v))+'</strong>'+
      (test?'':'<br>'+fmt(t.steps[i].explanation))+'</li>').join('');
    const taskName=test || route==='thinking'?label(route):title(item.id)+' · '+(item.solo?'Целиком':L.levels[item.level]);
    const total=run.items.length;
    const incomplete=route==='review' && requested && busyReview(run,requested);
    show((byTopic?link(id,'← К теме'):link('','← Все тренировки'))+
      (incomplete?'<p>У тебя уже есть черновик повторения. Сначала закончи эту задачу.</p>':'')+
      '<div class="lab-head"><p class="eyebrow">'+esc(taskName)+'</p>'+(total>1?'<span>Задача '+(index+1)+' из '+total+'</span>':'')+'</div>'+
      (whole?'':'<progress aria-label="Решено задач" max="'+total+'" value="'+index+'"></progress>')+
      (test?'<p class="small">Ответ фиксируется сразу. Разбор откроется после всей работы.</p>':
       item.solo?'<p class="small">Выбери способ сам. Если откроешь помощь, отметим её в результате.</p>':
       run.extra && index>=3?'<p class="small">Дополнительная практика после ошибки или подсказки.</p>':'')+
      '<article><h1>'+fmt(t.prompt)+'</h1>'+notebook(item,notesOpen || !!item.note && !focus && !j)+
      (prev?'<ol>'+prev+'</ol>':'')+
      '<form><fieldset><legend tabindex="-1">'+(item.solo?'':'<small>Шаг '+(j+1)+' из '+t.steps.length+'</small>')+
      fmt(s.question)+'</legend>'+controls(s,item.draft,fmt)+'</fieldset>'+
      '<div role="status" class="lab-error">'+esc(message)+'</div>'+
      (item.hint?'<aside class="lab-tip"><strong>Подсказка</strong><p>'+fmt(s.hint)+'</p></aside>':'')+
      (item.reveal?'<aside class="lab-solution"><strong>Разбор</strong><p>'+fmt(s.explanation)+'</p><p>Возможный ответ · '+fmt(s.kind==='set'?s.answer.join(' '):display(s.answer))+'</p></aside>':'')+
      '<div class="row"><button type="submit">'+(test?'Записать ответ':'Проверить')+'</button>'+
      (test||item.reveal?'':'<button type="button" class="quiet" data-help>'+(item.hint?'Показать разбор':'Подсказка')+'</button>')+
      (expandable&&!scaffold?'<button type="button" class="quiet" data-idea>'+(board.kind==='truth'?'Помощь · таблица':'Помощь · квадрат')+'</button>':'')+
      '</div></form>'+(scaffold?'<div class="p5-aid"></div>':'')+'</article>'+
      (byTopic?'<div class="lab-modes">'+bookLink(id)+(whole?link(id+'/2','Тренировка по шагам'):link('solo/'+id,'Решить целиком'))+'</div>':''));
    const form=host.querySelector('form'), notes=host.querySelector('.lab-notes');
    // A submitted step, a previous page or a stale tab must not act on the next item.
    const edit=fn=>{if (live && host.contains(form)) update(item,fn);};
    const note=notes.querySelector('textarea');
    note.oninput=()=>edit(()=>{item.note=note.value;});
    const feedback=form.querySelector('[role=status]');
    const clearError=()=>{delete item.lastError;feedback.textContent='';};
    if (scaffold) L.mountIdea(host.querySelector('.p5-aid'),board,item.scratch,value=>edit(()=>{item.scratch=value;}));
    if (board?.kind==='digits' && j>0 && s.kind==='set') L.digitPad(form.querySelector('input'),board.digits);
    form.oninput=()=>edit(()=>{
      item.draft=s.kind==='choice'?s.choices[Number(form.elements.value.value)]:form.elements.value.value;
      clearError();
    });
    form.querySelectorAll('[data-remove],[data-add]').forEach(b=>b.onclick=()=>edit(()=>{
      item.draft ||= [];
      if (b.hasAttribute('data-add')) item.draft.push(s.choices[b.dataset.add]);
      else item.draft.splice(Number(b.dataset.remove),1);
      clearError();draw(false,notes.open);
      host.querySelector('[data-add],button[type=submit]').focus({preventScroll:true});
    }));
    const idea=form.querySelector('[data-idea]');
    if (idea) idea.onclick=()=>edit(()=>{
      item.scaffolded=item.help=true;
      markDifficulty(item);
      draw(false,notes.open);
      host.querySelector('.p5-aid').scrollIntoView({block:'nearest'});
    });
    const help=form.querySelector('[data-help]');
    if (help) help.onclick=()=>edit(()=>{
      item.help=true;
      if (item.hint) {item.reveal=true;(item.revealSteps ||= []).push(j);}
      else {item.hint=true;(item.hintSteps ||= []).push(j);}
      markDifficulty(item);
      draw(false,notes.open);
      host.querySelector('aside:last-of-type').scrollIntoView({block:'nearest'});
    });
    form.onsubmit=ev=>{
      ev.preventDefault();
      edit(()=>{
        const v=Array.isArray(item.draft)?item.draft:(item.draft||'').trim();
        const invalid=L.syntax(s,v);
        if (invalid) {
          feedback.textContent=invalid+' Ответ не засчитан.';
          return;
        }
        const error=L.diagnose(s,v);
        if (!test && error) {
          item.wrong[j] ||= snapshot(v);
          item.lastError=snapshot(v);
          markDifficulty(item);
          feedback.textContent=feedbackFor(v);
          feedback.scrollIntoView({block:'nearest'});
          return;
        }
        item.answers.push(snapshot(v));
        delete item.draft;delete item.lastError;item.reveal=item.hint=false;
        if (!completed(item)) return draw(true);
        item.submittedDay=L.day();
        if (!test) L.record(data.stats,item,L.correct(item));
        if (single && !run.extra && !L.correct(item)) {
          run.extra=true;
          for (let n=0;n<3;n++) run.items.push(L.variant(id,item.level,past()));
        }
        if (test && finished(run)) {
          for (const x of run.items) L.record(data.stats,x,L.correct(x));
          data.scores[route.split('/')[1]]={score:run.items.filter(L.correct).length,total:run.items.length};
        }
        if (!test) globalThis.PetersonWorkshop?.visit('#lab/'+item.id);
        if (!test && !finished(run)) interlude(item,index,s.explanation);
        else draw(true);
      });
    };
    if (focus) {
      host.querySelector('legend').focus({preventScroll:true});
      if (!j) window.scrollTo(0,0);
      else host.querySelector('legend').scrollIntoView({block:'center'});
    }
  }
  if (route==='review' && run && !finished(run)) {
    if (!updateReview(run,requested)) {delete data.runs.review;run=undefined;}
    save();
  }
  if (run?.extra && run.items.slice(0,3).every(completed) && !run.items.slice(3).some(attempted)) {
    const last=run.items[2];
    interlude(last,2,L.task(last).steps.at(-1).explanation);
  } else if (run && !(route==='review' && finished(run) && L.due(data.stats).length)) draw();
  else start();
  return ()=>{live=false;};
}
L.mount=mount;
})();
