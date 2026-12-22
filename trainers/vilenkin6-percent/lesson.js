import './lesson-practice.js';
import './lesson-data.js';
import './lesson-core.js';

const $ = id => document.getElementById('lesson-'+id);
const html = (id,markup) => {if($(id).innerHTML!==markup) $(id).innerHTML=markup;};
const put = (id,text) => {if($(id).textContent!==text) $(id).textContent=text;};
const value = (id,text) => {if($(id).value!==text) $(id).value=text;};
const show = (id,visible) => {$(id).hidden=!visible;};
const btn = (action,text,options='') => '<button type="button" data-action="'+action+'" '+options+'>'+text+'</button>';
const ruleText = [
  ['Что такое процент?', 'Всё целое — это 100 %. Чтобы узнать, сколько процентов в одной дольке, раздели 100 % на число равных долек.'],
  ['Из процентов в дробь и обратно', 'Раздели число процентов на 100. Например, 12 % = 12/100 = 0,12. Обратно умножай на 100. Так, 0,6 = 60 %.'],
  ['Как узнать часть, целое или процент?', 'Например, 6 из 30 карандашей красные. Все 30 — это 100 %. Часть составит 30 : 100 · 20 = 6. Целое равно 6 : 20 · 100 = 30. В процентах получим 6 : 30 · 100 % = 20 %.'],
  ['Как составить пропорцию?', 'Если 6 карандашей из 30 красные, можно написать 6 : 30 = x : 100. Слева сравниваем количества, справа — проценты в том же порядке. Произведения крест-накрест равны, поэтому 30 · x = 6 · 100. Раздели обе части на 30.'],
  ['Проверь себя', 'Назови целое. Что составляет 100 %? Что нужно найти и в каких единицах? Если величина изменилась, проверь, от какой величины берут следующий процент.']
];

const layout = `
  <section class="lesson-head">
    <div><div class="edition">6 класс <span>·</span> Виленкин, часть 1</div><h1>Проценты и пропорции</h1></div>
    <div class="routes" aria-label="Набор заданий">
      <button type="button" id="lesson-short" data-action="short">Урок</button>
      <button type="button" id="lesson-full" data-action="full">Все задания</button>
    </div>
  </section>
  <nav id="lesson-tabs" aria-label="Этапы урока"></nav>
  <div class="lesson-status"><select id="lesson-task" aria-label="Выбрать задание"></select>
    <button type="button" data-action="summary" id="lesson-score"></button>
  </div>
  <section id="lesson-summary" hidden></section>
  <article id="lesson-card" tabindex="-1">
    <div class="lesson-body">
      <div class="lesson-copy">
        <div id="lesson-source"></div>
        <h2 id="lesson-title"></h2>
        <p id="lesson-prompt"></p>
        <strong id="lesson-mark"></strong>
      </div>
      <section id="lesson-model" hidden>
        <div id="lesson-chocolate"></div>
        <div class="tile-legend"><span id="lesson-count" aria-live="polite"></span>
          <button type="button" data-action="clear" id="lesson-clear">Снять всё</button></div>
      </section>
      <div class="solve">
        <ol id="lesson-history"></ol>
        <div id="lesson-table"></div>
        <form id="lesson-form" novalidate>
          <div id="lesson-step"></div>
          <label id="lesson-ask" for="lesson-answer"></label>
          <div id="lesson-controls"></div>
          <div id="lesson-numeric">
            <input id="lesson-answer" maxlength="24" autocomplete="off" spellcheck="false" aria-describedby="lesson-unit">
            <span id="lesson-unit"></span>
          </div>
          <div class="check-row">
            <button type="submit" id="lesson-check">Проверить</button>
            <button type="button" id="lesson-hint" data-action="hint">Подсказка</button>
          </div>
        </form>
        <p id="lesson-message" role="status"></p>
        <div id="lesson-help"></div>
        <button type="button" id="lesson-reveal" data-action="reveal"></button>
        <p id="lesson-solution"></p>
      </div>
    </div>
    <div class="lesson-nav">
      <button type="button" id="lesson-prev" data-action="prev">← Назад</button>
      <button type="button" id="lesson-again" data-action="again">Ещё раз</button>
      <button type="button" id="lesson-next" data-action="next"></button>
    </div>
  </article>
  <div id="lesson-tools">
    <button data-action="rule" id="lesson-rule" type="button" aria-controls="lesson-ruletext"></button>
    <div id="lesson-ruletext"></div>
    <label for="lesson-notes" id="lesson-notelabel"></label>
    <textarea id="lesson-notes" maxlength="160" rows="2" placeholder="Здесь можно записать вычисление или вопрос"></textarea>
  </div>
  <p id="lesson-foot"></p>`;

export function start(unit,embedded) {
  const M=window.TextbookMath, C=chocolateCore(chocolateTasks(unit),M);
  const params=new URLSearchParams(location.search);
  let state=C.initial(params.get('task'),params.get('all')==='1'),notify=()=>{},memoryOnly=false;
  const key='mx-percent-chocolate-v1';
  // The two participants only share the state supplied by the board.
  const personal = window===window.top;
  if(personal) {
    try {
      const saved=JSON.parse(sessionStorage.getItem(key));
      if(C.validateState(saved)) {
        if(params.has('task')||params.has('all')) state.work=saved.work;
        else state=saved;
      }
    } catch {memoryOnly=true;}
  }
  document.title='Проценты и пропорции от шоколадки до задач Виленкина · 6 класс | MathExam';
  document.body.classList.add('pct');
  const header=document.querySelector('.site-header');
  header.innerHTML=`<a class="brand" data-mathexam-home-link href="/"><span aria-hidden="true">%</span> MathExam</a>
    <nav><a href="/topics/procenty/">К теме</a>
      <a id="open-board" class="button-link"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 21l3-4m7 4-3-4M7 13l4-4 2 2 4-4"/></svg> На доску</a></nav>`;
  const root=document.getElementById('main');
  root.innerHTML=layout;
  put('short','Урок · '+C.main.length);
  put('full','Все задания · '+C.tasks.length);
  const go=id=>dispatch('task',id);
  function finished(t){return state.work[t.id].done.length===t.steps.length;}
  function path(){
    return '/trainers/vilenkin6-percent/index.html?lesson=chocolate&task='+state.taskId+(state.all?'&all=1':'');
  }
  function navigation(task,list) {
    const solved=list.filter(finished).length;
    $('short').setAttribute('aria-pressed',String(!state.all));
    $('full').setAttribute('aria-pressed',String(state.all));
    html('tabs',C.titles.map((name,g)=>{
      const set=list.filter(t=>t.group===g);
      const sel=(set.find(t=>!finished(t))||set[0]).id;
      return btn('task','<span>'+(set.every(finished)?'✓':g+1)+'</span> '+name,
        'data-value="'+sel+'" aria-current="'+(!state.summary&&g===task.group?'step':'false')+'"');
    }).join(''));
    const options=list.map((t,i)=>'<option value="'+t.id+'">'+(finished(t)?'✓ ':'')+(i+1)+' / '+list.length+' · '+
      (t.id.startsWith('book')?t.source.split(' · ')[1]+' · ':'')+M.esc(t.title)+'</option>').join('');
    html('task',options);value('task',task.id);
    put('score',state.summary?'К заданию →':'Решено '+solved+' из '+list.length+' →');
    show('summary',state.summary); show('card',!state.summary);show('tools',!state.summary);
    document.getElementById('open-board').href='../trainer-board.html?trainer='+encodeURIComponent(path());
    if(!state.summary) return;
    const next=list.find(t=>!finished(t)), extra=C.tasks.find(t=>!finished(t));
    html('summary','<h2>'+(next?'Ход работы':'Все задания решены')+'</h2><p>Решено '+solved+' из '+list.length+
      '. Для повторения выбери задание из списка.</p>'+list.map((t,i)=>{
        const w=state.work[t.id];
        const info=finished(t)?(w.helped?'С помощью':w.corrected?'С исправлением':'Верно'):w.done.length?'В работе':'К решению';
        return btn('task','<span>'+(i+1)+'. '+M.esc(t.title)+'</span><small>'+info+'</small>','data-value="'+t.id+'"');
      }).join('')+(next?btn('task','Продолжить →','class="primary" data-value="'+next.id+'"'):extra?btn('task','К дополнительным заданиям →','class="primary" data-value="'+extra.id+'"'):''));
  }
  function model(task,w,item) {
    const grid=task.grid, active=item?.kind==='mark';
    $('card').classList.toggle('has-grid',!!grid);
    show('model',!!grid);if(!grid){
      $('chocolate').replaceChildren();
      delete $('chocolate').dataset.task;
      return;
    }
    const bar=$('chocolate');
    const indices=task.fixed?Array.from({length:task.fixed},(_,i)=>i):C.parts(active?w.draft:w.done[0]);
    const columns=grid===100?10:grid===20?5:4;
    if(bar.dataset.task!==task.id){
      bar.dataset.task=task.id;
      bar.style.setProperty('--columns',columns);
      bar.innerHTML=Array.from({length:grid},(_,i)=>btn('pick','',
        'class="tile" data-value="'+i+'" aria-label="Долька '+(i+1)+' из '+grid+'"')).join('');
    }
    Array.from(bar.children).forEach((b,i)=>{
      b.disabled=!active;
      b.tabIndex=i===0?0:-1;
      b.setAttribute('aria-pressed',String(indices.includes(i)));
    });
    put('count','Выделено '+indices.length+' из '+grid);
    show('clear',active); $('clear').disabled=!indices.length;
  }
  function proportion(task,item,w){
    const ratio=task.steps.find(s=>s.kind==='ratio');
    show('table',!!item&&!!ratio&&item.kind!=='choice');
    if(item&&ratio&&item.kind!=='choice'){
      const [a,b,left,right]=ratio.rows;
      const [x,y,c,d]=ratio.terms;
      const [z,r]=task.id==='inverse'?[d,c]:[c,d];
      html('table','<table><thead><tr><th></th><th>'+left+'</th><th>'+right+'</th></tr></thead><tbody>'+
        '<tr><th scope="row">'+a+'</th><td>'+x+'</td><td>'+z+'</td></tr><tr><th scope="row">'+b+'</th><td>'+y+'</td><td>'+r+'</td></tr></tbody></table>');
    }
    if(item?.kind==='ratio'){
      const picked=C.parts(w.draft);
      const cell=n=>'<span class="'+(picked.length===n?'target':'')+'">'+(item.terms[picked[n]]||'…')+'</span>';
      const fraction=n=>'<div>'+cell(n)+cell(n+1)+'</div>';
      const sequence=[[2,1,3,0],[1,2,0,3],[3,0,2,1]][C.tasks.indexOf(task)%3];
      return '<div class="assemble" aria-label="Твоя пропорция">'+fraction(0)+' = '+fraction(2)+'</div>'+
        '<div class="pieces">'+sequence.map(i=>btn('pick',item.terms[i],'data-value="'+i+'" aria-pressed="'+picked.includes(i)+'"')).join('')+
        btn('clear','Сбросить',picked.length?'':'disabled')+'</div>';
    }
    if(item?.kind==='choice')return '<div class="alternatives">'+item.choices.map((c,i)=>
      btn('draft',M.esc(c),'data-value="'+i+'" aria-pressed="'+(w.draft===String(i))+'"')).join('')+'</div>';
    return '';
  }
  function render(){
    const view=C.current(state),{task,w,item}=view,list=C.route(state),idx=list.indexOf(task);
    navigation(task,list);
    if(state.summary)return;
    put('source',task.source);put('title',task.title);
    html('prompt',M.fmt(task.prompt));
    model(task,w,item);
    show('history',!!w.done.length);
    html('history',w.done.map((v,i)=>{
      const s=task.steps[i];
      let text=M.fmt(s.explain);
      if(s.kind==='ratio'){
        const terms=C.parts(v).map(n=>s.terms[n]);
        text=M.fmt(terms[0]+' : '+terms[1]+' = '+terms[2]+' : '+terms[3]+'.');
      }
      return '<li>'+text+'</li>';
    }).join(''));
    put('mark',item?.kind==='mark'?item.ask:'');
    show('form',!!item);
    html('controls',proportion(task,item,w));
    value('answer',item&&!item.kind?w.draft:'');
    if(item){
      put('step',task.steps.length>1?'Шаг '+(w.done.length+1)+' из '+task.steps.length:'');
      put('ask',item.ask);
      show('ask',item.kind!=='mark');
      $('ask').htmlFor=item.kind?'':'lesson-answer';
      show('numeric',!item.kind);

      $('answer').placeholder=item.format==='fraction'?'Например, 2/5':item.format==='decimal'?'Например, 0,6':'Твой ответ';
      $('answer').inputMode=item.format==='fraction'?'text':'decimal';
      put('unit',item.unit||'');
      $('hint').setAttribute('aria-expanded',String(w.hint));
      put('hint',w.hint?'Скрыть подсказку':'Подсказка');
    }
    const msg=C.feedback(view);
    show('message',!!msg);put('message',msg);$('message').dataset.status=w.message;
    show('help',w.hint);html('help',w.hint?M.fmt(item.hint):'');
    show('reveal',!!item&&w.misses>=2);
    put('reveal',w.reveal?'Скрыть разбор шага':'Разобрать этот шаг');
    show('solution',w.reveal);html('solution',w.reveal?M.fmt(item.explain):'');
    $('prev').disabled=!idx;
    show('again',!item);
    put('next',idx===list.length-1?'Итоги →':item?'Пропустить →':'Дальше →');
    $('next').classList.toggle('primary',!item);
    const rule=task.id==='inverse'?['Обратная пропорциональность','Объём заказа постоянный. Произведение числа станков на время работы не меняется. Если станков вдвое больше, они справятся вдвое быстрее.']:ruleText[task.group];
    $('rule').setAttribute('aria-expanded',String(state.rule));
    put('rule',(state.rule?'− ':'+ ')+rule[0]);
    show('ruletext',state.rule);html('ruletext',state.rule?M.fmt(rule[1]):'');
    put('notelabel',embedded?'Общие записи к задаче':'Мои вычисления');
    value('notes',w.note);
    put('foot',embedded?'В комнате видны общие ответы и подсказки. Зачёты в кабинете не меняются.':
      (personal&&!memoryOnly?'Работа сохраняется в этой вкладке. ':'Работа остаётся на странице до её закрытия. ')+'На доске откроется выбранное задание без личных ответов.');
  }
  function dispatch(action,val) {
    const before=state;
    if(action==='short'||action==='full'){
      if(state.all===(action==='full'))return;
      action='all';
    }
    if(action==='next'||action==='prev'){
      const list=C.route(state);
      val=list[list.indexOf(C.current(state).task)+(action==='next'?1:-1)]?.id;
      action=val?'task':'summary';
    }
    state=C.change(state,action,val);
    if(personal&&!memoryOnly)try{sessionStorage.setItem(key,JSON.stringify(state));}catch{memoryOnly=true;}
    render();notify();
    if(before.taskId!==state.taskId||before.summary!==state.summary||action==='again'||action==='all')root.scrollIntoView({block:'start'});
    if(action==='check'){
      const {item}=C.current(state);
      if(!item)$('next').focus({preventScroll:true});
      else if(!item.kind)$('answer').focus({preventScroll:true});
      if($('message').getBoundingClientRect().bottom>innerHeight)$('message').scrollIntoView({block:'nearest'});
    }
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||button.disabled)return;
    const {action,value}=button.dataset;
    dispatch(action,action==='pick'?Number(value):value);
    if(!button.isConnected && ['pick','draft'].includes(action))$('controls').querySelector('[data-value="'+value+'"]')?.focus({preventScroll:true});
  });
  $('chocolate').onkeydown=event=>{
    const bar=$('chocolate'), step=Number(bar.style.getPropertyValue('--columns'));
    const delta={ArrowDown:step,ArrowUp:-step,ArrowLeft:-1,ArrowRight:1}[event.key];
    if(!delta)return;
    event.preventDefault();
    bar.children[Number(event.target.dataset.value)+delta]?.focus();
  };
  $('task').onchange=e=>go(e.target.value);
  $('answer').oninput=e=>dispatch('draft',e.target.value);
  $('notes').oninput=e=>dispatch('note',e.target.value);
  $('form').onsubmit=e=>{e.preventDefault();dispatch('check');};
  function applyState(next) {
    const old=state;
    state=C.normalize(next);render();
    if(old.taskId!==state.taskId||old.summary!==state.summary)root.scrollIntoView({block:'start'});
  }
  const getState=()=>C.normalize(state);
  window.ChocolateBoard={getState,validateState:C.validateState};
  window.getBoardTrainerState=getState;
  window.applyBoardTrainerState=applyState;
  render();
  window.MathExamBoard.register({id:'vilenkin6-percent',version:'1.0.0',stateSchemaVersion:1,parentOrigin:location.origin,
    getState,applyState,subscribe(callback){notify=callback;return()=>{notify=()=>{};};}});
}
