(function(){
  'use strict';
  const $=s=>document.querySelector(s);
  const {build,matches,show}=MckoBank;
  const links=[...document.querySelectorAll('.run')];
  const key='mathexam.mcko.practice.v1.';
  let local=true;
  function get(k){
    try{return JSON.parse(localStorage.getItem(key+k))}catch{ return null }
  }
  function put(k,obj){
    try{localStorage.setItem(key+k,JSON.stringify(obj))}catch{local=false}
    if(!local && $('#saving')) $('#saving').textContent='Память браузера недоступна. Результаты останутся до закрытия страницы.';
  }
  const idOf=l=>new URL(l.href).searchParams.get('work');
  const label=l=>parseInt(l.dataset.plan)+' класс · '+l.dataset.title;
  for(const l of links) l.setAttribute('aria-label',label(l)+' · '+l.querySelector('span').textContent);
  function catalogue(){
    const resume=$('#resume');
    resume.replaceChildren();
    for(const l of links){
      l.querySelector('.status')?.remove();
      const state=get(idOf(l));
      if(!Array.isArray(state?.items))continue;
      const count=state.items.filter(item=>item?.done).length;
      const note=document.createElement('span');
      note.className='status';
      note.textContent=`Решено ${count} из ${l.dataset.size}`;
      l.append(note);
      if(get('last')===idOf(l)){
        const a=document.createElement('a');
        a.href=l.href;
        a.textContent=`${count==l.dataset.size?'Посмотреть результат':'Продолжить'} · ${label(l)} →`;
        resume.append(a);
      }
    }
  }
  const params=new URLSearchParams(location.search);
  const id=params.get('work');
  const link=links.find(l=>idOf(l)===id);
  if(!link){
    catalogue();
    window.addEventListener('pageshow',catalogue);
    return;
  }
  // Keep the floating launcher clear of the feedback and review links on narrow screens.
  window.addEventListener('DOMContentLoaded',()=>{
    const host=$('#maxexam-public-assistant');
    if(!host?.shadowRoot)return;
    const style=document.createElement('style');
    style.textContent=`.launcher{position:static;box-shadow:none;min-height:44px;padding:6px 10px}
      .launcher-label span{display:none}
      @media(max-width:700px){.launcher{width:44px;height:44px;padding:5px}.launcher-label{display:none}}`;
    host.shadowRoot.append(style);
    $('header nav').append(host);
  });
  const root=$('#work');
  $('#catalog').hidden=true;
  root.hidden=false;
  const {labels,reviewLink,exercises,setupPrint}=MckoPracticeTools;
  const original=build(link.dataset);
  const topic=original.find(item=>item.id===params.get('topic'));
  const grade=link.closest('article');
  const repeats=topic ? exercises(topic,[
    ...links.filter(l=>grade.contains(l)),...links.filter(l=>!grade.contains(l))
  ]) : [];
  const repeating=repeats.length>0;
  const tasks=repeating?repeats:original,total=tasks.length;
  const practiceLink=t=>repeating?'':reviewLink(t,id);
  const fresh=()=>({index:0,items:tasks.map(t=>({id:t.id}))});
  let state=repeating?fresh():get(id);
  if(!Array.isArray(state?.items)||state.items.length!==total||
      !Number.isInteger(state.index)||state.index<0||state.index>=total||
      tasks.some((t,i)=>state.items[i]?.id!==t.id)) state=fresh();
  const save=()=>{if(!repeating)put(id,state)};
  const name=repeating?labels.retry(topic):label(link);
  const openPrint=repeating?null:setupPrint({
    id,name,duration:link.querySelector('span').textContent,tasks,figure
  });
  document.title=name+' · МЦКО — MathExam';
  const back=repeating?`<a href="?work=${id}">${labels.back}</a>`:
    `<a href="./#${grade.id}">← К выбору работы</a>`;
  const solved=()=>state.items.filter(r=>r.done).length;
  const independent=r=>r.done&&!r.help&&!r.errors&&!r.reveal;

  // Only internal numeric data and fixed labels enter the drawing.
  function figure(f){
    if(!f)return '';
    const text=(x,y,s)=>`<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
    const path=d=>`<path d="${d}" stroke="currentColor" stroke-width="2" fill="none"/>`;
    let body='',alt='';
    if(f.bars){
      alt='Выдача книг по дням с понедельника по четверг: '+f.bars.join(', ');
      body=f.bars.map((v,i)=>{
        const h=84*v/Math.max(...f.bars),x=44+i*77;
        return `<g class="bar${[1,3].includes(i)?' target':''}"><rect x="${x-19}" y="${117-h}" width="38" height="${h}" rx="4"/>${text(x,109-h,v)+text(x,137,['Пн','Вт','Ср','Чт'][i])}</g>`;
      }).join('')+path('M12 117H306');
    }else if(f.axis){
      const [x,k]=f.axis;
      alt=`Шесть равных промежутков от ${x} до ${x+6*k}. Точка A на четвёртом делении после начала.`;
      body=path('M14 73H306l-8 -5m8 5l-8 5')+Array.from({length:7},(_,i)=>path(`M${28+i*43} 67v12`)).join('')+
        text(28,100,x)+text(286,100,x+6*k)+text(200,54,'A')+'<circle cx="200" cy="73" r="6" fill="#c46224"/>';
    }else if(f.line){
      const [b,m]=f.line;
      alt=`Прямая через A(0; ${b}) и B(3; ${b+3*m})`;
      body=path('M42 12V126H298 M42 12l-4 7m4 -7l4 7 M298 126l-7 -4m7 4l-7 4')+
        text(25,19,'y')+text(304,142,'x')+text(28,143,'0')+text(195,143,'3');
      const y=126-94*b/(b+3*m);
      body+=path(`M42 ${y}L195 32l34 ${-34*(y-32)/153}`)+
        `<path d="M42 32H195V126" stroke="#688980" stroke-dasharray="4 4" fill="none"/>`+
        text(22,y+5,b)+text(22,38,b+3*m)+text(56,y+19,'A')+text(207,48,'B')+
        `<circle cx="42" cy="${y}" r="4"/><circle cx="195" cy="32" r="4"/>`;
    }else{
      const [w,h]=f.rect||f.triangle;
      const scale=Math.min(202/w,95/h),dx=w*scale,dy=h*scale,left=160-dx/2;
      alt=(f.rect?'Прямоугольник со сторонами ':'Прямоугольный треугольник с катетами ')+w+' и '+h;
      body=path(`M${left} 117h${dx}${f.rect?'v-'+dy:''}L${left} ${117-dy}Z`)+path(`M${left} 107h10v10`)+text(160,138,w)+text(left-18,117-dy/2,h);
    }
    return `<svg class="figure" viewBox="0 0 320 148" role="img" aria-label="${alt}">${body}</svg>`;
  }

  function nav(){
    return state.items.map((r,i)=>`<button data-go="${i}" class="num ${independent(r)?'clean':r.done?'helped':r.errors||r.help?'attempt':''}" ${!state.summary&&i===state.index?'aria-current="step"':''}
      aria-label="Задание ${i+1}, ${independent(r)?'самостоятельно':r.done?'решено с помощью или повтором':'не решено'}">${i+1}</button>`).join('');
  }
  function wrong(value,expected,t,step){
    if(matches(value,expected)===null) return 'Введи число без единиц. Для дроби используй запись 3/4 или 0,75. Знаменатель не может быть нулём.';
    if(!step&&matches(value,t.step))return 'Это верный промежуточный результат. '+t.next;
    const opposite=Array.isArray(expected)?[-expected[0],expected[1]]:-expected;
    if(matches(value,opposite))return 'Величина верная, но знак противоположный. '+(step?t.hint:t.next);
    if(Array.isArray(expected)&&matches(value,expected[0]))return 'Получился числитель. Проверь, на какое число его нужно разделить. '+(step?t.hint:t.next);
    if(step)return 'Пока не сходится. '+t.hint;
    return 'Пока не сходится. '+(state.items[state.index].stepDone?t.next:t.prompt+' Можно проверить этот шаг отдельно.');
  }
  function form(part,prompt,caption,done){
    return `<form id="${part}" novalidate>
      <label for="${part}-field">${prompt}</label>
      <div class="enter"><input maxlength="52" autocomplete="off" spellcheck="false" id="${part}-field" ${done?'readonly':''}>
      ${done?'':`<button type="submit">${caption}</button>`}</div>
      <div role="status" class="feedback"></div></form>`;
  }
  function render(focus){
    const {index,items}=state,r=items[index],t=tasks[index],count=solved();
    const done=count===total;
    const remaining=items.findIndex(v=>!v.done);
    const heading=`<div class="toolbar">${back}<span id="saving">${repeating?labels.repeatNote:'Сохраняется в браузере'}</span>
      ${openPrint?`<button class="quiet" id="print-work">${labels.print}</button>`:''}</div>
      <div class="sheet-head"><div><small>МЦКО · Практика MathExam</small>
      <h1>${name}</h1></div><strong>${count} из ${total} решено</strong></div>
      <progress value="${count}" max="${total}" aria-label="Решено заданий"></progress>
      <nav class="steps" aria-label="Задания">${nav()}</nav>`;
    if(state.summary){
      const own=items.filter(independent).length;
      root.innerHTML=heading+`<section class="paper"><h2 tabindex="-1">${done?'Работа завершена':'Промежуточный итог'}</h2>
        <p>С первой попытки без помощи — ${own}. С подсказкой или повторной попытки — ${count-own}. Осталось — ${total-count}.</p>
        ${done?'':`<button data-go="${remaining}">Продолжить решение</button>`}
        <h3>По заданиям</h3><div class="review">${tasks.map((item,i)=>`<div>
          <button class="quiet" data-go="${i}">${i+1}. ${item.topic}<span>${independent(items[i])?'Самостоятельно':items[i].done?'С помощью или повтором':'Ещё не решено'}</span></button>
          ${items[i].help||items[i].errors?practiceLink(item):''}</div>`).join('')}</div>
        <p>Это результат тренировки. Официальная отметка за него не выставляется.</p>
        <button id="restart" class="quiet">Начать заново</button></section>`;
      $('#restart').onclick=()=>{
        if(confirm('Удалить ответы и подсказки только для этой работы?')){
          state=fresh();render('h2');
        }
      };
    }else{
      const hint=r.help&&!r.done;
      const next=items.findIndex((v,i)=>i>index&&!v.done);
      root.innerHTML=heading+`<section class="paper ${hint?'guided':''}">
        <small>Задание ${index+1} из ${total}</small>
        <h2 tabindex="-1">${t.topic}</h2><p class="question">${t.question}</p>${figure(t.figure)}
        ${hint?`<aside><strong>Первый шаг</strong>${form('step',t.prompt,'Проверить шаг',r.stepDone)}
          <p>${r.stepDone?'Шаг верный. '+t.next:t.hint}</p></aside>`:''}
        ${form('final','Твой ответ','Проверить',r.done)}
        ${r.done?'':'<small class="format">Можно ввести целое число, десятичную дробь или дробь через /.</small>'}
        ${r.done?`<p class="success" role="status">${independent(r)?'Верно с первой попытки!':'Верно!'} ${done?'Все задания решены.':''}</p>`:
        `<div class="actions">${hint?'':'<button class="quiet" id="hint">Подсказка по шагам</button>'}
        ${hint&&(!r.stepDone)?'<button class="quiet" id="skip">Вернуться к ответу</button>':''}
        ${!r.reveal&&(r.errors||r.stepDone)?'<button class="quiet" id="reveal">Показать решение</button>':''}</div>`}
        ${r.done||r.reveal?`<details class="solution" ${r.reveal?'open':''}><summary>Разбор решения</summary><p>${t.prompt} ${t.hint}</p>
        <strong>Первый шаг даёт ${show(t.step)}.</strong><p>${t.next}</p><strong>Ответ — ${show(t.answer)}.</strong></details>`:''}
        <div id="review-topic">${r.errors||r.help?practiceLink(t):''}</div>
        <div class="bottom"><button class="quiet" id="summary">Итоги</button>
        ${done||(!r.done&&count===total-1)?'':`<button data-go="${next<0?remaining:next}">${r.done?'Дальше →':'Пропустить →'}</button>`}</div>
        </section>`;
      function bind(part,expected){
        const box=$('#'+part);
        if(!box)return;
        const field=box.querySelector('input'),feedback=box.querySelector('.feedback');
        field.value=r[part]||'';
        field.oninput=()=>{r[part]=field.value;feedback.textContent='';save()};
        box.onsubmit=e=>{
          e.preventDefault();
          if(field.readOnly)return;
          const value=field.value.trim();
          r[part]=value;
          if(!matches(value,expected)){
            feedback.textContent=wrong(value,expected,t,part==='step');
            if(matches(value,expected)!==null){
              r.errors=(r.errors||0)+1;
              $('#review-topic').innerHTML=practiceLink(t);
              if(!$('#reveal')&&!r.reveal){
                const reveal=document.createElement('button');
                reveal.className='quiet';reveal.id='reveal';
                reveal.textContent='Показать решение';
                reveal.onclick=showSolution;$('.actions').append(reveal);
              }
            }
            save();field.select();return;
          }
          if(part==='step'){r.stepDone=true;render('#final-field')}
          else{r.done=true;render(done?'#summary':'.bottom [data-go]')}
        };
      }
      function showSolution(){r.reveal=true;r.help=true;render('.solution summary')}
      bind('final',t.answer);bind('step',t.step);
      if($('#hint'))$('#hint').onclick=()=>{r.help=true;render('#step-field')};
      if($('#skip'))$('#skip').onclick=()=>$('#final-field').focus();
      if($('#reveal'))$('#reveal').onclick=showSolution;
      $('#summary').onclick=()=>{state.summary=true;render('h2')};
    }
    root.querySelectorAll('[data-go]').forEach(btn=>btn.onclick=()=>{
      state.index=Number(btn.dataset.go);state.summary=false;render('h2');
    });
    if(openPrint)$('#print-work').onclick=openPrint;
    if(!repeating)put('last',id);
    save();
    if(focus){
      const dest=root.querySelector(focus);
      dest?.focus({preventScroll:true});
      (focus==='h2'?root:dest)?.scrollIntoView({block:focus==='h2'?'start':'center'});
    }
  }
  render();
})();
