/* Extra tasks have separate records. The atlas journal remains authoritative
   for the six stages. Never count a demo, a hint or a repeated attempt there. */
(function () {
  'use strict';
  const storageKey='MathExam.similarity.v1.';
  const day=86400000;
  function number(raw){
    const clean=raw.trim().replace(/−/g,'-').replace(/,/g,'.').replace(/\s*\/\s*/g,'/');
    if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(clean))return null;
    const parts=clean.split('/').map(Number);
    const n=parts[0]/(parts[1]??1);
    return Number.isFinite(n)?n:null;
  }
  function response(task,raw){
    if(task.choices&&!task.choices.some((_,index)=>String(index)===raw))return null;
    const result=number(raw);
    if(result===null)return null;
    return {right:Math.abs(result-task.answer)<1e-8, value:result};
  }
  function session(demo){
    const memory=new Map();
    function open(id,initial){
      const key=storageKey+id;
      let first=null, warning='', stored=null;
      if(!demo)try{
        first=localStorage.getItem(key);
        if(first!==null){
          stored=JSON.parse(first);
          if(initial.accepted===''&&stored&&typeof stored==='object'&&!('accepted' in stored)){
            stored.accepted=stored.done&&stored.checked?stored.draft:'';
          }
          if(!stored||Object.keys(initial).some(k=>typeof stored[k]!==typeof initial[k]||
              (typeof stored[k]==='string'&&stored[k].length>2000)||
              ((k==='done'||k==='at')&&stored[k]>8640000000000000-3*day)||
              (typeof stored[k]==='number'&&(!Number.isSafeInteger(stored[k])||stored[k]<0))))throw Error();
        }
      }catch(_){
        stored=null;
        warning='Не удаётся прочитать запись. Работа останется только в этой вкладке до перезагрузки.';
      }
      const draft=memory.get(key);
      // Failed and conflicting edits can be recovered until the tab closes.
      const state=draft?.state||Object.fromEntries(Object.entries(initial).map(([k,v])=>[k,stored?.[k]??v]));
      if(draft)warning=draft.warning;
      function save(){
        if(!demo&&!warning){
          try{
            if(localStorage.getItem(key)!==first){
              warning='Запись изменилась в другой вкладке. Там сохранилась её версия. Скопируй свой ответ отсюда до перезагрузки.';
            }else{
              const next=JSON.stringify(state);
              localStorage.setItem(key,next);
              first=next;
            }
          }catch(_){
            warning='Сохранение недоступно. Скопируй ответ перед выходом из этой вкладки.';
          }
        }
        if(demo||warning)memory.set(key,{state,warning});
        return warning;
      }
      return {state,get warning(){return warning;},save};
    }
    return {open,demo};
  }
  const blank={draft:'',checked:false,attempts:0,helped:false,solution:false,hint:false,done:0,first:false,spaced:false};
  const record=(journal,p,i)=>journal.open('p'+p+'.'+i,{...blank,accepted:''});
  // Record the first correct submission separately. Editing the current
  // answer later must not reschedule a completed three-day check.
  function solved(task,row){
    return !!(row.attempts&&row.done&&response(task,row.accepted)?.right);
  }
  const due=timestamp=>timestamp+3*day;
  // A preview counts as exposure even if the pupil leaves the answer blank.
  // Once the waiting period ends, use a different condition in that case.
  function schedule(journal,n){
    const source=record(journal,n,0),first=source.state;
    const visit=journal.open('visit.'+n,{at:0});
    const date=!source.warning&&solved(SimPractice[n][0],first)?due(first.done):0;
    const ready=!!date&&Date.now()>=date;
    // If the exposure marker alone was lost, an earlier draft or hint
    // still proves that this is a familiar question.
    const seen=ready&&!visit.state.at&&record(journal,n,1).state;
    const earlier=seen&&(seen.draft||seen.attempts||seen.helped)&&(!seen.done||seen.done<date);
    const fresh=ready&&!journal.demo&&!!(earlier||visit.state.at&&visit.state.at<date);
    return {date,ready,fresh,visit,source};
  }
  function summary(journal,n){
    const {fresh,date,visit}=schedule(journal,n);
    return SimPractice[n].map((t,i)=>{
      const alternate=i&&fresh;
      const entry=record(journal,n,alternate?2:i),r=entry.state;
      const correct=solved(alternate?SimReserve[n]:t,r);
      const warning=entry.warning||(i&&visit.warning);
      return {solved:correct,draft:!!r.draft,opened:r.helped||!!r.attempts,warning,helped:r.helped,
        done:correct&&!warning?r.done:0,first:correct&&!warning&&r.first,
        spaced:correct&&!warning&&r.first&&r.spaced&&!!date&&r.done>=date};
    });
  }
  function practice(host,journal,n,i,link,preview=false){
    const {date,ready,fresh,visit,source}=schedule(journal,n);
    const alternate=i===1&&(fresh||preview);
    const task=alternate?SimReserve[n]:SimPractice[n][i];
    const stack=record(journal,n,alternate?2:i),r=stack.state;
    if(i&&!journal.demo&&!visit.state.at&&!alternate){
      visit.state.at=Date.now();
      visit.save();
    }
    const warning=()=>stack.warning||(i?(visit.warning||source.warning):'');
    const spaced=i===1&&ready&&!journal.demo&&!warning();
    const when=i===0?'Сначала попробуй без подсказки.':
      warning()?'Историю повторения проверить не удалось. Эта попытка тренировочная.':
      journal.demo?'В личном уроке эту задачу стоит решить через три дня.':
      !date?'Это проба. После первой задачи и трёх дней ожидания у тебя будет другой вариант.':
      !ready?'Для проверки через три дня вернись '+new Date(date).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'. Пока можно потренироваться.':
      alternate?'Первый вариант уже знаком. Попробуй новую задачу на ту же идею.':'Проверь, что помнишь без образца.';
    host.innerHTML=`<section class="sm-practice" data-version="${alternate?2:i}">
      <nav class="sm-pager" aria-label="Задания пункта">
        <a href="${link(n)}">← К опыту ${n}</a>
        <a href="#practice${n}" ${!i?'aria-current="page"':''}>Задача</a>
        <a href="#repeat${n}" ${i?'aria-current="page"':''}>Повтор</a>
      </nav>
      <div class="sm-split">
        <div class="sm-board"><div class="sm-instrument">Пункт ${n} · ${i?'Проверка через 3 дня':'Задача на перенос'}</div>
        <figure>${task.svg}</figure></div>
        <div class="sm-copy">
          <h2 tabindex="-1">${task.title}</h2><p>${task.prompt}</p>
          <form class="sm-response">
            ${task.choices?`<fieldset><legend>${task.label}</legend>
              ${task.choices.map((c,index)=>`<label><input name="reply" type="radio" value="${index}"><span>${c}</span></label>`).join('')}</fieldset>`:
              `<label>${task.label}<input type="text" inputmode="decimal" name="reply" maxlength="80" autocomplete="off" spellcheck="false" placeholder="Число или дробь"></label>`}
            <div class="sm-buttons"><button class="primary" type="submit">Проверить</button>
            <button type="button" data-hint>Подсказка</button></div>
          </form>
          <div class="sm-feedback" role="status"></div>
          <p class="sm-hint" hidden></p>
          <details class="sm-solution"><summary>Разобрать решение</summary><p></p></details>
          <div class="sm-warning" role="alert"></div>
          ${alternate&&!journal.demo?'<details class="sm-previous"><summary>Мой ранний вариант</summary><div></div></details>':''}
          <p class="sm-fine">${when} Ответы здесь не меняют оценку за урок.${journal.demo?' Идёт показ без сохранения.':' Записи этих задач хранятся отдельно от файла прогресса.'}</p>
        </div>
      </div></section>`;
    const q=s=>host.querySelector(s), form=q('form'), notice=q('.sm-warning'), feedback=q('.sm-feedback'), hint=q('.sm-hint'), solution=q('.sm-solution');
    const save=()=>{
      stack.save();
      notice.textContent=warning();
      if(stack.warning&&r.first){
        r.first=false;r.spaced=false;
        if(r.checked)label('Верно в этой вкладке. Запись в журнале не изменилась.','sm-good');
      }
    };
    const label=(text,kind='')=>{feedback.className='sm-feedback '+kind;feedback.textContent=text;};
    function review(){
      if(!r.checked){label('');return;}
      const check=response(task,r.draft);
      if(!check)return;
      if(!check.right){
        label(task.wrong[String(check.value)]||task.retry,'sm-error');
      }else{
        const msg=journal.demo?'Верно. Режим показа.':stack.warning?
          'Верно в этой вкладке. Запись в журнале не изменилась.':warning()?
          'Верно. Тренировочная попытка.':r.first&&r.attempts===1?
          'Верно с первой попытки без подсказки.'+(r.spaced&&spaced&&r.done>=date?' Проверка через три дня пройдена.':i&&!spaced?' Это ранняя проба.':''):
          r.helped?'Верно после помощи. Запиши решение своими словами.':'Верно после повторной попытки.';
        label(msg,'sm-good');
        const a=document.createElement('a');
        a.href=!i?'#repeat'+n:n===75?'#final':link(n+1);
        a.textContent=!i?'Вторая задача →':n===75?'Финал главы →':'К пункту '+(n+1)+' →';
        feedback.append(' ',a);
      }
    }
    if(task.choices){
      form.querySelectorAll('input').forEach(input=>input.checked=input.value===r.draft);
    }else form.elements.reply.value=r.draft;
    function reflectHint(){
      q('[data-hint]').setAttribute('aria-expanded',String(r.hint));
      q('[data-hint]').textContent=r.hint?'Убрать подсказку':'Подсказка';
      hint.hidden=!r.hint;
      hint.textContent=r.hint?task.hint:'';
    }
    function edit(){
      const next=form.elements.reply.value;
      if(r.draft===next)return;
      const same=r.checked&&!task.choices&&response(task,next)?.value===response(task,r.draft)?.value;
      r.draft=next;
      if(same){save();return;}
      r.checked=false;
      review();save();
    }
    form.oninput=edit;
    form.onchange=edit;
    form.onsubmit=event=>{
      event.preventDefault();
      edit();
      const info=response(task,r.draft);
      if(!info){label(task.choices?'Выбери один ответ.':'Введи число или дробь, например 2/5. Запиши единицы только в тетради.','sm-error');return;}
      if(r.checked){review();return;}
      r.attempts++;
      r.checked=true;
      r.helped=r.helped||solution.open;
      if(info.right&&!solved(task,r)){
        r.done=Date.now();
        r.accepted=r.draft;
        r.first=!r.helped&&r.attempts===1;
        const now=schedule(journal,n);
        r.spaced=r.first&&spaced&&now.ready&&now.date===date&&now.fresh===alternate&&!now.visit.warning;
      }
      review();save();
    };
    q('[data-hint]').onclick=()=>{
      r.hint=!r.hint;
      if(r.hint)r.helped=true;
      reflectHint();save();
    };
    const prior=q('.sm-previous div');
    if(prior){
      const original=SimPractice[n][1], saved=record(journal,n,1).state;
      const text=original.choices?original.choices[Number(saved.draft)]:saved.draft;
      prior.innerHTML='<div class="sm-board"><figure>'+original.svg+'</figure></div><p>'+original.prompt+'</p><p></p>';
      prior.lastElementChild.textContent=saved.draft?'Твой ввод тогда — '+text:'Ответа пока не было.';
    }
    notice.textContent=warning();
    reflectHint();review();
    solution.open=r.solution;
    if(r.solution)q('.sm-solution p').innerHTML=task.solution;
    solution.ontoggle=()=>{
      if(solution.open===r.solution)return;
      r.solution=solution.open;
      if(r.solution)r.helped=true;
      q('.sm-solution p').innerHTML=r.solution?task.solution:'';
      save();
    };
  }
  window.SimRecords={session,number,response,practice,summary,due};
})();
