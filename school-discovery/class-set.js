// Version 1. Links carry only task codes, a variant, mode and a predefined class.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const content=$('content'), heading=document.querySelector('h1');
  const aids=window.MathExamAids;
  const url='https://mathexam.space/school-discovery/class-set.html';
  const params=new URLSearchParams(location.search);
  const byTopic={percent:'abc',grid:'def',fractions:'ghi',algebra:'jkl',profile:'mno'};
  const titles=['Две скидки','План участка','Дроби','Уравнения и скобки','Подготовка к ЕГЭ'];
  const oral={
    a:'Как найти 20% цены без калькулятора?',b:'Почему для второй скидки берут другую цену?',
    c:'Сколько процентов начальной цены стоит мяч после скидки?',d:'Во сколько раз увеличится площадь клетки, если удвоить её сторону?',
    e:'Какие единицы нужны для площади террасы?',f:'Почему длину и ширину огорода берут по два раза?',
    g:'Что означает общий знаменатель?',h:'Как убедиться, что после отрезания лента стала короче?',
    i:'Как найти одну треть всех ребят?',j:'Как проверить найденный корень подстановкой?',
    k:'Почему знак перед числом 3 изменился?',l:'С какого действия можно начать, чтобы не раскрывать скобки?',
    m:'Как найти наклон по двум точкам?',n:'Что даёт постоянное слагаемое при нахождении производной?',
    o:'Как найти точку с заданным наклоном касательной?'
  };
  const classes=['Без метки',...Array.from({length:7},(_,i)=>['','А','Б','В','Г'].map(s=>(i+5)+s)).flat()];
  function bank(v) {
    const p=v?1500:1000, a=v?4:3, b=v?5:6, d=v?3:2, x=v?6:5, n=v?3:2;
    return {
      a:[`Рюкзак стоил ${p} ₽. Его уценили на 20%. Сколько рублей сняли с цены?`,p/5,'Сколько пятых частей цены составляет 20%?',`${p} : 5 = ${p/5} ₽.`,[p*0.8,'Это новая цена. Какая сумма ушла из первоначальной цены?']],
      b:[`Куртка стоила ${p} ₽. Сначала цену снизили на 20%, затем новую цену ещё на 20%. Сколько рублей стоит куртка теперь?`,p*0.64,'Сначала найди, сколько осталось после первой скидки. От какой цены теперь надо взять 80%?',`${p} · 0,8 = ${p*0.8}. Затем ${p*0.8} · 0,8 = ${p*0.64} ₽.`,[p*0.6,'Ты сложил две скидки. Вторые 20% магазин вычитает из какой суммы?']],
      c:[`После скидки 20% мяч стоит ${p*0.8} ₽. Сколько рублей он стоил до скидки?`,p,'Каким процентам старой цены соответствует ценник после скидки?',`Осталось 80% цены. Делим ${p*0.8} на 0,8 и получаем ${p} ₽.`,[p*0.96,'Ты прибавил 20% новой цены. Где было больше рублей в одном проценте?']],
      d:[`На плане сторона квадратной клетки равна ${d} м на местности. Сколько квадратных метров занимает одна клетка?`,d*d,'Чему равны обе стороны квадрата? Как из них получить площадь?',`${d} · ${d} = ${d*d} м².`,[4*d,'Ты прошёл по границе квадрата. Как посчитать то, что внутри?']],
      e:[`Терраса на плане занимает прямоугольник ${a} × ${b} клеток. Сторона клетки на местности ${d} м. Найди площадь террасы в м².`,a*b*d*d,'Сколько клеток на плане? Сколько квадратных метров в каждой?',`Стороны равны ${a*d} и ${b*d} м. Площадь равна ${a*b*d*d} м².`,[a*b,'Это число клеток. Сколько квадратных метров закрывает одна клетка?'],[a*b*d,'Ты считал длину границы или площадь? Сколько квадратных метров в одной клетке?']],
      f:[`Огород занимает прямоугольник ${a} × ${b} клеток. Сторона клетки ${d} м. Сколько метров забора нужно для всей границы без проёмов?`,2*(a+b)*d,'Найди длину и ширину в метрах. Сколько раз каждая встречается по пути вокруг огорода?',`2 · (${a*d} + ${b*d}) = ${2*(a+b)*d} м.`,[(a+b)*d,'Учтены две стороны. Как пройти обратно по оставшейся границе?']],
      g:[`Найди сумму 1/2 + 1/${v?5:3}. Запиши дробью.`,v?0.7:5/6,'На какие равные части можно разделить обе половины и вторую дробь?',v?'5/10 + 2/10 = 7/10.':'3/6 + 2/6 = 5/6.',[2/(v?7:5),'Слагаемые имеют доли разного размера. На какие одинаковые доли их можно заменить?']],
      h:[`Было 3/4 м ленты, отрезали 1/${v?8:6} м. Сколько метров осталось?`,v?5/8:7/12,'Запиши обе длины с одним знаменателем. Должна ли лента стать длиннее?',v?'6/8 − 1/8 = 5/8.':'9/12 − 2/12 = 7/12.',[v?7/8:11/12,'Ты прибавил отрезанную часть. Какой знак нужен, когда лента укорачивается?']],
      i:[`В кружке ${x*6} ребят, из них 2/3 занимаются шахматами. Сколько шахматистов в кружке?`,x*4,'На сколько равных групп делим всех? Сколько групп берём?',`${x*6} : 3 · 2 = ${x*4}.`,[x*2,'Это одна треть. Сколько таких частей нужно взять?']],
      j:[`Реши уравнение 2x + ${v?9:7} = 0.`,v?-4.5:-3.5,'Чему равно 2x? Какой знак у этого числа?',`2x = −${v?9:7}, поэтому x = −${v?'4,5':'3,5'}.`,[v?4.5:3.5,'Подставь положительный корень. Может сумма двух положительных чисел быть нулём?']],
      k:[`Раскрой скобки в ${x} − (2x − 3). Какой коэффициент получится при x?`,-2,'Представь минус перед скобкой как множитель −1. На что его умножаем?',`${x} − 2x + 3 = ${x+3} − 2x. У x коэффициент −2.`,[2,'Как внешний минус изменяет знак первого слагаемого в скобках?']],
      l:[`Реши уравнение 3(x − ${n}) = 12.`,n+4,'Раздели обе части на 3. Какое число осталось справа?',`x − ${n} = 4, поэтому x = ${n+4}.`,[4,'Это значение выражения в скобках. Как из него получить x?']],
      m:[`Касательная к графику проходит через точки (1, 2) и (3, ${2+2*n}). Найди её угловой коэффициент.`,n,'На сколько изменился y? На сколько при этом изменился x?',`(${2+2*n} − 2) : (3 − 1) = ${n}.`,[2*n,'Это только прирост y. На какой прирост x его нужно разделить?']],
      n:[`Для f(x) = x² + ${x} найди значение производной в точке x = ${n}.`,2*n,'Чему равна производная постоянного слагаемого?',`f′(x) = 2x, f′(${n}) = ${2*n}.`,[n*n+x,'Получено значение самой функции. Какая формула задаёт наклон касательной?']],
      o:[`У прямой y = ${2*n}x − 1 и касательной к графику y = x² одинаковый наклон. Найди абсциссу точки касания.`,n,'Приравняй производную функции x² к коэффициенту при x у прямой.',`2x = ${2*n}, значит, x = ${n}.`,[2*n,'Это наклон. В какой точке производная параболы принимает это значение?']]
    };
  }
  const make=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if (text) el.textContent=text;
    if (cls) el.className=cls;
    return el;
  };
  function button(text,fn,cls) {
    const el=make('button',text,cls);
    el.type='button';
    el.onclick=fn;
    return el;
  }
  function status() {
    const el=make('p');
    el.setAttribute('role','status');
    return el;
  }
  function link(text,path) {
    const a=make('a',text);
    a.href=path;
    return a;
  }
  function selection(text,values) {
    const label=make('label',text);
    const el=make('select');
    values.forEach((value,i)=>el.add(new Option(value,i)));
    label.append(el);
    return {label,el};
  }
  function name(ids) {
    const i=Object.values(byTopic).indexOf(ids);
    return i<0?'Пятиминутка по математике':titles[i];
  }
  const parse=code=>/^1[qs][01][0-9a-z][a-o]{3,5}$/.test(code) && new Set(code.slice(4)).size===code.length-4;
  let share='',ready=true;
  const board=$('board'),bar=make('div');
  bar.id='screen';
  bar.hidden=true;
  board.closest('header').after(bar);
  const boardInfo=status();
  bar.append(button('QR на доску',()=>aids.showQR(share)),button('Полный экран',()=>aids.screen(boardInfo)),boardInfo);
  function project(on) {
    if (on && !ready) return;
    bar.hidden=!on;
    for (const box of document.querySelectorAll('.choice input')) box.disabled=on;
    board.textContent=on?'Выйти с доски':'На доску';
    board.setAttribute('aria-pressed',String(on));
    document.body.classList.toggle('projecting',on);
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    window.scrollTo(0,0);
  }
  board.onclick=()=>project(bar.hidden);
  document.addEventListener('keydown',e=>{
    if (document.getElementById('mx-presentation')) return;
    if (e.altKey && e.code==='KeyP') {e.preventDefault();board.click();}
    if (!bar.hidden && e.key==='Escape') project(false);
  });
  function compose() {
    const picker=make('div',null,'settings');
    const variant=selection('Вариант',['А','Б']);
    const mode=selection('Проверка',['С подсказками','Только в конце']);
    const grade=selection('Класс',classes);
    picker.append(variant.label,mode.label,grade.label);
    const main=make('div',null,'builder'),list=make('div'),side=make('aside'),buttons=make('div',null,'side-actions');
    side.id='assignment';
    const counter=make('h2'),info=status(),result=status();
    const jump=link('К ссылке ↓','#assignment');
    jump.className='to-link';
    jump.addEventListener('click',()=>{side.scrollIntoView();});
    const checked=new Set(Object.hasOwn(byTopic,params.get('topic'))?byTopic[params.get('topic')]:'abc');
    const preview=link('Как увидит ученик ↗',url);
    preview.target='_blank';
    preview.rel='noopener noreferrer';
    function update() {
      const ids=[...checked].sort().join('');
      ready=ids.length>=3 && ids.length<=5;
      const tag=+grade.el.value;
      const code='1'+(+mode.el.value?'s':'q')+variant.el.value+tag.toString(36)+ids;
      share=url+'?mode=class&c='+code+(ids==='abc'?'#two-shops':'');
      counter.textContent='Выбрано задач · '+ids.length;
      info.textContent=ready?name(ids)+(+mode.el.value?' · без подсказок':' · с подсказками'):'Отметьте от 3 до 5 задач.';
      result.replaceChildren();
      preview.href=share;
      buttons.hidden=!ready;
      board.disabled=!ready;
      jump.textContent=ready?'Получить ссылку · '+ids.length+' ↓':'Нужно 3–5 задач · выбрано '+ids.length;
    }
    const diary=()=>['Математика'+(+grade.el.value?' · '+classes[+grade.el.value]:'')+'. '+name([...checked].sort().join(''))+'.',
      'Выполните задания и сохраните итоговую карточку. Входить в аккаунт и указывать имя не нужно.',share].join('\n');
    const clear=button('Снять выбор',()=>{checked.clear();draw();});
    buttons.append(button('Скопировать ссылку для класса',()=>aids.copy(share,result),'primary'),
      button('Скопировать текст для дневника',()=>aids.copy(diary(),result)),
      button('QR на доску',()=>aids.showQR(share)),button('Печать без ответов',()=>window.print()),preview);
    side.append(counter,info,buttons,result,clear,make('p','В ссылке только коды заданий и выбранные настройки. Результат остаётся у ученика.','help'),
      link('Скачать для урока без интернета ↓','https://mathexam.space/downloads/class-set.html'));
    side.lastChild.download='MathExam-class.html';
    function draw() {
      list.replaceChildren();
      const tasks=bank(+variant.el.value);
      Object.values(byTopic).forEach((keys,i)=>{
        const group=make('fieldset');
        group.append(make('legend',titles[i]),button('Выбрать эти три',()=>{checked.clear();for(const k of keys)checked.add(k);draw();}));
        for (const key of keys) {
          const label=make('label',null,'choice');
          const check=make('input');
          check.type='checkbox';
          check.value=key;
          check.checked=checked.has(key);
          check.onchange=()=>{if (check.checked) checked.add(key);else checked.delete(key);update();};
          label.append(check,make('span',tasks[key][0]));
          group.append(label);
        }
        list.append(group);
      });
      update();
    }
    variant.el.onchange=draw;
    mode.el.onchange=grade.el.onchange=update;
    main.append(list,side);
    content.append(make('p','Выберите от 3 до 5 задач. Можно взять одну тему или соединить несколько.'),picker,jump,main);
    draw();
  }
  function number(raw) {
    const text=raw.trim().replace(/−/g,'-').replace(/,/g,'.').replace(/\s*\/\s*/g,'/');
    const values=text.split('/');
    if (raw.length>36 || values.length>2 || !values.every(t=>/^[+-]?(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:\.\d+)?$/.test(t))) return NaN;
    const [a,b=1]=values.map(k=>Number(k.replace(/\s/g,'')));
    return b===0?NaN:a/b;
  }
  function solve(code) {
    const ids=code.slice(4), variant=+code[2], quiet=code[1]==='s',grade=parseInt(code[3],36);
    const title=name(ids)+(grade?' · '+classes[grade]:'')+' · '+(variant?'Б':'А');
    const list=[...ids].map(id=>bank(variant)[id]);
    const store='mx:class:'+code+(window.MathExamClassroom?.projector?':projector':'');
    document.addEventListener('mx-class-reset',()=>{try{sessionStorage.removeItem(store)}catch{}});
    let state={index:0,rows:list.map(()=>({tries:0,hint:false,worked:false,solved:false})),ms:0};
    try {
      const prev=JSON.parse(sessionStorage.getItem(store));
      if (prev && Number.isInteger(prev.index) && prev.index>=0 && prev.index<=list.length &&
        Number.isFinite(prev.ms) && prev.ms>=0 && Array.isArray(prev.rows) && prev.rows.length===list.length &&
        prev.rows.every(r=>Number.isSafeInteger(r?.tries) && r.tries>=0 &&
          ['hint','worked','solved'].every(key=>typeof r[key]==='boolean'))) state=prev;
    } catch {}
    let start=performance.now(),running=!document.hidden && state.index<ids.length;
    function save() {
      const now=performance.now();
      if (running) state.ms+=now-start;
      start=now;
      running=!document.hidden && state.index<ids.length;
      try {sessionStorage.setItem(store,JSON.stringify(state));} catch {}
    }
    document.addEventListener('visibilitychange',save);
    window.addEventListener('pagehide',()=>{save();running=false;});
    window.addEventListener('pageshow',()=>{start=performance.now();running=!document.hidden && state.index<ids.length;});
    document.body.classList.add('working');
    $('teachers').hidden=$('note').hidden=true;
    heading.textContent=title;
    share=url+'?mode=class&c='+code+(ids==='abc'?'#two-shops':'');
    function render() {
      const idx=state.index;
      content.replaceChildren();
      if (idx===ids.length) {finish();return;}
      $('eyebrow').textContent='Задача '+(idx+1)+' из '+ids.length+(quiet?' · проверка в конце':' · с подсказками');
      const current=state.rows[idx];
      const [text,key,hint,worked,...errors]=list[idx];
      if (window.MathExamClassroom?.projector) {
        window.MathExamProjection=()=>({title,question:oral[ids[idx]],answer:worked,url:location.pathname+'?c='+code});
      }
      const steps=make('div',null,'steps');
      list.forEach((_,i)=>steps.append(make('span',null,i===idx?'current':i<idx?'done':'')));
      const form=make('form',null,'answer-card');
      const next=button(idx+1===ids.length?'Посмотреть итог':'Следующая задача →',()=>{
        state.index++;
        save();
        render();
        heading.focus();
      },'primary');
      const label=make('label','Ответ');
      label.htmlFor='answer';
      const input=make('input');
      input.type='text';
      input.id='answer';
      input.autocomplete='off';
      input.inputMode='decimal';
      input.dataset.mxAnswer='';
      input.maxLength=36;
      input.value=typeof current.draft==='string' ? current.draft : '';
      input.addEventListener('input',()=>{
        current.draft=/^[0-9.,+−/\s-]{0,36}$/.test(input.value)?input.value:'';
        current.mistake=null;
        save();
      });
      input.placeholder='Число или дробь';
      const submit=make('button',quiet?'Принять ответ':'Проверить','primary');
      submit.type='submit';
      const actions=make('div',null,'actions'), reply=status(), support=make('div',null,'actions');
      reply.id='feedback';
      input.setAttribute('aria-describedby','feedback');
      const help=button('Подсказка',()=>{
        current.hint=true;
        reply.textContent=hint;
        save();
        input.focus();
      });
      const solution=button('Показать разбор',()=>{
        current.worked=true;
        current.hint=true;
        reply.textContent=worked+' Введи результат, чтобы продолжить.';
        save();
        input.focus();
      });
      solution.hidden=current.tries<2;
      actions.append(input,submit);
      if (!quiet) support.append(help,solution);
      function accepted() {
        label.hidden=actions.hidden=support.hidden=true;
        reply.className='good';
        reply.textContent='Верно. '+worked;
        form.append(next);
      }
      form.append(make('p',text,'question'),label,actions,reply,support);
      content.append(steps,form);
      if (current.solved) accepted();
      else if (current.worked) reply.textContent=worked;
      else if (current.hint) reply.textContent=errors[current.mistake]?.[1]||hint;
      form.onsubmit=e=>{
        e.preventDefault();
        if (current.solved) return;
        const result=number(input.value);
        reply.className='error';
        if (!Number.isFinite(result)) {
          reply.textContent='Введи число или дробь с ненулевым знаменателем. Например, 0,5 или 1/2.';
          return;
        }
        current.tries++;
        // Decimal approximations are not exact fractions. Compare ratios of
        // integers before conversion, even for long equivalent fractions.
        const [a,b='1']=input.value.replace(/\s/g,'').replace(/−/g,'-').replace(/,/g,'.').split('/');
        const scale=t=>10n**BigInt((t.split('.')[1]||'').length);
        const den=ids[idx]==='g'&&!variant?6:ids[idx]==='h'&&!variant?12:1000;
        current.solved=BigInt(a.replace('.',''))*scale(b)*BigInt(den)===
          BigInt(b.replace('.',''))*scale(a)*BigInt(Math.round(key*den));
        if (quiet || current.solved) delete current.draft;
        if (quiet) {
          state.index++;
          save();
          render();
          heading.focus();
        } else if (current.solved) {
          save();
          accepted();
          next.focus();
        } else {
          const specific=errors.find(([n])=>Math.abs(result-n)<1e-10);
          current.mistake=errors.indexOf(specific);
          reply.textContent=specific?specific[1]:hint;
          current.hint=true;
          solution.hidden=current.tries<2;
          save();
          input.focus();
          input.select();
        }
      };
    }
    function finish() {
      $('eyebrow').textContent='Карточка попытки';
      const total=state.rows.filter(row=>row.solved).length;
      const card=make('div',null,'score'),rows=make('ol'), seconds=Math.floor(state.ms/1000);
      const summary='Верно '+total+' из '+ids.length+' · '+Math.floor(seconds/60)+' мин '+seconds%60+' с';
      const lines=state.rows.map((row,i)=>{
        const how=!row.solved?'надо повторить':row.worked?'с разбором':row.tries>1?'исправлено после вопроса':
          row.hint?'с подсказкой':'с первой попытки';
        const line=how+' · попыток '+row.tries+' · '+(row.hint?'была подсказка':'без подсказок');
        const item=make('li',line);
        const explain=make('details');
        explain.append(make('summary','Разбор задачи '+(i+1)),make('p',list[i][0]),make('p',list[i][3]));
        item.append(explain);
        rows.append(item);
        return (i+1)+'. '+line;
      });
      const i=state.rows.findIndex(row=>!row.solved || row.worked);
      const j=state.rows.findIndex(row=>row.hint || row.tries>1);
      const question='Устно · '+oral[ids[i>=0?i:Math.max(0,j)]];
      const check=[code,...lines,seconds].join('|').split('').reduce((s,c)=>(s*31+c.charCodeAt(0))%1679616,19);
      const stamp='Код сверки · '+check.toString(36).toUpperCase().padStart(4,'0');
      const report=[title,summary,...lines,stamp,question,share].join('\n');
      const info=status(),actions=make('div',null,'actions');
      actions.append(button('Скопировать отчёт учителю',()=>aids.copy(report,info),'primary'),
        button('Печать / Сохранить PDF',()=>window.print()),button('Решить ещё раз',()=>{
          state={index:0,rows:list.map(()=>({tries:0,hint:false,worked:false,solved:false})),ms:0};
          running=false;
          save();
          render();
          heading.focus();
        }));
      card.append(make('h2',summary),rows,make('p',question),make('strong',stamp),
        make('p','Код помогает сопоставить карточки. Учитель получит результат, только если ты сам отправишь отчёт.','help'),actions,info);
      content.append(card);
    }
    render();
  }
  const code=params.get('c');
  if (!params.has('c') && window.MathExamClassroom?.active) {
    solve('1q00'+(byTopic[params.get('topic')] || 'abc'));
  } else if (!params.has('c')) compose();
  else if (params.getAll('c').length===1 && parse(code)) solve(code);
  else {
    board.hidden=true;
    $('note').hidden=true;
    heading.textContent='Ссылка неполная';
    content.append(make('p','Попроси учителя прислать ссылку целиком. Ничего вводить не нужно.'),link('Собрать новое задание',url));
  }
})();
