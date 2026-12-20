(function () {
  'use strict';
  const parts=window.Nikolsky11Parts;
  if(!parts || ![1,2,3,4].every(i=>Array.isArray(parts[i])))return;
  const titles=[
    'Функции и графики','Пределы и непрерывность','Обратные функции','Производная',
    'Применение производной','Первообразная и интеграл','Равносильность уравнений и неравенств',
    'Уравнения-следствия','Переход к равносильной системе','Равносильность уравнений на множествах',
    'Равносильность неравенств на множествах','Метод промежутков','Использование свойств функций',
    'Системы с несколькими неизвестными','Задачи с параметрами','Комплексные числа и координатная плоскость',
    'Тригонометрическая форма комплексного числа','Корни многочленов и показательная форма'
  ];
  window.MathExamNikolsky={11:{
    chapters:titles.map((t,i)=>'§ '+(i+1)+'. '+t),
    topics:[1,2,3,4].flatMap(i=>parts[i]).map((t,i)=>({...t,n:i+1}))
  }};
})();

// MathExam supplementary practice for § 4.1. The demonstration uses different
// data from the check. It never writes to the three-step lesson record.
(function () {
  'use strict';
  const topic=window.MathExamNikolsky?.[11].topics.find(t=>t.code==='4.1');
  if(!topic)return;
  const fmt=x=>String(x).replace('.',',').replace('-','−');
  const times=[-1,-.5,-.25,-.125,.125,.25,.5,1];
  function demonstration(host) {
    host.innerHTML=`<section class="speed-lab" aria-labelledby="speed-title">
      <h2 id="speed-title">От секущей к касательной</h2>
      <p>Другой пример. Путь s(t) = t². Приблизь B к A с двух сторон. К чему стремится наклон секущей AB?</p>
      <svg viewBox="0 0 335 218" role="img"></svg>
      <label>Шаг времени h = <b></b> с
        <input type="range" min="0" max="7" value="7" aria-label="Шаг времени h">
      </label>
      <output></output>
      <p>Пунктир — секущая AB. Её наклон даёт среднюю скорость. При h &lt; 0 точка B соответствует более раннему моменту.</p>
      <details><summary>Как найти скорость в A?</summary>
        <p>Для h ≠ 0 изменение пути равно (2 + h)² − 4 = 4h + h². Раздели его на h. Получится 4 + h.</p>
        <p>При h → 0 слева и справа наклон стремится к 4. Это наклон оранжевой касательной в A и мгновенная скорость в момент 2 с, равная 4 м/с. При h = 0 исходная дробь не определена.</p>
      </details></section>`;
    const slider=host.querySelector('input'), svg=host.querySelector('svg');
    // x = 35 + 65t, y = 188 − 10s. The quadratic Bézier is exact on [0,4].
    const grid=[1,2,3,4].map(i=>`
      <path class="grid" d="M${35+65*i} 28V188 M35 ${188-40*i}H295"/>
      <text x="${35+65*i}" y="206">${i}</text>
      <text x="20" y="${193-40*i}">${4*i}</text>`).join('');
    slider.oninput=()=>{
      const h=times[+slider.value], t=2+h, s=t*t, delta=s-4, k=delta/h;
      const x=35+65*t, y=188-10*s;
      const value=fmt(h), speed=fmt(k);
      svg.innerHTML=`${grid}<path class="axis" fill="none" d="M35 21V188H310"/>
        <text x="20" y="206">0</text><text x="320" y="206">t, с</text>
        <text x="35" y="14">s, м</text>
        <path class="curve" d="M35 188Q165 188 295 28"/>
        <line class="tangent" x1="100" y1="188" x2="295" y2="68"/>
        <line class="secant" x1="${35+65*(2-4/k)}" y1="188" x2="295" y2="${148-20*k}"/>
        <circle class="fixed" cx="165" cy="148" r="5"/>
        <circle class="marker" cx="${x}" cy="${y}" r="4.5"/>
        <text x="158" y="133">A</text><text x="${x+(h<0?-14:15)}" y="${y+(h<0?-3:14)}">B</text>`;
      const points=`A (2; 4), B (${fmt(t)}; ${fmt(s)})`;
      svg.setAttribute('aria-label','Путь по времени. '+points+'. Сплошная прямая — касательная в A, пунктир — секущая AB.');
      host.querySelector('b').textContent=value;
      slider.setAttribute('aria-valuetext',`${value} с. Средняя скорость ${speed} м/с`);
      host.querySelector('output').innerHTML=`${points}<br>Δs = ${fmt(s)} − 4 = ${fmt(delta)} м
        <strong>Δs / h = ${fmt(delta)} / ${h<0?'('+value+')':value} = ${speed} м/с</strong>`;
    };
    slider.oninput();
    const jump=document.getElementById('speed-jump')||document.createElement('button');
    jump.id='speed-jump';
    jump.className='text';
    jump.textContent='К графику пути ↓';
    jump.onclick=()=>{slider.focus();slider.scrollIntoView({block:'center'});};
    document.querySelector('.topic-title')?.after(jump);
  }
  topic.experiment=demonstration;

  function repeat(round) {
    const i=(round-1)%6, t=2+i, b=4+i, v=2*t+b, h=[.25,.5,.75][i%3];
    const c=3+i, d=6+i;
    return [
      [`Путь s(t) = t² + ${b}t задан в метрах, время в секундах. Секущая соединяет точки графика в моменты ${t} и ${t} + h. Её наклон равен a + h при h ≠ 0. Найди a.`, v,
        `Раскрой (${t} + h)² и прибавь изменение слагаемого ${b}t. Найди коэффициент при h в приращении пути.`,
        `Приращение пути равно ${2*t}h + h² + ${b}h. Делим на h ≠ 0 и получаем ${v} + h. Значит, a = ${v}.`,
        2*t,`Учтено изменение квадрата. Вычисли ещё ${b}(${t} + h) − ${b} · ${t}.`],
      [`На сколько м/с средняя скорость от ${t} до ${fmt(t+h)} с больше мгновенной скорости при t = ${t} с?`,h,
        `Вычти ${t} из ${fmt(t+h)}. Подставь этот шаг в наклон секущей и сравни с пределом при h → 0.`,
        `Наклон секущей равен ${fmt(v+h)}, наклон касательной равен ${v}. Разность равна ${fmt(h)} м/с.`,
        v+h,`Это средняя скорость. Вычти скорость в момент ${t} с.`],
      [`Датчик сообщает изменение температуры в градусах за h секунд от момента t = ${t} с. Оно равно ${c}h² − ${d}h. С какой скоростью меняется температура именно в этот момент? Сохрани знак ответа.`,-d,
        'Раздели изменение температуры на длительность h ≠ 0. Как изменится частное при уменьшении h до нуля?',
        `Средняя скорость изменения равна ${c}h − ${d}. При h → 0 получаем −${d} °C/с. Температура убывает.`,
        0,'К нулю стремится изменение температуры. Сначала вырази изменение в расчёте на секунду.']
    ];
  }

  const key='11.4.1.speed';
  const choices=['Наклон секущей AB','Наклон касательной в A','Ордината точки A'];
  // [quadratic coefficient, linear coefficient, start time, interval, quantity]
  const cases=[
    [2,3,2,.5,1],[3,2,1,.25,0],[2,5,3,.25,0],[3,4,2,.5,1],
    [4,3,1,.5,0],[2,7,3,.25,1],[4,5,2,.25,1],[3,5,3,.5,0]
  ];
  function exercise(index) {
    const [a,b,t,h,method]=cases[index%cases.length];
    const path=x=>a*x*x+b*x, start=path(t), end=path(t+h);
    const v=2*a*t+b, avg=(end-start)/h;
    const prompt=`На испытаниях путь тележки в метрах задаётся формулой s(t) = ${a}t² + ${b}t. Время t измеряют в секундах. На графике пути отметили A (${t}; ${start}) и B (${fmt(t+h)}; ${fmt(end)}).`;
    const question=method?`Что покажет спидометр в момент ${t} с?`:
      `С какой постоянной скоростью другая тележка пройдёт тот же путь от отметки A до отметки B за то же время?`;
    const hint=method?`Вычисли s(${t} + h) − ${start}. Вынеси h за скобки и посмотри, что останется после деления на h при h → 0.`:
      `Вычти ${start} из ${fmt(end)}. На сколько секунд нужно разделить этот путь?`;
    const solution=method?
      `Показание в один момент даёт наклон касательной в A. При h ≠ 0 отношение (s(${t} + h) − ${start}) / h = ${v} + ${a}h. При h → 0 получаем ${v} м/с.`:
      `Нужна средняя скорость, то есть наклон секущей AB. (${fmt(end)} − ${start}) / (${fmt(t+h)} − ${t}) = ${fmt(avg)} м/с.`;
    function error(choice,value) {
      if(choice===2)return 'Ордината A измеряется в метрах. Какая величина на графике измеряется в метрах в секунду?';
      if(choice!==method)return method?'Секущая использует весь промежуток. Посмотри, для какого момента нужно показание прибора.':
        'Касательная показывает скорость только в начале. Нужно учесть и конец пути.';
      if(value===start)return 'Это путь к моменту A в метрах. Проверь единицы скорости.';
      if(value===end-start)return 'Это расстояние между отметками. Чтобы получить скорость, учти время движения.';
      if(value===(method?avg:v))return method?'Ты нашёл среднюю скорость между A и B. Что произойдёт при сближении точек?':
        'Это начальная скорость. Пересчитай её по двум точкам.';
      if(method && value===v-b)return `Учти также изменение слагаемого ${b}t.`;
      return hint;
    }
    return {method,prompt,question,hint,solution,error,answer:method?v:avg};
  }

  const allowed=['Самостоятельно','После исправления','С помощью','После показа ключа','Повтор',
    'С помощью, после ошибки','После показа ключа и исправления'];
  function load(read) {
    const data=read(key);
    if(!Number.isSafeInteger(data?.index)||data.index<0||data.index>1e6)return {index:0,log:[]};
    const count=Math.min(cases.length,data.index+Number(data.solved===true));
    const log=Array.isArray(data.log)&&count?data.log.filter(x=>allowed.includes(x)).slice(-count):[];
    if(data.solved===true&&log.length!==count)return {index:0,log:[]};
    return {
      index:data.index, active:data.active===true, solved:data.solved===true,
      choice:[0,1,2].includes(data.choice)?data.choice:null,
      draft:typeof data.draft==='string'?data.draft.slice(0,40):'',
      help:data.help===true, error:data.error===true, shown:data.shown===true,
      log,
      revision:Number.isSafeInteger(data.revision)?data.revision:0
    };
  }
  // The paths use dyadic quarters. Compare rationals exactly before giving
  // credit, even for long decimals which round to the same JS number.
  function readNumber(raw) {
    const s=raw.trim().replace(',','.').replace('⁄','/').replace('−','-');
    const f=s.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
    if(f&&BigInt(f[4])) {
      const den=BigInt(f[4]);
      return {num:(f[1]==='-'?-1n:1n)*(BigInt(f[2]||0)*den+BigInt(f[3])),den};
    }
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return null;
    return {num:BigInt(s.replace('.','')),den:10n**BigInt(s.split('.')[1]?.length||0)};
  }
  function open({read,write,host,idea,sheet,share,focus,back}) {
    const state=load(read);
    const $=s=>host.querySelector(s);
    const lab=document.getElementById('lab');
    const originalToggle=idea.ontoggle;
    idea.ontoggle=null;
    idea.open=false;
    idea.hidden=lab.hidden=true;
    const printKey=document.createElement('button');
    printKey.className='text';
    printKey.textContent='Печать ключа к задаче';
    share.querySelector('.line').append(printKey);
    function currentRevision() {
      const current=load(read);
      if((state.revision||0)!==(current.revision||0)) {
        host.innerHTML='<p role="alert">В другой вкладке уже есть изменения.</p><button class="primary">Открыть последнее сохранение</button>';
        printKey.disabled=true;
        $('button').onclick=()=>window.location.reload();
        $('button').focus();
        return false;
      }
      return true;
    }
    function save() {
      if(!currentRevision())return false;
      state.revision=(state.revision||0)+1;
      write(key,state);
      if(state.active)write('draft.last.11',topic.n);
      return true;
    }
    function render(moveFocus) {
      const problem=exercise(state.index);
      const {prompt,question,solution,method}=problem;
      const title='Скорость тележки · задача '+(1+state.index%cases.length);
      const student=`<p>MathExam · Никольский, 11 класс · 4.1 · с. 89</p><h1>${title}</h1>
        <section><p>${prompt}</p><p>${question}</p><p>Объясни, какое свойство графика используешь. Найди скорость в м/с.</p><div class="lines"></div></section>`;
      sheet.innerHTML=student;
      printKey.onclick=()=>{
        if(!currentRevision())return;
        if(!state.solved) {
          state.shown=true;
          $('#speed-note').textContent='Ключ открыт. Для самостоятельной проверки после этой задачи реши новую.';
          save();
        }
        sheet.innerHTML=`<h1>Ключ · ${title}</h1><section><p>${prompt}</p><p>${question}</p><p>${solution}</p></section>`;
        try {window.print();} finally {sheet.innerHTML=student;}
      };
      const history=state.log?.length?`<details class="speed-result"><summary>Итог последних задач</summary>
        ${state.log.map((status,i)=>{
          const n=state.index+Number(!!state.solved)-state.log.length+i;
          return `<p>№ ${n%cases.length+1} · ${exercise(n).method?'в момент':'за промежуток'} · ${status}</p>`;
        }).join('')}<p>Проверь, можешь ли ты объяснить, почему нужна именно эта прямая.</p></details>`:'';
      host.innerHTML=`<h2 tabindex="-1">${title}</h2><p>${prompt}</p><p id="speed-question"><b>${question}</b></p>
        ${state.solved?`<p class="speed-result">${state.log.at(-1)}. ${solution}</p>
          <button class="primary" id="speed-new">${state.index>=cases.length-1?'Повторить на знакомых данных':'Новая задача без подсказки'}</button>`:
        `<form><fieldset class="speed-choices"><legend>Что на графике даёт эту скорость?</legend>
          ${choices.map((label,i)=>`<label><input type="radio" name="meaning" value="${i}" ${state.choice===i?'checked':''}>${label}</label>`).join('')}
          </fieldset><label for="speed-value">Скорость, м/с</label>
          <div class="response"><input id="speed-value" maxlength="40" class="ym-disable-keys ym-hide-content" autocomplete="off" aria-describedby="speed-question speed-note">
          <button class="primary">Проверить</button></div><small>Можно написать десятичную или обычную дробь.</small></form>
          <p id="speed-note" role="status">${state.help?problem.hint:state.shown?'Ключ уже открыт.':state.error?'Исправь предыдущий ответ.':''}</p>
          <button class="text" id="speed-help">Подсказка</button>`}
        ${history}<div><button class="text" id="speed-back">← К трём шагам и графику</button></div>`;
      if(moveFocus)$('h2').focus();
      $('#speed-back').onclick=()=>{
        state.active=false;
        if(!save())return;
        idea.hidden=lab.hidden=false;
        idea.ontoggle=originalToggle;
        printKey.remove();
        back();
      };
      if(state.solved) {
        $('#speed-new').onclick=()=>{
          if(!currentRevision())return;
          Object.assign(state,{index:state.index+1,choice:null,draft:'',help:false,error:false,shown:false,solved:false});
          render(true);
          save();
        };
        return;
      }
      const input=$('#speed-value'), note=$('#speed-note');
      input.value=state.draft||'';
      input.oninput=()=>{state.draft=input.value;save();};
      $('.speed-choices').onchange=e=>{state.choice=Number(e.target.value);save();};
      $('#speed-help').onclick=()=>{
        if(!currentRevision())return;
        state.help=true;
        note.textContent=problem.hint;
        save();
      };
      $('form').onsubmit=e=>{
        e.preventDefault();
        if(!currentRevision())return;
        if(state.choice==null) {
          note.textContent='Выбери, что показывает нужную скорость.';
          $('.speed-choices input').focus();
          return;
        }
        const result=readNumber(input.value);
        if(!result) {
          note.textContent='Запиши число или дробь с ненулевым знаменателем.';
          input.focus();
          return;
        }
        if(state.choice!==method||result.num*4n!==BigInt(4*problem.answer)*result.den) {
          state.error=true;
          note.textContent=problem.error(state.choice,Number(result.num)/Number(result.den));
          save();
          if(state.choice!==method)$('input:checked').focus();
          else {input.focus();input.select();}
          return;
        }
        const status=state.shown?(state.error?6:3):state.help?(state.error?5:2):state.error?1:state.index>=cases.length?4:0;
        state.log=[...state.log,allowed[status]].slice(-cases.length);
        state.solved=true;
        state.draft='';
        render(true);
        save();
      };
    }
    const resume=state.active;
    state.active=true;
    render(focus);
    if(!resume)save();
  }
  topic.extension={
    repeat,open,
    active:read=>load(read).active===true,
    label:read=>load(read).revision?'Вернуться к задаче о скорости':'Задача о скорости →'
  };
})();
