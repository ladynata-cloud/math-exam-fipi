/* Interactive start for the public homepage. Keep the book, embeds and legacy viewer independent. */
(() => {
  'use strict';
  const root = document.getElementById('atlas-entrance');
  if (!root || window.self !== window.top || window.MathExamBookEdition ||
      document.body.dataset.mxSchool !== 'home') return;

  const key = 'mathExam.home.audience.v1';
  const ages = [
    ['5-6','5–6 класс','5–6 класс','Дроби','Сколько ленты осталось?'],
    ['7-9','7–9 · ОГЭ','7–9 класс','Площадь по плану','Сколько нужно плитки?'],
    ['10-11','10–11 · ЕГЭ','10–11 класс','Производная','Какой наклон у касательной?'],
    ['teacher','Учителю','Учителю','Урок на 10 минут','Площадь по плану']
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
     ['△','Фигуры на сетке','ОГЭ №18 · длины и площади','/trainers/oge-task18-grid.html'],
     ['19','Геометрия по памяти','К ОГЭ №19 · вспомнить свойство по чертежу','/geometry-memory/?track=p'],
     ['25','Доказательство','ОГЭ №25 · первый ход','/exam-lab/oge25.html'],
     ['↗','Все задания ОГЭ','Выбрать тему или вариант','/oge/']],
    [['Σ','Весь профильный ЕГЭ','Курс, варианты и карта заданий','/ege-profil/'],
     ['✎','Тетрадь второй части','№ 13–19 · 30 задач с проверкой шага','/books/ege/profile-notebook.html'],
     ['19','Лаборатория чисел','От опыта с карточками к доказательству','/books/ege/profile-19.html'],
     ['ƒ','Алгебра и начала анализа','10–11 классы · Нелин и Лазарев','/school/nelin/'],
     ['◇','Стереометрия','Научись читать объёмный чертёж','/stereo-course/guide/']],
    [['50','50 тренажёров','Образцы и запросы к ИИ','/pedagogam/50-trenazherov/'],
     week,
     ['‹›','Курс веб-кодинга','Создать и изменить тренажёр','/pedagogam/deepseek/'],
     ['АБ','Самостоятельные работы','Задания для печати по классам','/pedagogam/raboty/'],
     ['?','Мастерская учителя','Вопрос ученику и лист наблюдения','/pedagogam/podskazki/'],
     ['↗','Все материалы','Подготовиться к уроку','/pedagogam/']]
  ];
  const tasks = [
    ['Было ¾ метра ленты. Отрезали ⅙ метра. Какая часть метра осталась?',
      'Разделить на одинаковые доли','Вернуть начальные доли','Ответ в виде дроби','? / ?',
      '/route/fractions/','Ещё одна задача на дроби'],
    ['Сторона клетки на плане соответствует 2 м. Терраса занимает 3 на 6 клеток. Сколько квадратных метров нужно покрыть плиткой?',
      'Показать длину и ширину','Скрыть размеры','Площадь в квадратных метрах','м²',
      '/school-discovery/grid-area.html','Пройти занятие по плану участка'],
    ['На графике y = x² точка A имеет координаты (1, 1). Приблизь B к A. Чему равен угловой коэффициент касательной в точке A?',
      '','','Угловой коэффициент','k',
      '/?discovery=derivative#school-discovery','Исследовать производную'],
    ['Покажите классу план. Что измерить, чтобы заказать плитку? А если нужен бордюр по краю?',
      'Выделить границу','Показать площадь']
  ];
  const graph = (description,inside) =>
    `<svg viewBox="0 0 480 142" role="img" aria-label="${description}">${inside}</svg>`;
  const label = (x,y,text,align='start') =>
    `<text x="${x}" y="${y}" text-anchor="${align}" fill="#142e42">${text}</text>`;
  function bands(split) {
    function band(y,n,filled,color,title) {
      let html = label(8,y-8,title)+label(472,y-8,'1 метр','end');
      for(let i=0;i<n;i++){
        html+=`<rect x="${8+i*465/n}" y="${y}" width="${465/n-2}" height="30" rx="3"
          fill="${i<filled?color:'#fff'}" stroke="#547681" stroke-width=".9"/>`;
      }
      return html;
    }
    return graph(split?'Верхняя лента занимает 9 двенадцатых, нижняя 2 двенадцатых метра.':
      'Две метровые шкалы. Наверху отмечены три четверти, внизу одна шестая.',
      band(30,split?12:4,split?9:3,'#10695d','Было')+
      band(99,split?12:6,split?2:1,'#b85219','Отрезали'));
  }
  function area(changed,teacher) {
    const edge = changed&&teacher;
    const marks = Array.from({length:5},(_,i)=>`M${65+34*i} 30v102`).join('')+'M31 64h204M31 98h204';
    return graph('Площадка 6 на 3 клетки. Одна сторона клетки соответствует двум метрам.'+
      (edge?' Выделена граница.':changed?' Размеры 12 м на 6 м.':''),
      `<rect x="31" y="30" width="204" height="102" fill="${edge?'#fff':'#bbdfd4'}"/>
       <path d="${marks}" stroke="#458277"/><rect x="31" y="30" width="204" height="102"
       fill="none" stroke="${edge?'#ae4810':'#06665c'}" stroke-width="${edge?5:2}"/>
       <path d="M31 40h10v-10 M225 30v10h10 M235 122h-10v10 M41 132v-10h-10" fill="none" stroke="#142e42" stroke-width="2"/>
       <path d="M31 24v-7h34v7" stroke="#994310" fill="none" stroke-width="2"/>`+
       label(74,21,'2 м')+label(265,57,teacher?(edge?'Бордюр по краю':'Плитка внутри'):'Размеры площадки')+
       label(265,86,teacher?(edge?'Длина · м':'Площадь · м²'):changed?'12 м × 6 м':'6 × 3 клетки'));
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
  function check(i,value) {
    const fail=text=>[false,text], pass=text=>[true,text];
    const v=value.trim().replace(',','.');
    if (!v) return fail('Сначала впиши свой ответ.');
    if (!i) {
      const m=/^(\d{1,6})\s*\/\s*(\d{1,6})$/.exec(v);
      if(!m)return fail('Введи дробь через знак /, например 1/3.');
      const a=Number(m[1]), b=Number(m[2]);
      if(!b)return fail('Знаменатель не может быть нулём. На сколько равных долей разделён метр?');
      if(a*12===b*7)return pass('Верно! Было 9/12 м, отрезали 2/12 м. Осталось 7/12 м.');
      if(a*12===b*11)return fail('Ты получил сумму длин. Отрезанный кусок надо убрать или прибавить?');
      if(a*4===b*3)return fail('Это длина ленты в начале. Сколько одинаковых долей нужно убрать?');
      if(b===12)return fail('В метре 12 долей. Сосчитай закрашенные доли в каждой строке и вычти нижнее число из верхнего.');
      return fail('Четверть и шестая разного размера. Раздели обе полоски на одинаковые доли и сравни закрашенные части.');
    }
    if(!/^[+-]?\d+(\.\d+)?$/.test(v))return fail('Введи одно число без обозначения единиц.');
    const a=Number(v);
    if(i===1){
      if(a===72)return pass('Верно! Одна клетка покрывает 4 м², а 18 клеток — 72 м².');
      if(a===36)return fail('Как ты получил 36? Если сложил длины сторон, что измерил? Если умножил 18 на 2, сколько квадратных метров в одной клетке?');
      if(a===18)return fail('На плане действительно 18 клеток. Какую площадь имеет квадрат со стороной 2 м?');
      return fail('Найди длину и ширину в метрах. Как по ним вычислить площадь?');
    }
    if(a===2)return pass('Верно! Для y = x² производная равна 2x. В точке x = 1 наклон равен 2.');
    if(a===3)return fail('Такой наклон у секущей через (1, 1) и (2, 4). Что изменится, если приблизить B к A?');
    return fail('Сравни приращение y с приращением x. Для B с координатами (1 + h, (1 + h)²) упрости их отношение и уменьши h до нуля.');
  }

  const fraction = (a,b)=>`<span class="at-frac"><span>${a}</span><span>${b}</span></span>`;
  const tab = i=>'atlas-tab-'+ages[i][0];
  const panel = i=>'atlas-part-'+ages[i][0];
  function activity(row,i) {
    const [,,grade,subject,title]=row;
    const [prompt,action,,input,example]=tasks[i];
    return `<section class="at-page" id="${panel(i)}" role="tabpanel" aria-labelledby="${tab(i)}" hidden>
      ${i===2 ? '<p class="at-profile-error" hidden>Примеры не загрузились. <a href="/ege-profil/#course-catalog">Открыть задания № 1–19 в курсе</a></p>' : ''}
      <article>
        <p class="at-meta">${grade} <span>/</span> ${subject}</p>
        <h2>${title}</h2>
        <p class="at-question">${prompt}</p>
        <div class="at-pad">
          <div class="at-drawing"></div>
          ${i===2 ? '<label class="at-slide">Приблизить B <input type="range" min="0" max="10" value="10" aria-label="Расстояние между абсциссами A и B"><output>h = 1</output></label>'
            : `<button type="button" class="at-toggle" aria-pressed="false">${action}</button>`}
        </div>
        ${i===3 ? `<div class="at-files">
          <a class="at-main" download href="/downloads/pedagogam/grid-sheet.pdf">Лист без ответов ↓</a>
          <a href="/school-discovery/class-set.html">Выбрать 3–5 задач →</a>
          <a download href="/downloads/pedagogam/MathExam-Web.zip">Практикум по веб-кодингу · ZIP ↓</a>
        </div>` :
        `<form class="at-form" autocomplete="off">
          <span class="at-expression" aria-hidden="true">${i===0?fraction(3,4)+' − '+fraction(1,6)+' =':i===1?'S =':'k ='}</span>
          <input name="guess" aria-label="${input}" maxlength="20" placeholder="${example}" ${i===1?'inputmode="decimal"':''}>
          <button class="at-main">Проверить</button>
        </form>
        <div class="at-note" role="status"></div>
        <div class="at-next" hidden>
          <a class="at-continue" href="${tasks[i][5]}">${tasks[i][6]} →</a>
          ${i===1 ? '<a class="at-continue" href="/school-discovery/class-set.html?topic=grid">Собрать задачи по клеткам →</a>' : ''}
        </div>`}
      </article>
      <aside class="at-aside">
        <h2>${i===3?'Подготовить занятие':i===2?'Курсы и практика':'Что сейчас трудно?'}</h2>
        ${routes[i].map(([symbol,name,caption,href])=>`<a class="at-topic" href="${href}">
          <span aria-hidden="true" class="at-symbol">${symbol}</span>
          <span>${name}<small>${caption}</small></span><span aria-hidden="true">→</span>
        </a>`).join('')}
        ${i===2 ? `<nav class="at-more" aria-label="Ещё для 10–11 классов">
          <a href="/ege-profil/trigonometry/">Тригонометрия</a>
          <a href="/?discovery=derivative#school-discovery">Производная</a>
          <a href="/?discovery=section3d#school-discovery">Сечения куба</a>
          <a href="/ege-profil/space-methods/">Векторы в пространстве</a>
          <a href="/ege-profil/start/index.html#practice/prob-independent/guided">Вероятность</a>
          <a href="/courses/#class-10-11">Учебники</a>
          <a href="/ege-baza/path/index.html#lesson=practice-chart">Базовый ЕГЭ</a>
        </nav>` : ''}
      </aside>
    </section>`;
  }
  root.innerHTML=`<div class="at-tools">
    <div role="tablist" aria-label="Выберите класс или материалы для учителя">
    ${ages.map(([,title],i)=>`<button type="button" id="${tab(i)}" role="tab" aria-controls="${panel(i)}">${title.replace(' · ','<span class="at-separator"> · </span>')}</button>`).join('')}
    </div></div>
    ${ages.map(activity).join('')}
    <nav aria-label="Быстрый переход" class="at-shortcuts">
      <a href="/#learning-journey">Мой маршрут →</a>
      <a href="#mxq-riddle">10 загадок →</a>
      <a href="/?discovery=balance#school-discovery">10 открытий →</a>
      <a href="/courses/">Учебники →</a>
      <a href="/books/">Книги →</a>
    </nav>`;

  const search=document.querySelector('#vybor .mx-find');
  if(search)root.querySelector('.at-tools').append(search);
  const tabs=[...root.querySelectorAll('[role="tab"]')];
  const pages=[...root.querySelectorAll('.at-page')];
  const offer=document.getElementById('jan-ege-2027');
  if(offer){
    pages[2].querySelector('.at-aside').append(offer);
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
    const graph=page.querySelector('.at-drawing');
    const toggle=page.querySelector('.at-toggle');
    if(toggle){
      let changed=false;
      function draw(){
        graph.innerHTML=i===0?bands(changed):area(changed,i===3);
        toggle.textContent=tasks[i][changed?2:1];
        toggle.setAttribute('aria-pressed',String(changed));
      }
      draw();
      toggle.addEventListener('click',()=>{changed=!changed;draw();});
    }else{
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
    }
    const form=page.querySelector('.at-form');
    if(!form)return;
    const note=page.querySelector('.at-note'),more=page.querySelector('.at-next');
    const answer=form.elements.guess;
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const [correct,text]=check(i,answer.value);
      note.classList.toggle('at-success',correct);
      note.textContent=text;
      more.hidden=!correct;
      if(!correct)answer.select();
      (correct?more:note).scrollIntoView({block:'nearest'});
    });
    answer.addEventListener('input',()=>{note.textContent='';more.hidden=true;});
  });

  // Keep the original activity usable if the extra examples cannot load.
  let profile;
  function showProfile() {
    if (profile) return;
    profile = import('./atlas-profile.js').then(module => module.mount(pages[2])).catch(() => {
      pages[2].querySelector('.at-profile-error').hidden = false;
    });
  }
  const fromHash=()=>ages.findIndex(([id])=>location.hash==='#'+id);
  function select(i,remember=false) {
    tabs.forEach((button,j)=>{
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
      const next={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];
      if(next===undefined)return;
      e.preventDefault();
      select(next,true);
      tabs[next].focus();
    });
  });
  let active=fromHash();
  if(active<0){
    try{const choice=localStorage.getItem(key);active=ages.findIndex(([id])=>id===choice);}catch{}
  }
  select(Math.max(0,active));
  // Keep one ordinary link if the shared daily question is unavailable.
  const daily=document.querySelector('#vybor .picker-more a[href="/widgets/#daily"]');
  if (daily) {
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
      root.querySelector('.at-shortcuts').before(daily);
    }).catch(()=>{ /* Original link stays in the topic picker. */ });
  }
  const family=document.querySelector('.school-foot a[href="/lessons/demos/"]');
  const partners=document.querySelector('.school-foot a[href="/partners/"]');
  if (family) family.textContent='Родителям · 12 примеров без регистрации';
  if (partners) partners.textContent='Партнёрам · как рекомендовать занятия';
  root.hidden=false;
  document.getElementById('home-title').textContent='Темы и загадки';
  window.addEventListener('hashchange',()=>{
    const i=fromHash();
    if(i>=0){
      select(i);
      root.scrollIntoView({block:'start'});
      tabs[i].focus({preventScroll:true});
    }
  });
})();
