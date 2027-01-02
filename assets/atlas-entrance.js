/* Interactive start for the public homepage. Keep the book, embeds and legacy viewer independent. */
(() => {
  'use strict';
  const root = document.getElementById('atlas-entrance');
  if (!root || window.self !== window.top || window.MathExamBookEdition ||
      document.body.dataset.mxSchool !== 'home') return;

  const key = 'mathExam.home.audience.v1';
  const ages = [
    ['5-6','Дроби · 5–6','5–6 класс','Дроби','Сколько ленты осталось?'],
    ['7-9','7–9 · ОГЭ','7–9 класс','Площадь по плану','Сколько плитки?'],
    ['10-11','Профиль','10–11 класс','Производная','Какой наклон у касательной?'],
    ['teacher','На доску'],
    ['oge-graph','Графики ОГЭ']
  ];
  const week=['7','ОГЭ №1–5 за неделю','Планы, шины и листы бумаги','/trainers/oge-1-5-trainers/practice-1-5-map.html#week'];
  const routes = [
    [['½','Обыкновенные дроби','Сравнить, сложить, вычесть','/route/fractions/'],
     ['%','Проценты и скидки','От чего считаем проценты?','#two-shops'],
     ['÷','Деление уголком','Как выбрать первую цифру?','/topics/delenie-ugolkom/'],
     ['−','Отрицательные числа','Разобраться со знаками на прямой','/trainers/negative-numbers-line.html'],
     ['△','Геометрия','Площадь на клетчатой сетке','/school-discovery/grid-area.html'],
     ['↗','Все школьные темы','Учебники и задания по классам','/courses/']],
    [week,
     ['x','Уравнения и скобки','Научиться раскрывать скобки','/equations/#brackets'],
     ['ƒ','Функции и графики','ОГЭ №11 · узнать функцию','/trainers/oge-task11-graphs-trainer.html'],
     ['15','Треугольники','ОГЭ №15 · стороны и углы','/trainers/oge-task15-triangles.html'],
     ['△','Фигуры на сетке','ОГЭ №18 · длины и площади','/trainers/oge-task18-grid.html'],
     ['19','Геометрия по памяти','К ОГЭ №19 · вспомнить свойство по чертежу','/geometry-memory/?track=p'],
     ['25','Доказательство','ОГЭ №25 · первый ход','/exam-lab/oge25.html'],
     ['↗','Все задания ОГЭ','Выбрать тему или вариант','/oge/']],
    [['Σ','Весь профильный ЕГЭ','№ 1–19 · курс, варианты и карта заданий','/ege-profil/'],
     ['✓','Базовый ЕГЭ','№ 1–21 · курс, диагностика и варианты','/ege-baza/'],
     ['✎','Тетрадь второй части','№ 13–19 · 30 задач с проверкой шага','/books/ege/profile-notebook.html'],
     ['19','Лаборатория чисел','От опыта с карточками к доказательству','/books/ege/profile-19.html'],
     ['ƒ','Алгебра и начала анализа','10–11 классы · Нелин и Лазарев','/school/nelin/'],
     ['◇','Стереометрия','Научись читать объёмный чертёж','/stereo-course/guide/']]
  ];
  const tasks = [
    ['','','','Ответ в виде дроби','? / ?',
      '/route/fractions/change/','А если пришить этот кусок?'],
    ['','','','Площадь в квадратных метрах','м²',
      '/school-discovery/grid-area.html','Пройти занятие по плану участка'],
    ['На графике y = x² точка A имеет координаты (1, 1). Приблизь B к A. Чему равен угловой коэффициент касательной в точке A?',
      '','','Угловой коэффициент','k',
      '/?discovery=derivative#school-discovery','Исследовать производную']
  ];
  const graph = (description,inside) =>
    `<svg viewBox="0 0 480 142" role="img" aria-label="${description}">${inside}</svg>`;
  const label = (x,y,text,align='start') =>
    `<text x="${x}" y="${y}" text-anchor="${align}" fill="#142e42">${text}</text>`;
  // Both problems use a metre as their unit. The second has a different remainder.
  const ribbons = [
    {start:[3,4], take:[1,6], initial:'¾', piece:'⅙'},
    {start:[2,3], take:[1,4], initial:'⅔', piece:'¼'}
  ];
  function ribbonProblem(index) {
    const item=ribbons[index];
    const twelfths=([n,d])=>12*n/d;
    const length=twelfths(item.start), remove=twelfths(item.take);
    return {...item,length,remove,left:length-remove};
  }

  // Drawing positions use twelfths of the same metre on both scales.
  function bands(problem,stage) {
    const {initial,piece,start,take,length,remove,left}=problem;
    const split=stage!=='whole', cut=stage==='cut';
    const scales=split ? [[length,12],[remove,12]] : [start,take];
    const describe=cut ? `От правого края ${length} долей отделили ${remove}. Сосчитай оставшиеся доли. Каждая равна одной двенадцатой метра.` :
      split ? `На обоих метрах по 12 равных долей. Было ${length} таких долей, отрезали ${remove}.` :
        `Две шкалы длиной в метр. Сверху ${start[0]} части из ${start[1]}, внизу одна из ${take[1]}.`;
    const rows=scales.map(([n,d],row)=>{
      const step=480/d, offset=row&&cut ? left : 0;
      const count=cut&&!row ? left : n;
      let cells='';
      for(let i=0;i<d;i++){
        const on=i>=offset && i<offset+count;
        const gap=cut&&!row && i>=left && i<length;
        cells+=`<rect x="${i*step+1}" y="1" width="${step-2}" height="29" rx="3"
          class="${on ? row?'at-offcut':'at-tape' : gap?'at-gap':'at-blank'}" />`;
      }
      const seam=`<path class="at-stitch" d="M${offset*step+4} 6h${count*step-8}m0 19h-${count*step-8}"/>`;
      const title=row?'Отрезали':cut?'Осталось':'Было';
      const original=row?piece:initial;
      const measure=split ? (cut?'':original+' = ')+n+'/12' : original;
      const display=cut&&!row?'?':measure+' м';
      return `<div class="at-measure"><span>${title} <b>${display}</b></span>${!row?'<span>1 метр</span>':''}</div>
        <svg viewBox="0 0 480 31" preserveAspectRatio="none" aria-hidden="true">${cells}${seam}</svg>`;
    });
    return `<div class="at-ribbons" role="img" aria-label="${describe}" style="--cut:${left/12*100}%;--end:${length/12*100}%">
      ${rows.join('')}${cut?'<i class="at-cut-line"></i>':''}</div>`;
  }

  function checkRibbon(problem,stage,raw) {
    const {length,remove,left}=problem;
    const fail=text=>[false,text];
    const v=raw.trim().replace(/[⁄∕]/g,'/');
    if(!v)return fail('Впиши длину оставшейся ленты в виде дроби.');
    const m=/^([+-]?\d{1,6})\s*\/\s*(\d{1,6})(?:\s*м)?$/i.exec(v);
    if(!m)return fail('Запиши числитель и знаменатель через знак /, например 1/3.');
    const a=Number(m[1]),b=Number(m[2]);
    if(!b)return fail('Знаменатель не может быть нулём. На сколько равных долей разделён целый метр?');
    const equals=n=>a*12===n*b;
    if(equals(left))return [true,`Верно! ${length}/12 − ${remove}/12 = ${left}/12. Осталось ${left} двенадцатых метра.`];
    const step=stage==='whole' ? 'Раздели обе шкалы на одинаковые доли.' :
      stage==='split' ? `Отрежь от верхней ленты справа ${remove} доли.` :
        'Сосчитай только доли, оставшиеся в верхнем ряду.';
    if(equals(length+remove))return fail('Ты получил сумму длин. После разреза лента должна стать короче. '+step);
    if(equals(length))return fail('Столько ленты было вначале. '+step);
    if(equals(remove))return fail('Это длина отрезанного кусочка. '+step);
    if(a===problem.start[0]-problem.take[0] && b===problem.start[1]+problem.take[1])
      return fail('Похоже, получилась сумма знаменателей. Для вычитания нужны доли одинакового размера. '+step);
    if(a<=0)return fail('Отрезали меньше, чем было. Должно что-то остаться. '+step);
    if(a*12>b*length)return fail('Получилось больше, чем было до разреза. '+step);
    if(stage==='whole')return fail(b===12 ?
      'Проверим числитель. Раздели каждый метр на 12 долей и посмотри, сколько их было.' :
      'У долей на двух шкалах разная длина. '+step);
    if(stage==='split')return fail(`Было ${length} одинаковых долей. `+step);
    if(b===12)return fail(`Было ${length} долей. Если осталось ${a}, сколько ты снял? Сравни с кусочком внизу.`);
    return fail('Одно деление теперь равно 1/12 метра. '+step);
  }

  const plans=[
    {cols:6,rows:3,unit:2},
    {cols:5,rows:4,unit:3}
  ];
  function area(plan,zoom) {
    const {cols,rows,unit}=plan;
    const cell=rows===3?36:29, width=cols*cell, height=rows*cell;
    const x=252-width, y=38, tileY=y+cell;
    const length=cols*unit, breadth=rows*unit;
    const description=`План террасы. ${cols} на ${rows} клетки. Сторона клетки ${unit} м. `+
      (zoom?`Размеры ${length} м на ${breadth} м. В одной клетке ${unit} ряда по ${unit} квадрата площадью 1 м².` :
          'Справа одна клетка крупным планом.');
    const grid=(w,h,size)=>{
      let lines='';
      for(let i=1;i<w;i++)lines+=`M${i*size} 0v${h*size}`;
      for(let i=1;i<h;i++)lines+=`M0 ${i*size}h${w*size}`;
      return lines;
    };
    const corners=(w,h)=>`<path d="M0 9h9V0M${w-9} 0v9h9M0 ${h-9}h9v9M${w-9} ${h}v-9h9"
      fill="none" stroke="#1a4551" stroke-width="1.8"/>`;
    const horizontal=zoom?length+' м':cols+' клеток';
    const vertical=zoom?breadth+' м':rows+' клетки';
    return `<svg viewBox="0 0 400 178" role="img" aria-label="${description}" class="at-plan">
      <g transform="translate(${x} ${y})">
        <rect width="${width}" height="${height}" fill="#b4e2d3"/>
        <path d="${grid(cols,rows,cell)}" fill="none" stroke="#468475" stroke-width="1.5"/>
        <rect x="${width-cell}" y="${cell}" width="${cell}" height="${cell}" fill="#ffd081" stroke="#ad5318" stroke-width="2"/>
        <rect width="${width}" height="${height}" fill="none" stroke="#086457" stroke-width="2"/>
        ${corners(width,height)}
        <path d="M0 -4v-5h${width}v5M-4 0h-5v${height}h5" fill="none" stroke="#477777" stroke-width="1.6"/>
        <text text-anchor="middle" x="${width/2}" y="-15">${horizontal}</text>
        <text text-anchor="middle" transform="translate(-15 ${height/2}) rotate(-90)">${vertical}</text>
      </g>
      <path d="M253 ${tileY}L292 42M253 ${tileY+cell}L292 138" stroke="#aa561b" stroke-width="2" stroke-dasharray="4 4"/>
        <g transform="translate(292 42)">
          <rect width="96" height="96" stroke="#ad5318" stroke-width="2" fill="#ffe1ab"/>
          ${zoom?`<path d="${grid(unit,unit,96/unit)}" stroke="#ad5318" stroke-width="2" fill="none"/>`:''}
          ${corners(96,96)}
        </g>
        <text x="340" y="24">${unit} м</text>
        <text x="340" y="167">${zoom?'По 1 м²':'1 клетка'}</text>
    </svg>`;
  }
  function checkArea(plan,value,changed) {
    const {cols,rows,unit}=plan;
    const cells=cols*rows, total=cells*unit*unit, perimeter=2*(cols+rows)*unit;
    const v=value.trim().replace(',','.').replace(/\s*м(?:²|2)$/i,'');
    if(!v)return [false,'Впиши площадь террасы в квадратных метрах.'];
    if(!/^[+-]?\d+(\.\d+)?$/.test(v))return [false,'Запиши площадь одним числом в квадратных метрах.'];
    if(/\.[0-9]*[1-9]/.test(v))return [false,'У клетки целое число метров по каждой стороне. Проверь, откуда взялась дробная часть.'];
    const a=Number(v);
    if(a===total)return [true,`Верно! В клетке ${unit} × ${unit} = ${unit*unit} м². На всей террасе ${cells} × ${unit*unit} = ${total} м².`];
    const step=changed?'Сосчитай метровые квадраты в клетке справа.':'Нажми «Показать размеры» и рассмотри одну клетку справа.';
    if(a===perimeter && a===cells*unit)
      return [false,`Как ты получил ${a}? Сумма длин сторон даёт периметр. Если умножил ${cells} на ${unit}, то учёл только одну сторону клетки. `+step];
    if(a===perimeter)return [false,'Это длина края в метрах. Какие две стороны террасы нужно перемножить?'];
    if(a===cells)return [false,`На плане действительно ${cells} клеток. `+step];
    if(a===unit*unit)return [false,'Это площадь одной клетки. Сколько таких клеток на плане?'];
    if(a===cells*unit)return [false,'Ты учёл только одну сторону клетки. '+step];
    return [false,changed?'На плане подписаны стороны в метрах. Перемножь эти две длины.':'Определи длину и ширину террасы в метрах. Сколько метров в каждом ряду?'];
  }

  function ribbonActivity({page,graph,toggle,form,heading,next}) {
    const why=page.querySelector('.at-why');
    let problem,stage;
    function draw(where) {
      stage=where;
      why.hidden=where==='whole';
      if(why.hidden)why.open=false;
      graph.dataset.ribbonStage=stage;
      graph.innerHTML=bands(problem,stage);
      toggle.textContent=stage==='whole'?'Разделить на равные доли':stage==='split'?
        `Отрезать ${problem.remove} доли`:'Вернуть ленту';
    }
    return {
      begin(index){
        problem=ribbonProblem(index);
        page.querySelector('.at-continue').href=tasks[0][5]+(index?'#thirds':'');
        why.querySelector('p').textContent=index ?
          'Для третей подходят 3, 6, 9, 12 делений. Для четвертей — 4, 8, 12. Первое общее число — 12. В трети метра 4 таких деления, в четверти — 3.' :
          'Для четвертей подходят 4, 8, 12 делений. Для шестых — 6, 12. Первое общее число — 12. В четверти метра 3 таких деления, в шестой части — 2.';
        heading.textContent=index?'Сколько осталось теперь?':ages[0][4];
        page.querySelector('.at-question').textContent=`Было ${problem.initial} м ленты. Отрезали ${problem.piece} м. Ответ — в метрах.`;
        page.querySelector('.at-meta').textContent=index?'Дроби · Вторая задача':'Дроби · Бесплатно';
        form.querySelector('.at-expression').innerHTML=fraction(...problem.start)+' − '+fraction(...problem.take)+' =';
        next.textContent=index?'Решить сначала':'Попробовать с другими числами';
        draw('whole');
      },
      advance(){draw(stage==='whole'?'split':stage==='split'?'cut':'whole');},
      check(value){return checkRibbon(problem,stage,value);},
      reveal(){if(stage!=='cut')draw('cut');},
      mark(correct){
        if(stage==='cut')graph.querySelector('.at-measure b').textContent=correct?problem.left+'/12 м':'?';
      }
    };
  }

  function terraceActivity({page,graph,toggle,heading,next}) {
    let plan,changed;
    function draw(show) {
      changed=show;
      graph.innerHTML=area(plan,changed);
      toggle.textContent=changed?'Вернуть план':'Показать размеры';
      toggle.setAttribute('aria-pressed',String(changed));
    }
    return {
      begin(index){
        plan=plans[index];
        heading.textContent=index?'А на другой террасе?':ages[1][4];
        page.querySelector('.at-question').textContent=`На плане терраса занимает ${plan.cols} × ${plan.rows} клетки. Сторона клетки — ${plan.unit} м. Найди площадь террасы в м².`;
        next.textContent=index?'Решить сначала':'Попробовать с другим масштабом';
        draw(false);
      },
      advance(){draw(!changed);},
      check(value){return checkArea(plan,value,changed);},
      reveal(){if(!changed)draw(true);}
    };
  }

  // Switching tabs keeps each draft. A new example explicitly starts with a clean diagram.
  function mountPair(page,activity) {
    const graph=page.querySelector('.at-drawing'), toggle=page.querySelector('.at-toggle');
    const form=page.querySelector('.at-form'), answer=form.elements.guess;
    const note=page.querySelector('.at-note'), more=page.querySelector('.at-next');
    const next=page.querySelector('.at-transfer'), heading=page.querySelector('h2');
    const lesson=activity({page,graph,toggle,form,heading,next});
    let index=0, checked=false;
    function showResult(submitted) {
      const [correct,text]=lesson.check(answer.value);
      if(correct && submitted)lesson.reveal();
      lesson.mark?.(correct);
      note.classList.toggle('at-success',correct);
      note.textContent=text;
      more.hidden=!correct;
      answer.setAttribute('aria-invalid',String(!correct));
      if(!submitted)return;
      if(!correct)answer.select();
      // At high zoom keep the feedback and focused field together.
      const fits=correct && (innerHeight>420 || more.getBoundingClientRect().bottom -
        answer.getBoundingClientRect().top + (parseFloat(getComputedStyle(more).scrollMarginBottom)||0)<innerHeight);
      (fits?more:note).scrollIntoView({block:'nearest'});
    }
    function clear() {
      lesson.mark?.(false);
      checked=false;
      note.textContent='';
      more.hidden=true;
      answer.removeAttribute('aria-invalid');
    }
    lesson.begin(index);
    toggle.addEventListener('click',()=>{
      lesson.advance();
      if(checked)showResult(false);
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      checked=true;
      showResult(true);
    });
    answer.addEventListener('input',clear);
    next.addEventListener('click',()=>{
      index=1-index;
      clear();
      answer.value='';
      lesson.begin(index);
      heading.focus({preventScroll:true});
      page.scrollIntoView({block:'start'});
    });
  }


  function tangent(n) {
    const h=n/10, x=1+h;
    const X=t=>60+115*t, Y=t=>123-24*t;
    const B=[X(x),Y(x*x)];
    const line=t=>Y(1+(2+h)*(t-1));
    return graph('Парабола и '+(h?'секущая через A и B. Абсцисса B равна '+String(x).replace('.',','):
        'касательная в точке A с абсциссой 1.'),
      `<path d="M18 123H347l-6 -4m6 4l-6 4M60 138V4l-4 6m4 -6l4 6" stroke="#597783" fill="none"/>
       <path d="M25.5 120.84Q169.25 138.84 313 6.84" stroke="#06665c" fill="none" stroke-width="3"/>
       <path d="M${X(.35)} ${line(.35)}L${X(2.3)} ${line(2.3)}" stroke="#b4501b" stroke-width="2.8"/>
       <path d="M175 99V123M60 99H175" stroke="#547681" stroke-dasharray="3 3" fill="none"/>
       <circle cx="175" cy="99" r="5" fill="#112e44"/>
       <circle cx="${B[0]}" cy="${B[1]}" r="4" fill="#b4501b"/>`+
      label(160,88,'A')+label(173,140,'1')+label(40,104,'1')+label(348,118,'x')+label(70,15,'y')+
      (h?label(B[0]-1,Math.max(18,B[1]-20),'B','end'):'')+label(366,52,'y = x²')+
      label(366,80,h?'Секущая':'Касательная'));
  }
  function checkTangent(value) {
    const fail=text=>[false,text], pass=text=>[true,text];
    const v=value.trim().replace(',','.');
    if (!v) return fail('Сначала впиши свой ответ.');
    if(!/^[+-]?\d+(\.\d+)?$/.test(v))return fail('Введи одно число без обозначения единиц.');
    const a=Number(v);
    if(a===2)return pass('Верно! Для y = x² производная равна 2x. В точке x = 1 наклон равен 2.');
    if(a===3)return fail('Такой наклон у секущей через (1, 1) и (2, 4). Что изменится, если приблизить B к A?');
    return fail('Сравни приращение y с приращением x. Для B с координатами (1 + h, (1 + h)²) упрости их отношение и уменьши h до нуля.');
  }

  const fraction = (a,b)=>`<span class="at-frac"><span>${a}</span><span>${b}</span></span>`;
  const tab = i=>'atlas-tab-'+ages[i][0];
  const panel = i=>'atlas-part-'+ages[i][0];
  // A roll of ribbon and dressmaker's scissors on the exercise page.
  const vignette=`<svg class="at-vignette" aria-hidden="true" viewBox="0 0 212 138" fill="none">
    <defs>
      <linearGradient id="at-fold"><stop stop-color="#095e57"/><stop offset=".45" stop-color="#25a997"/><stop offset="1" stop-color="#047169"/></linearGradient>
      <linearGradient id="at-edge" x2="0" y2="1"><stop stop-color="#ffda7b"/><stop offset="1" stop-color="#de7825"/></linearGradient>
    </defs>
    <ellipse cx="103" cy="112" rx="98" ry="11" fill="#174d4a" opacity=".08"/>
    <g transform="rotate(12 130 64)">
      <path d="M70 55a40 40 0 0 1 40-40h25a40 40 0 0 1 0 80h-25a40 40 0 0 1-40-40" fill="url(#at-fold)" stroke="#075751" stroke-width="2"/>
      <path d="M129 18a37 37 0 0 1 1 74M116 18a37 37 0 0 1 1 74" stroke="#8bdbbe" stroke-dasharray="3 3"/>
      <circle cx="110" cy="55" r="40" fill="#93d9c1" stroke="#0b645d" stroke-width="2"/>
      <circle cx="110" cy="55" r="35" fill="none" stroke="#3a9d8e" stroke-width="5" stroke-dasharray="1 2"/>
      <circle cx="110" cy="55" r="30" stroke="#268572"/>
      <circle cx="110" cy="55" r="26" stroke="#268572"/>
      <circle cx="110" cy="55" r="21" fill="#fdeabc" stroke="#075751" stroke-width="2"/>
      <ellipse cx="110" cy="55" rx="16" ry="15" fill="#995222"/>
      <path d="M112 41a15 15 0 0 1 2 28q-14-13-2-28" fill="#fffcf1"/>
    </g>
    <path d="M121 93c-24 11-40 0-58-7-23-9-41-7-58 13l12 2-4 12c13-18 30-21 49-14 25 11 45 13 67-5" fill="#065750"/>
    <path d="M128 91C82 122 56 52 6 94l14 2-5 14c38-34 65 23 114-15" fill="#21a28c" stroke="#085e54" stroke-width="1.6"/>
    <path d="M19 92c40-24 65 26 110 1M20 102c33-26 63 25 108-8" stroke="#bff3cc" stroke-dasharray="3 3"/>
    <g transform="translate(117 84) rotate(-18)" stroke="#223f50" stroke-width="2" stroke-linejoin="round">
      <path d="M38 25-48 40q6-12 42-16l42-6Z" fill="#98b3bb"/>
      <path d="M39 31-38 1q12-5 38 7l39 17Z" fill="#e0ece9"/>
      <path d="M31 17c7-17 37-18 37-4 0 15-24 15-37 10l-11 1 1-5zm7 0c13 3 23 2 23-4-1-6-16-5-23 4Z" fill="url(#at-edge)" fill-rule="evenodd"/>
      <path d="M28 20c29 0 38 29 17 27-11-1-15-10-21-19l-9-5 2-5zm5 8c4 12 17 17 18 10 1-4-8-11-18-10Z" fill="url(#at-edge)" fill-rule="evenodd"/>
      <circle cx="4" cy="21" r="3.4" fill="#ffcb5e"/>
    </g>
    <path d="M42 27v17m-8-8h16m11-23v10m-5-5h10M190 48v13m-6-6h12" stroke="#dc8129" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
  // Share the same subject illustrations as the topic picker below.
  const tones={'½':'fraction','%':'percent','÷':'count','△':'geometry'};
  function topicMark(symbol){
    const tone=tones[symbol];
    if(tone)return `<span aria-hidden="true" class="at-symbol ${tone}-tone" data-icon></span>`;
    if(symbol==='−' || symbol==='↗'){
      const mark=symbol==='−' ?
        '<path d="M2 18h26l-4-4m4 4-4 4M7 15v6m6-6v6m6-6v6M5 9h6"/><circle cx="13" cy="18" r="3" fill="#82dfbc"/>' :
        '<path d="M15 8Q10 5 3 6v17q6-1 12 2 6-3 12-2V6q-7-1-12 2Z" fill="#bde4d4"/><path d="M15 8v17M7 11l4 1m-4 4 4 1m8-5 4-1m-4 6 4-1"/>';
      return `<span class="at-symbol" aria-hidden="true"><svg viewBox="0 0 30 30" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${mark}</svg></span>`;
    }
    return `<span class="at-symbol" aria-hidden="true">${symbol}</span>`;
  }
  function teacherHome() {
    return `<div class="at-teaching">
      <div class="at-teaching-head">
        <h2>Задача на доске</h2>
        <a href="/pedagogam/">Материалы к уроку и веб-кодинг →</a>
      </div>
      <article class="at-lesson" aria-labelledby="at-four-title">
        <div>
          <p class="at-meta">Задача для обсуждения · 8–9 классы</p>
          <h3 id="at-four-title">Чему равна четвёртая площадь?</h3>
          <p>Точку P внутри прямоугольника соединили с его вершинами. На рисунке указаны площади трёх треугольников в см². Найдите недостающую площадь без измерений.</p>
          <div class="at-experiment">
            <button type="button" class="at-toggle" aria-pressed="false">Провести высоты</button>
            <button type="button" data-shift>Сдвинуть точку</button>
            <button type="button" data-reset hidden>Вернуть условие</button>
          </div>
          <p class="at-clue" hidden>Сложите высоты верхнего и нижнего треугольников. Какую часть прямоугольника занимают эти два треугольника вместе?</p>
          <details class="at-why">
            <summary>Разбор для учителя</summary>
            <p>У верхнего и нижнего треугольников равные основания. Сумма высот равна высоте прямоугольника. Значит, вместе они занимают половину его площади. На левый и правый треугольники остаётся вторая половина.</p>
            <p><strong class="at-equality"></strong></p>
            <p>Обсудите с классом, сохранится ли равенство сумм в параллелограмме. Что в доказательстве для этого важно?</p>
          </details>
        </div>
        <div class="at-pad">
          <div class="at-four" aria-live="polite" aria-atomic="true"></div>
          <p>Перетащите точку P. Что останется неизменным?</p>
        </div>
      </article>
      <nav class="at-resources" aria-label="Ещё к уроку">
        <a href="/school-discovery/class-set.html">Собрать 3–5 задач для класса →</a>
        <a href="${week[3]}">${week[1]}</a>
        <a download href="/downloads/pedagogam/grid-sheet.pdf">Площадь по плану · PDF ↓</a>
        <a href="/pedagogam/deepseek/">Курс веб-кодинга</a>
        <a download href="/downloads/pedagogam/MathExam-Web.zip">Практикум · ZIP ↓</a>
      </nav>
    </div>`;
  }

  function mountTeacher(page) {
    const get=selector=>page.querySelector(selector);
    const drawing=get('.at-four'), hint=get('.at-toggle'), solution=get('details');
    const reset=get('[data-reset]');
    // An 8 × 5 rectangle. Coordinates are fractions of the sides in twentieths,
    // so each step adds one square centimetre to one area and takes it from its opposite.
    const positions=[[7,8],[7,13],[12,13],[14,6]];
    let [left,top]=positions[0], step=0;
    function draw(){
      const x=16*left, y=10*top, bottom=20-top, right=20-left;
      const heights=hint.getAttribute('aria-pressed')==='true';
      const unknown=solution.open?right:'?';
      // Keep labels inside the triangles, clear of the optional perpendicular.
      const areaX=heights?(x<160?Math.max(160,x+40):Math.min(160,x-40)):160;
      const areaY=100+(y-100)*.38;
      const label=`Площади в см². Сверху ${top}, снизу ${bottom}, слева ${left}, справа ${solution.open?right:'неизвестно'}.`;
      drawing.innerHTML=`<svg viewBox="-4 -4 328 208" role="img" aria-label="${label}${heights?' Проведены высоты к верхней и нижней сторонам.':''}">
        <rect width="320" height="200" fill="#ffdfab"/>
        <path d="M0 0H320L${x} ${y}ZM0 200H320L${x} ${y}Z" fill="#afe4d6"/>
        <g fill="none" stroke="#19485a" stroke-width="2">
          <rect width="320" height="200"/>
          <path d="M0 0L${x} ${y} 320 0M0 200L${x} ${y} 320 200"/>
          <path d="M0 10h10V0M310 0v10h10M0 190h10v10M310 200v-10h10"/>
          ${heights?`<path d="M${x} 0V200" stroke-dasharray="5 3"/><path d="M${x} 10h10V0M${x} 190h10v10"/>`:''}
        </g>
        <g text-anchor="middle" dominant-baseline="central" fill="#112e42" font-size="21" font-weight="700">
          <text x="${areaX}" y="${y*.35}">${top}</text>
          <text x="${areaX}" y="${200-(200-y)*.35}">${bottom}</text>
          <text x="${x*.38}" y="${areaY}">${left}</text>
          <text x="${320-(320-x)*.38}" y="${areaY}">${unknown}</text>
        </g>
        <circle cx="${x}" cy="${y}" r="13" fill="#123446" stroke="white" stroke-width="2"/>
        <text text-anchor="middle" x="${x}" y="${y+5}" fill="white">P</text>
      </svg>`;
      get('.at-equality').textContent=`${top} + ${bottom} = ${left} + S. Значит, S = ${top} + ${bottom} − ${left} = ${right} см².`;
      reset.hidden=left===positions[0][0] && top===positions[0][1];
      get('.at-clue').hidden=!heights || solution.open;
    }
    hint.addEventListener('click',()=>{
      hint.setAttribute('aria-pressed',String(hint.getAttribute('aria-pressed')!=='true'));
      draw();
    });
    solution.addEventListener('toggle',draw);
    get('[data-shift]').addEventListener('click',()=>{
      do {step=(step+1)%positions.length;}
      while (positions[step][0]===left && positions[step][1]===top);
      [left,top]=positions[step];
      draw();
    });
    reset.addEventListener('click',()=>{
      step=0;
      [left,top]=positions[0];
      hint.setAttribute('aria-pressed','false');
      solution.open=false;
      draw();
      hint.focus({preventScroll:true});
    });
    function move(event){
      const rect=drawing.getBoundingClientRect();
      const limit=n=>Math.max(5,Math.min(15,Math.round(n)));
      const nextLeft=limit(((event.clientX-rect.left)*328/rect.width-4)/16);
      const nextTop=limit(((event.clientY-rect.top)*208/rect.height-4)/10);
      if(left===nextLeft && top===nextTop)return;
      left=nextLeft;
      top=nextTop;
      draw();
    }
    drawing.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button!==0)return;
      drawing.setPointerCapture(event.pointerId);
      move(event);
    });
    drawing.addEventListener('pointermove',event=>{
      if(drawing.hasPointerCapture(event.pointerId))move(event);
    });
    draw();
  }

  function activity(row,i) {
    const start=`<section class="at-page" id="${panel(i)}" role="tabpanel" aria-labelledby="${tab(i)}" hidden>`;
    if(i===4)return `${start}<article class="mx-graph">
      <div><p class="at-meta">ОГЭ · Задание 11</p><h2>Куда сдвинется прямая?</h2>
      <p class="at-question"></p><div class="mx-predict"></div>
      <p class="at-note" role="status"></p>
      <button type="button" class="at-toggle" hidden>Задача наоборот</button>
      <a class="at-continue" href="/oge/11-grafiki-funkcij/">К заданию №11 →</a></div>
      <div class="at-pad"><div class="at-drawing"></div><label class="at-slide">Сдвиг <input type="range" min="-3" max="3" disabled><output></output></label></div>
    </article></section>`;
    if(i===3)return `${start}${teacherHome()}</section>`;
    const [,,grade,subject,title]=row;
    const [prompt,action,,input,example]=tasks[i];
    return `${start}
      ${i===2 ? '<p class="at-profile-error" hidden>Примеры не загрузились. <a href="/ege-profil/#course-catalog">Открыть задания № 1–19 в курсе</a></p>' : ''}
      <article>
        ${i===0?vignette:''}
        <p class="at-meta">${grade} <span>/</span> ${subject}</p>
        <h2${i<2?' tabindex="-1"':''}>${title}</h2>
        <p class="at-question">${prompt}</p>
        <div class="at-pad">
          <div class="at-drawing"${i<2?' aria-live="polite" aria-atomic="true"':''}></div>
          ${i===2 ? '<label class="at-slide">Приблизить B <input type="range" min="0" max="10" value="10" aria-label="Расстояние между абсциссами A и B"><output>h = 1</output></label>'
            : `<button type="button" class="at-toggle">${action}</button>`}
        </div>
        <form class="at-form" autocomplete="off">
          <span class="at-expression" aria-hidden="true">${i===0?'':i===1?'S =':'k ='}</span>
          <input name="guess" ${i<2?`aria-describedby="at-note-${i}" class="ym-disable-keys"`:''} aria-label="${input}" maxlength="20" placeholder="${example}" ${i===1?'inputmode="decimal"':''}>
          <button class="at-main">Проверить</button>
        </form>
        <div class="at-note" role="status" id="at-note-${i}"></div>
        <div class="at-next" hidden>
          ${i<2?'<button type="button" class="at-transfer"></button>':''}
          <a class="at-continue" href="${tasks[i][5]}">${tasks[i][6]} →</a>
          ${i===1 ? '<a class="at-continue" href="/school-discovery/class-set.html?topic=grid">Собрать задачи по клеткам →</a>' : ''}
        </div>
        ${i===0?'<details class="at-why" hidden><summary>Почему 12 делений?</summary><p></p></details>':''}
      </article>
      <aside class="at-aside">
        <h2>${i===2?'Курсы и практика':i===1?'Темы и задания ОГЭ':'Темы 5–6 классов'}</h2>
        ${routes[i].map(([symbol,name,caption,href])=>`<a class="at-topic" href="${href}">
          ${i===0?topicMark(symbol):`<span aria-hidden="true" class="at-symbol">${symbol==='↗'?'→':symbol}</span>`}
          <span>${name}<small>${caption}</small></span><span aria-hidden="true">→</span>
        </a>`).join('')}
        ${i===2 ? `<nav class="at-more" aria-label="Ещё для 10–11 классов">
          <a href="/ege-profil/trigonometry/">Тригонометрия</a>
          <a href="/?discovery=derivative#school-discovery">Производная</a>
          <a href="/?discovery=section3d#school-discovery">Сечения куба</a>
          <a href="/ege-profil/space-methods/">Векторы в пространстве</a>
          <a href="/ege-profil/start/index.html#practice/prob-independent/guided">Вероятность</a>
          <a href="/courses/#class-10-11">Учебники</a>
          <a href="/trainers/college-functions/">Функции · колледж</a>
          <a href="/trainers/college-logarithms/">Логарифмы · колледж</a>
          <a href="/trainers/college-stereometry/">Стереометрия · колледж</a>
          <a href="/ege-baza/path/index.html#lesson=practice-chart">Базовый ЕГЭ</a>
        </nav>` : `<nav class="at-more" aria-label="Повторить основы">
          <a href="/likbez/rentgen-scheta.html">Рентген счёта · 8 примеров</a>
          <a href="/foundations/">Основы математики · 5–8 классы</a>
        </nav>`}
      </aside>
    </section>`;
  }

  function mountGraph(page) {
    const q = name => page.querySelector(name);
    const range = q('input'), note=q('.at-note'), next=q('.at-toggle');
    const labels = ['Вверх','Вниз'];
    const examples = [[1,-2,1],[-1,2,-1]];
    let index=0, slope, start, target, prediction;
    const signed = b=>b<0?' − '+Math.abs(b):b?' + '+b:'';
    function draw(){
      const b=Number(range.value), y=v=>110-20*v;
      const line = (offset,color,dash='') =>
        `<path d="M10 ${y(offset-5*slope)}L210 ${y(offset+5*slope)}" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}"/>`;
      q('output').textContent = 'b = '+b;
      range.setAttribute('aria-valuetext','b = '+b);
      q('.at-drawing').innerHTML = `<svg viewBox="0 0 220 220" role="img" aria-label="Прямая пересекает ось ординат в точке (0; ${b})">
        <defs><pattern id="mx-grid" width="20" height="20" x="10" y="10" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#b6d3cd"/></pattern></defs>
        <rect x="10" y="10" width="200" height="200" fill="url(#mx-grid)"/>
        <path d="M6 110H215l-6-4m6 4-6 4M110 214V5l4 6m-4-6-4 6" stroke="#214356" fill="none"/>
        ${b===start?'':line(start,'#92623f','5 4')}${line(b,'#086457')}<circle cx="110" cy="${y(b)}" r="4.5" fill="#b64b11"/>
        <g font-size="12" fill="#122e42"><text x="204" y="100">x</text><text x="120" y="14">y</text><text x="95" y="125">0</text><text x="127" y="125">1</text><text x="94" y="94">1</text></g>
      </svg>`;
      if(prediction===undefined)return;
      const reached=b===target;
      next.hidden=!reached;
      const direction=target>start?0:1;
      if(!reached) {
        if(index===0)note.textContent='Передвинь ползунок до b = '+target+'. Следи за точкой на вертикальной оси.';
        else if(b===start)note.textContent='Теперь сдвинь прямую ползунком на 3 единицы вниз. Сравни с прогнозом.';
        else note.textContent='Сейчас сдвиг '+(b>start?'вверх':'вниз')+' на '+Math.abs(b-start)+'. Нужен сдвиг вниз на 3.';
        return;
      }
      const accurate=index===0 ? prediction===direction : prediction===target;
      const feedback=accurate?'Предсказание верно. ':index===0?'Сравни с пунктиром. ':
        'Твой прогноз b = '+prediction+'. Сдвиг отсчитываем от 2. Получаем 2 − 3 = −1. ';
      note.textContent=feedback+'При x = 0 было '+start+', стало '+target+'. Вся прямая сдвинулась '+labels[direction].toLowerCase()+' на '+Math.abs(start-target)+'. Наклон сохранился.';
    }
    function begin(){
      [slope,start,target]=examples[index];
      prediction=undefined;
      range.value=start; range.disabled=true; next.hidden=true; note.textContent='';
      q('h2').textContent=index?'Каким станет b?':'Куда сдвинется прямая?';
      next.textContent=index?'Ещё раз с начала':'Задача наоборот';
      q('.at-question').textContent=index?'Прямую y = −x + 2 сдвигают на 3 единицы вниз. Выбери новое значение b в формуле y = −x + b.':
        'В формуле y = x + b замени b = '+start+' на b = '+target+'. Сначала предскажи, куда сдвинется график.';
      const answers=q('.mx-predict');
      answers.replaceChildren();
      (index ? ['1','−3','−1'] : labels).forEach((label,i)=>{
        const button=document.createElement('button');
        button.type='button';button.textContent=label;
        button.addEventListener('click',()=>{
          prediction=index ? Number(label.replace('−','-')) : i;
          for(const item of answers.children)item.disabled=true;
          button.setAttribute('aria-pressed','true');
          range.disabled=false;draw();range.focus();
        });
        answers.append(button);
      });
      draw();
    }
    range.addEventListener('input',draw);
    next.addEventListener('click',()=>{index=1-index;begin();q('.mx-predict button').focus();});
    begin();
  }

  // Reuse the existing textbook destinations and load the OGE map only on request.
  function mountChoices(tools) {
    const bar=tools.querySelector('.at-choices');
    const gradeLinks=bar.querySelector('.at-grades');
    for(const a of document.querySelectorAll('#vybor .find-class a')) {
      const link=a.cloneNode(true);
      link.setAttribute('aria-label',a.getAttribute('aria-label') || a.textContent+' класс');
      gradeLinks.append(link);
    }
    const exams=bar.querySelector('.at-numbers');
    let loaded=false;
    async function loadNumbers(){
      if(loaded)return;
      loaded=true;
      try {
        await import('./oge-home-topics.js');
        const list=document.createDocumentFragment();
        for(const {number,title,href} of window.OGE_HOME_TOPICS){
          if(number>1 && number<=5)continue;
          const link=document.createElement('a');
          link.href=href;
          const label=number===1?'1–5':String(number);
          link.textContent=number===1?'1–5 · Практические задачи':label;
          link.setAttribute('aria-label','ОГЭ №'+label+' · '+title);
          link.title=title;
          list.append(link);
        }
        exams.replaceChildren(list);
      } catch {
        exams.textContent='Выбери задание в курсе ОГЭ.';
      }
    }
    const choices=[...bar.querySelectorAll('details')];
    for(const choice of choices) {
      // Close synchronously on older browsers without named details groups.
      choice.querySelector('summary').addEventListener('click',()=>{
        for(const other of choices)if(choice!==other)other.open=false;
      });
      choice.addEventListener('toggle',()=>{
        if(!choice.open)return;
        if(choice.contains(exams))loadNumbers();
      });
    }
    document.addEventListener('keydown',event=>{
      if(event.defaultPrevented || event.key!=='Escape')return;
      const opened=bar.querySelector('details[open]');
      if(opened){
        opened.open=false;
        opened.querySelector('summary').focus();
        event.preventDefault();
      }
    });
    function dismiss(event) {
      if(!bar.contains(event.target))for(const choice of choices)choice.open=false;
    }
    document.addEventListener('click',dismiss);
    document.addEventListener('focusin',dismiss);
    const updateExample=()=>{
      const input=tools.querySelector('#mx-school-query');
      if(!input)return false;
      input.placeholder='Дроби, ОГЭ №15, Виленкин';
      return true;
    };
    if(!updateExample() && tools.querySelector('.mx-find-pending')){
      const observer=new MutationObserver(()=>{
        if(updateExample() || !tools.querySelector('.mx-find-pending'))observer.disconnect();
      });
      observer.observe(tools,{childList:true,subtree:true});
    }
  }
  const choices=`<nav class="at-choices" aria-label="Быстрый выбор">
    <details name="at-choices">
      <summary>Класс<span> и учебник</span></summary>
      <div class="at-sheet">
        <strong>Учебники и задания по классу</strong>
        <div class="at-grades"></div>
        <a href="/courses/">Все учебники →</a>
      </div>
    </details>
    <details name="at-choices">
      <summary>ОГЭ<span> по номеру</span></summary>
      <div class="at-sheet">
        <strong>Номер задания ОГЭ</strong>
        <div class="at-numbers" aria-live="polite">Загружаем номера…</div>
        <a href="/oge/#all-topics">Все темы ОГЭ →</a>
      </div>
    </details>
    <details name="at-choices">
      <summary>Родителям</summary>
      <div class="at-sheet at-family">
        <strong>Что стоит повторить?</strong>
        <p>Предложите ребёнку выбрать класс или экзамен. После четырёх задач вы увидите, что потренировать. Это бесплатно, регистрация не нужна.</p>
        <a href="/lessons/diagnostika/#goals">Пройти диагностику →</a>
        <a href="/lessons/#formats">Занятия с автором и цены →</a>
      </div>
    </details>
  </nav>`;
  root.innerHTML=`<div class="at-tools">${choices}</div>
    <div role="tablist" aria-label="Попробуй сам">
    ${ages.map(([,title],i)=>`<button type="button" id="${tab(i)}" role="tab" aria-controls="${panel(i)}">${title.replace(' · ','<span class="at-separator"> · </span>')}</button>`).join('')}
    </div>
    ${ages.map(activity).join('')}
    <nav aria-label="Быстрый переход" class="at-shortcuts">
      <a href="/#learning-journey">Мой маршрут →</a>
      <a href="#mxq-riddle">10 загадок →</a>
      <a href="/?discovery=balance#school-discovery">10 открытий →</a>
      <a href="/vpr/">ВПР →</a>
      <a href="/mcko/">МЦКО →</a>
      <a href="/courses/">Учебники →</a>
      <a href="/books/">Книги →</a>
    </nav>`;

  const search=document.querySelector('#vybor .mx-find');
  const lab=document.getElementById('laboratoriya');
  const shortcuts=root.querySelector('.at-shortcuts');
  const extras=root.querySelector('.at-choices');
  lab.querySelector('.mx-lab-heading').after(extras);
  lab.append(shortcuts);
  if(search)root.querySelector('.at-tools').append(search);
  mountChoices(document.getElementById('vybor'));
  root.querySelector('.at-tools').after(document.querySelector('.mx-doors'));
  const tabs=[...root.querySelectorAll('[role="tab"]')];
  const pages=[...root.querySelectorAll('.at-page')];
  const standard = [0,4,2];
  const bar=root.querySelector('[role=tablist]');
  bar.insertBefore(tabs[4],tabs[1]);
  const offer=document.getElementById('jan-ege-2027');
  if(offer){
    pages[2].append(offer);
    const intensive=offer.querySelector('a');
    if (intensive) intensive.textContent =
      '4, 5, 8 и 9 января · ЕГЭ №13 и 15 или №18 и 19. Четыре занятия по 55 минут в группе · 4 400 ₽ за интенсив →';
    const expiry=Date.parse('2027-01-04T15:00:00+07:00');
    function refresh(){
      const wait=expiry-Date.now();
      offer.hidden=wait<=0;
      if(wait>0)setTimeout(()=>{offer.hidden=true;},wait);
    }
    refresh();
    window.addEventListener('pageshow',()=>{offer.hidden=Date.now()>=expiry;});
  }
  pages.forEach((page,i)=>{
    if(i===4)return mountGraph(page);
    if(i===0)return mountPair(page,ribbonActivity);
    if(i===1)return mountPair(page,terraceActivity);
    if(i===3)return mountTeacher(page);
    const graph=page.querySelector('.at-drawing');
    const slider=page.querySelector('[type=range]');
    const draw=()=>{
      const value=Number(slider.value);
      const number=String(value/10).replace('.',',');
      slider.setAttribute('aria-valuetext',value?'Разность абсцисс '+number:'Точки совпали, показана касательная');
      graph.innerHTML=tangent(value);
      page.querySelector('output').textContent='h = '+number;
    };
    draw();
    slider.addEventListener('input',draw);
    const form=page.querySelector('.at-form');
    if(!form)return;
    const note=page.querySelector('.at-note'),more=page.querySelector('.at-next');
    const answer=form.elements.guess;
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const [correct,text]=checkTangent(answer.value);
      note.classList.toggle('at-success',correct);
      note.textContent=text;
      more.hidden=!correct;
      if(!correct)answer.select();
      // At high zoom keep the feedback and focused field together.
      (correct && innerHeight>420?more:note).scrollIntoView({block:'nearest'});
    });
    answer.addEventListener('input',()=>{note.textContent='';more.hidden=true;});
  });

  // Keep the original activity usable if the extra examples cannot load.
  let profile;
  function showProfile() {
    if (profile) return;
    profile = import('./atlas-profile.js').then(module => {
      // Mounting the picker moves the original exercise into its new container.
      // Keep an in-progress keyboard interaction when the import arrives late.
      const exercise = pages[2].querySelector('article');
      const current = document.activeElement;
      const editing = exercise.contains(current);
      const bounds = editing && current.getBoundingClientRect();
      module.mount(pages[2]);
      if (editing && current.isConnected && document.activeElement === document.body) {
        current.focus({preventScroll:bounds.bottom <= 0 || bounds.top >= innerHeight});
      }
    }).catch(() => {
      pages[2].querySelector('.at-profile-error').hidden = false;
    });
  }
  pages.forEach(page=>{
    const aside=page.querySelector('.at-aside');
    if(!aside) return;
    const group=document.createElement('details');
    group.className='mx-related';
    const heading=document.createElement('summary');
    heading.textContent=aside.querySelector('h2').textContent;
    group.append(heading);
    aside.before(group);
    group.append(aside);
  });
  const fromHash=()=>ages.findIndex(([id])=>location.hash==='#'+id);
  function select(i,remember=false) {
    tabs.forEach((button,j)=>{
      button.hidden=!standard.includes(j) && i!==j;
      button.setAttribute('aria-selected',String(i===j));
      button.tabIndex=i===j?0:-1;
      pages[j].hidden=i!==j;
    });
    if(i===2)showProfile();
    if(remember){
      try{localStorage.setItem(key,ages[i][0]);}catch{/* The current tab still works. */}
      if(fromHash()>=0 || location.hash==='#two-shops' || location.hash==='#mxq-riddle'){
        history.replaceState(history.state,'',location.pathname+location.search+'#'+ages[i][0]);
      }
    }
  }
  tabs.forEach((button,i)=>{
    button.addEventListener('click',()=>select(i,true));
    button.addEventListener('keydown',e=>{
      const visible=[...bar.children].filter(b=>!b.hidden);
      const at=visible.indexOf(button), n=visible.length;
      const next={ArrowLeft:(at+n-1)%n,ArrowRight:(at+1)%n,Home:0,End:n-1}[e.key];
      if(next===undefined)return;
      e.preventDefault();
      select(tabs.indexOf(visible[next]),true);
      visible[next].focus();
    });
  });
  let active=fromHash();
  if(active<0){
    try{const choice=localStorage.getItem(key);active=ages.findIndex(([id])=>id===choice);}catch{}
  }
  select(fromHash()>=0 || standard.includes(active) ? active : 0);
  // The rotating question belongs to the lab, outside the first three choices.
  const daily=lab.querySelector('a[href="/widgets/#daily"]');
  let dailyStarted=false;
  function dailyQuestion() {
    if (!daily || dailyStarted) return;
    dailyStarted=true;
    const css=document.createElement('link');
    css.rel='stylesheet';
    css.href='/widgets/daily.css';
    document.head.append(css);
    import('../widgets/daily-task.js').then(({watchToday,dailyProgress})=>{
      daily.className='at-daily ym-hide-content';
      daily.innerHTML='<span><strong>Задача дня</strong><small></small></span>'+
        '<span class="at-daily-question"></span><span><span class="at-daily-solve">Решить →</span><small class="at-daily-streak"></small></span>';
      watchToday(current=>{
        const progress=dailyProgress(current.day);
        daily.querySelector('small').textContent=current.dateLabel;
        daily.querySelector('.at-daily-question').textContent=current.prompt;
        daily.querySelector('.at-daily-solve').textContent=progress.done ? 'Повторить →' : 'Решить →';
        daily.querySelector('.at-daily-streak').textContent=progress.length ? 'Серия · '+progress.length : '';
      });
      shortcuts.before(daily);
    }).catch(()=>{ /* Original link stays in the topic picker. */ });
  }
  const family=document.querySelector('.school-foot a[href="/lessons/demos/"]');
  const partners=document.querySelector('.school-foot a[href="/partners/"]');
  if (family) family.textContent='Родителям · 12 примеров без регистрации';
  if (partners) partners.textContent='Партнёрам · как рекомендовать занятия';
  for(const link of lab.querySelectorAll('a[data-at-open]')) link.href='#'+link.dataset.atOpen;
  root.hidden=false;
  function views(){
    const target=document.getElementById(location.hash.slice(1));
    const inLab=location.hash==='#two-shops' || lab.contains(target) || document.querySelector('.discoveries')?.contains(target);
    document.body.classList.toggle('mx-lab',!!inLab);
    if(inLab) dailyQuestion();
    if(inLab && target) requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
    if(fromHash()<0 && tabs.some((t,i)=>!standard.includes(i)&&t.getAttribute('aria-selected')==='true'))select(0);
  }
  views();
  window.addEventListener('hashchange',views);
  window.addEventListener('popstate',views);
  window.addEventListener('hashchange',()=>{
    const i=fromHash();
    if(i>=0){
      select(i);
      root.scrollIntoView({block:'start'});
      tabs[i].focus({preventScroll:true});
    }
  });
})();
