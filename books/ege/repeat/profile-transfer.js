/* Extra practice uses the published exact answer checker. Nothing here reads or
   writes the queue, the lesson draft, the student's score or the calendar. */
(function(root) {
  'use strict';
  const B=root.MERepeat, examples=root.MEProfileExamples;
  if (!B || !examples) return;
  const address=(n,i)=>'?level=profile&skill='+n+'-'+(i+1);
  const example=(n,i)=>examples[n+'/'+i];
  const path=/^([1-9]|1[0-9])-([1-3])$/;
  function locate(params) {
    if (params.has('sheet') || !params.has('skill') || params.get('level')!=='profile') return null;
    const hit=path.exec(params.get('skill'));
    if (!hit || params.getAll('skill').length!==1 || params.getAll('level').length!==1) return false;
    return {n:+hit[1],index:hit[2]-1};
  }

  const layout={
    number:['Запиши число. Для дроби используй клавишу /, для десятичной части — запятую.','−/'],
    list:['Разделяй числа точкой с запятой. Например, два числа можно ввести так — 3; −1/2.','−/;'],
    digits:['Запиши цифры подряд в нужном порядке.',''],
    set:['Между границами ставь «;». Для объединения используй ∪, отдельную точку запиши в фигурных скобках.','([]);∪−∞{}/']
  };
  function preview(text) {
    const s=text.trim().replace(/\s*\/\s*/g,'/').replace(/[u∪]/g,'U');
    if (!s || s.length>160 || !/^[0-9\s.,;(){}[\]∞U−+\-/]+$/.test(s) || !s.includes('/')) return '';
    // Never draw only a suffix of a malformed fraction, or drop a minus sign.
    if (/[.,]\d*\/|\/[-+−]|\/\d*[.,/]|\/\//.test(s)) return '';
    return B.format(s);
  }

  // Report only a verifiable discrepancy. Equivalent fractions, intervals and
  // permutations must first pass through the same checker as the original task.
  function listComma(step,s) {
    return step.kind==='list' && step.a.includes(';') && s.includes(',') &&
      !s.includes(';') && !/\d\s+\d/.test(s);
  }
  function advice(step,raw,check) {
    if (check.ok) return '';
    if (check.specific) return check.message;
    const s=raw.trim();
    if (!s) return 'Введи ответ, затем нажми «Проверить».';
    if (listComma(step,s))
      return 'Запятая отделяет десятичную часть. Если вводишь несколько чисел, поставь между ними «;».';
    if (check.invalid) {
      if (/\/\s*[+−-]?0+(?=[;\s)\]}∪Uu]|$)/.test(s))
        return 'В знаменателе стоит ноль. Проверь знаменатель дроби перед отправкой.';
      if (step.kind==='set' && /\[\s*[-−]∞|∞\s*\]/.test(s))
        return 'Бесконечность не входит в промежуток. Поставь возле неё круглую скобку.';
      return check.message;
    }
    if (step.kind==='list') {
      const values=s.replace(/^[{]|[}]$/g,'').replace(/\s*\/\s*/g,'/').split(s.includes(';')?';':/\s+/);
      const target=step.a.split(';');
      const inside=(a,b)=>a.every(x=>b.some(y=>B.same(x,y)));
      if (values.length<target.length && inside(values,target))
        return 'Все записанные числа подходят. Проверь, все ли случаи ты рассмотрел.';
      if (values.length>target.length && inside(target,values))
        return 'В списке есть лишнее число. Проверь каждое по исходному условию и ограничениям.';
    }
    if (step.kind==='set' && s.length<=160) {
      const flip={'[':'(',']':')','(': '[',')':']'};
      for (let j=0;j<s.length;j++) {
        const ch=s[j];
        if (!flip[ch]) continue;
        if (B.same(s.slice(0,j)+flip[ch]+s.slice(j+1),step.a,'set'))
          return 'Проверь одну из границ. Подставь её в исходное условие и реши, нужна ли круглая или квадратная скобка.';
      }
    }
    return step.hint;
  }

  function field(step,mode) {
    const k=step.kind||'number', [info,keys]=layout[k];
    const label=mode==='retry'?'Проверь себя ещё раз':'Твой ответ';
    return `<form class="small-check ${mode}" novalidate>
      <label class="heading">${label}
        <input type="text" maxlength="600" autocomplete="off" spellcheck="false"
          inputmode="${k==='digits'?'numeric':k==='number'?'decimal':'text'}">
      </label>
      ${keys?`<div class="pad">${[...keys].map(t=>`<button type="button" class="symbol" data-ins="${t}">${t}</button>`).join('')}</div>`:''}
      <div class="note">${info}</div>
      <div class="micro-preview" hidden></div>
      <div class="line">
        <button class="primary" type="submit">${mode==='retry'?'Проверить шаг':'Проверить'}</button>
        <button class="plain" type="button" data-help>Подсказка</button>
      </div>
      <div class="micro-status" role="status" hidden></div>
      <div class="micro-hint" hidden></div>
      <button class="plain" type="button" data-reveal hidden>Разобрать решение</button>
      <div class="micro-why" hidden></div>
    </form>`;
  }
  function repair(step,i,at) {
    return `<div class="micro" data-n="${i.n}" data-index="${i.index}" data-at="${at}">${field(step,'retry')}</div>`;
  }
  function question(n,index) {
    const t=example(n,index);
    return `<div class="micro micro-example" data-n="${n}" data-index="${index}">
      <div class="micro-prompt"><p class="question">${t.q}</p>
        ${t.svg?'<div class="figure">'+t.svg+'</div>':''}
        ${t.proofCheck?'<p class="note">Обоснуй ответ в тетради. После проверки сверь своё рассуждение с решением.</p>':''}
      </div>${field(t,'transfer')}</div>`;
  }
  function more(i) {
    const {n,index}=i;
    if (!example(n,index)) return '';
    return `<details class="more-example"><summary>Применить приём на другом примере</summary>
      ${question(n,index)}<div class="note">Для себя · без изменения результата</div>
      <a class="lesson" href="${address(n,index)}" target="_blank" rel="noopener">Открыть пример отдельно ↗</a></details>`;
  }
  function solution(step) {
    return `<strong>Ответ</strong> <span class="micro-answer">${B.format(step.a)}</span>
      <p>${step.why}</p>${step.proofCheck?`<div class="proof-check"><strong>Для самопроверки</strong><br>${step.proofCheck}</div>`:''}`;
  }
  function bind(host) {
    for(const form of host.querySelectorAll('form.small-check')) {
      const {n,index,at}=form.closest('.micro').dataset;
      const main=B.get('profile',+n,+index);
      const step=at===undefined?example(+n,+index):(main.steps[+at]||main.end);
      const get=q=>form.querySelector(q);
      const input=get('input'), status=get('[role=status]'), help=get('[data-help]'),
        hint=get('.micro-hint'), reveal=get('[data-reveal]'), why=get('.micro-why'),
        formatted=get('.micro-preview');
      let assisted=false, wrong=false, solved=false;
      function note(message,ok=false) {
        status.hidden=false;
        status.className='micro-status '+(ok?'success':'tip');
        status.innerHTML=message;
        status.scrollIntoView({block:'nearest'});
      }
      function explain() {
        why.innerHTML=solution(step);
        why.hidden=false;
        help.hidden=hint.hidden=reveal.hidden=true;
      }
      function freeze() {
        solved=true;
        input.readOnly=true;
        for(const button of form.querySelectorAll('button')) button.hidden=true;
        const pad=get('.pad');
        if (pad) pad.hidden=true;
      }
      function update() {
        status.hidden=true;
        input.removeAttribute('aria-invalid');
        formatted.innerHTML=preview(input.value);
        formatted.hidden=!formatted.innerHTML;
      }
      input.addEventListener('input',update);
      form.addEventListener('click',e=>{
        const b=e.target.closest('button');
        if (!b || solved) return;
        if (b.dataset.ins) {
          if (input.value.length>=600 && input.selectionStart===input.selectionEnd) return;
          input.setRangeText(b.dataset.ins,input.selectionStart,input.selectionEnd,'end');
          input.focus({preventScroll:true}); update();
        } else if (b===help) {
          assisted=true;
          if (status.innerHTML===step.hint) status.hidden=true;
          hint.innerHTML=step.hint;
          hint.hidden=false; help.hidden=true;
          reveal.hidden=false;
          hint.scrollIntoView({block:'nearest'});
          input.focus({preventScroll:true});
        } else if (b===reveal) {
          if (!assisted) return;
          freeze(); explain();
          note('Разбор открыт. Сравни каждый шаг со своей записью.');
        }
      });
      form.addEventListener('submit',e=>{
        e.preventDefault();
        e.stopPropagation();
        if (solved) return;
        const result=B.check(input.value,step);
        if (result.ok) {
          freeze(); explain();
          const text=assisted?'Верно после подсказки.':wrong?'Верно после исправления.':'Ответ верный.';
          note(text+(step.proofCheck?' Теперь проверь обоснование.':''),true);
          return;
        }
        if (!result.invalid && !listComma(step,input.value)) wrong=true;
        input.setAttribute('aria-invalid','true');
        const message=advice(step,input.value,result);
        if (!result.invalid && !result.specific && message===step.hint) {
          assisted=true;
          help.hidden=true; reveal.hidden=false;
          hint.innerHTML=step.hint; hint.hidden=false;
          note('Пока не получилось. Попробуй ещё раз с подсказкой ниже.');
        } else note(message);
        input.focus({preventScroll:true});
      });
    }
  }
  function shortcuts() {
    return `<div class="profile-extras"><strong>Хочу отработать один номер</strong>
      <div class="line"><a class="lesson" href="${address(1,0)}">Часть 1 · №1–12</a>
      <a class="lesson" href="${address(13,0)}">Часть 2 · №13–19</a></div></div>`;
  }
  function standalone(host,choice) {
    if (!choice || !example(choice.n,choice.index)) {
      host.innerHTML='<section class="card"><h1>Пример не найден</h1><p>Выбери часть профильного ЕГЭ.</p>'+shortcuts()+'</section>';
      return;
    }
    const {n,index}=choice, task=B.get('profile',n,index);
    const link=(number,i,label,current)=>`<a href="${address(number,i)}" ${current?'aria-current="page"':''}>${label}</a>`;
    const numbers=(min,max)=>Array.from({length:max-min+1},(_,k)=>{
      const m=min+k;
      return `<option value="${m}" ${m===n?'selected':''}>№${m} · ${B.get('profile',m,0).topic}</option>`;
    }).join('');
    document.title='№'+n+' · '+task.topic+' · Пример '+(index+1)+' | MathExam';
    host.innerHTML=`<section class="card mini-lesson">
        <div class="line mini-bar"><a href="?level=profile">← К тренировке</a>
          <span class="kicker">Часть ${n<=12?1:2} · Пример ${index+1} из 3</span></div>
        <h1>№${n} · ${task.topic}</h1>
        <div class="line mini-menu"><label for="skill-number">Сменить номер</label>
          <select id="skill-number"><optgroup label="Часть 1">${numbers(1,12)}</optgroup><optgroup label="Часть 2">${numbers(13,19)}</optgroup></select>
          <nav aria-label="Пример по теме">${[0,1,2].map(i=>link(n,i,i+1,i===index)).join('')}</nav>
        </div>
        ${question(n,index)}
        <div class="line separate mini-bar"><a href="${address(n,index)}">Начать заново</a>
          ${index<2?link(n,index+1,'Другой пример →',false):
            n===19?'<a href="?level=profile">К трём задачам →</a>':link(n+1,0,'К №'+(n+1)+' →',false)}</div>
      </section>`;
    host.querySelector('#skill-number').addEventListener('change',e=>{
      location.href=address(+e.target.value,0);
    });
    bind(host);
  }
  const api={address,locate,listComma,example,more,repair,shortcuts,standalone,bind,advice,preview};
  root.MEProfileTransfer=api;
  if (typeof module!=='undefined' && module.exports) module.exports=api;
})(globalThis);
