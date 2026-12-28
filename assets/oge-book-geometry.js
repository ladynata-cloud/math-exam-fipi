/* Short practice on the three printed geometry URLs. No score or storage. */
(() => {
  'use strict';
  const number = document.currentScript.dataset.task;
  const anchor = document.querySelector(number==='24' ? '.app > .head' : '.container > .lesson-head');
  if (!anchor || window.top !== window.self || document.getElementById('oge-book-step')) return;
  const panel = document.createElement('details');
  panel.id='oge-book-step';
  panel.dataset.task=number;
  const label = (x,y,s) => `<text x="${x}" y="${y}">${s}</text>`;
  const dot = (x,y) => `<circle class="point" cx="${x}" cy="${y}" r="3.4"/>`;
  const svg = (alt,body) => `<svg viewBox="0 0 320 240" role="img" aria-label="${alt}">${body}</svg>`;
  const tick = (path) => `<path class="angle" d="${path}"/>`;
  // n counts justified steps. Draw conclusions only once the pupil has reached them.
  function angle(n) {
    const x=86*Math.sin(42*Math.PI/180), y=119-86*Math.cos(42*Math.PI/180);
    const a=`${160-x} ${y}`, b=`${160+x} ${y}`;
    return svg('Центр O. Точка C внизу, A и B вверху. Центральный угол AOB равен 84°.'+
      (n?' Выделена дуга AB без точки C.':''), `
      <circle cx="160" cy="119" r="86"/>
      <path d="M${a} L160 119 L${b}" stroke-dasharray="5 4"/>
      <path d="M${a} L160 205 L${b}"/>
      <path class="angle" d="M145.28 102.65 A22 22 0 0 1 174.72 102.65"/>
      ${n? `<path class="accent" d="M${a} A86 86 0 0 1 ${b}"/>` : ''}
      ${n>=2?'<path class="angle" d="M148.53 175.13 A32 32 0 0 1 171.47 175.13"/>':''}
      ${dot(160,119)+dot(160,205)+dot(160-x,y)+dot(160+x,y)}
      ${label(88,46,'A')+label(232,46,'B')+label(160,227,'C')+label(175,137,'O')}
      ${label(160,86,'84°')+label(160,165,n>=3?'42°':'?')}`);
  }
  function proof(n) {
    return svg('В треугольнике ABC отрезок BM проведён из вершины B к стороне AC. BM — медиана и высота.'+
      (n>=3?' AM и MC отмечены одинаковыми штрихами. Углы при M прямые.':''), `
      <path d="M26 192 L160 30 L160 192 Z" fill="#dff4ec"/>
      <path d="M294 192 L160 30 L160 192 Z" fill="#ffefd8"/>
      ${n>=1?tick('M93 184 v16 M227 184 v16'):''}
      ${n>=2?'<path class="accent" d="M160 30 V192"/>':''}
      ${n>=3?tick('M145 192 v-15 h15 M175 192 v-15 h-15'):''}
      ${n>=5?'<path class="accent" d="M26 192 L160 30 L294 192"/>':''}
      ${dot(160,192)+label(24,215,'A')+label(160,22,'B')+label(296,215,'C')+label(160,215,'M')}`);
  }
  function tangent(n) {
    // Scale 11 px per unit. Centres differ by (132,-55); distance 143 = 44+99.
    return svg('Окружности радиусов 4 и 9 касаются внешним образом. AB — общая внешняя касательная.'+
      (n>=3?' Отрезок O₁K параллелен AB, точка K на радиусе O₂B.':''), `
      <circle cx="69" cy="166" r="44"/><circle cx="201" cy="111" r="99"/>
      <path d="M12 210 H309 M69 210 V166 L201 111 V210"/>
      ${n>=1?label(130,128,'13'):''}
      ${n>=2?tick('M69 198 h12 v12 M201 198 h-12 v12'):''}
      ${n>=3?`<path d="M69 166 L201 111 V166Z" fill="#ccece4" fill-opacity=".48"/>
        <path class="accent" d="M69 166 H201"/>${tick('M189 166 v-12 h12')}
        ${dot(201,166)+label(217,171,'K')+label(218,194,'4')+label(180,147,n>=4?'5':'?')}`:''}
      ${n>=5?'<path class="accent" d="M69 210 H201"/>':''}
      ${dot(69,166)+dot(201,111)+dot(69,210)+dot(201,210)}
      ${label(50,162,'O₁')+label(215,101,'O₂')+label(69,231,'A')+label(201,231,'B')}
      ${label(54,192,'4')+label(257,151,'O₂B = 9')+label(135,231,n>=5?'12':'?')}`);
  }
  const topics = {
    16: {
      page:51, key:'d02', full:'oge-task16-circle', draw:angle,
      given:'∠AOB = 84°. Найди вписанный угол ACB, который опирается на ту же дугу.',
      steps:[
        {q:'На какую дугу AB опирается угол ACB?', options:['Через C','Без C'], answer:1,
         hint:'Найди вершину вписанного угла. Она остаётся вне нужной дуги.',
         wrong:'Точка C — вершина угла. Выбери дугу между A и B, которая не проходит через вершину.',
         ok:'Выделена дуга AB без точки C. Её градусная мера равна 84°.'},
        {q:'Как ∠ACB связан с ∠AOB?', options:['Вдвое меньше','Равен ему','Вдвое больше'], answer:0,
         hint:'У обоих углов одна дуга. Какой из углов центральный?',
         wrong:'Угол с вершиной в центре равен градусной мере дуги. Вписанный угол равен половине этой меры.',
         ok:'Вписанный угол равен половине центрального, если они опираются на одну дугу.'},
        {q:'Сколько градусов в угле ACB?', answer:42,
         hint:'Раздели 84° на две равные части.',
         wrong:'Проверь в обратную сторону. Удвоенный ответ должен дать 84°.',
         ok:'∠ACB = 84° : 2 = 42°. Проверяем. 42° · 2 = 84°.'}
      ]
    },
    24: {
      page:63, key:'d03', full:'oge-task24-proofs', draw:proof,
      given:'В △ABC отрезок BM — медиана и высота. Докажи, что AB = CB.',
      steps:[
        {q:'Что следует из определения медианы BM?', options:['AM = MC','BM = MC','AB = CB'], answer:0,
         hint:'Как медиана делит сторону, к которой проведена?',
         wrong:'Медиана соединяет вершину с серединой противоположной стороны. Ищи две части AC.',
         ok:'M — середина AC, поэтому AM = MC. На рисунке появились одинаковые штрихи.'},
        {q:'Какая сторона общая у △ABM и △CBM?', options:['AC','BM','AB'], answer:1,
         hint:'Найди границу двух цветных треугольников.',
         wrong:'Нужен один отрезок, который целиком принадлежит обеим фигурам как сторона.',
         ok:'BM — общая сторона. Теперь известны две пары равных сторон.'},
        {q:'Какие углы прямые по определению высоты?', options:['∠ABM = ∠CBM','∠AMB = ∠CMB = 90°'], answer:1,
         hint:'Укажи точку пересечения высоты и основания. В записи угла её буква стоит посередине.',
         wrong:'Одного свойства высоты мало для равенства углов при B. Посмотри на углы при M.',
         ok:'BM ⟂ AC. Оба угла при M прямые и лежат между равными сторонами.'},
        {q:'Что мы уже установили для двух треугольников?', options:['Равны две пары сторон и углы между ними','Равны все три пары сторон','Известно лишь равенство прямых углов'], answer:0,
         hint:'Сопоставь AM и MC, общую BM и углы при M.',
         wrong:'Равенство третьих сторон ещё предстоит доказать. Сравни две пары сторон и углы между ними.',
         ok:'△ABM = △CBM по первому признаку. Для прямоугольных треугольников можно также сказать «по двум катетам».'},
        {q:'Какая сторона второго треугольника соответствует AB?', options:['BM','CM','CB'], answer:2,
         hint:'Вершине A соответствует C, вершине B — сама B.',
         wrong:'AB лежит против прямого угла. Найди гипотенузу второго треугольника.',
         ok:'AB = CB как соответствующие стороны равных треугольников. Значит, △ABC равнобедренный.'}
      ]
    },
    25: {
      page:65, key:'d01', full:'oge-task25-geometry', draw:tangent,
      given:'Окружности радиусов 4 и 9 касаются внешним образом. Найди отрезок AB общей внешней касательной.',
      steps:[
        {q:'Чему равно расстояние O₁O₂?', answer:13,
         hint:'Отрезок между центрами проходит через точку касания окружностей.',
         errors:{5:'Разность подошла бы для внутреннего касания. Здесь точка касания находится между центрами.'},
         wrong:'Проследи путь от одного центра через точку касания до другого. Сложи длины двух радиусов.',
         ok:'При внешнем касании O₁O₂ = 4 + 9 = 13.'},
        {q:'Как расположены радиусы O₁A и O₂B относительно AB?', options:['Лежат на AB','Перпендикулярны AB'],answer:1,
         hint:'Вспомни свойство радиуса, проведённого в точку касания.',
         wrong:'Проведи радиус к точке касания. Какой угол он образует с касательной по теореме?',
         ok:'Радиусы перпендикулярны AB, поэтому они параллельны друг другу.'},
        {q:'Как провести из O₁ отрезок до O₂B, чтобы получить прямоугольник?', options:['Параллельно AB','Через B','Перпендикулярно AB'],answer:0,
         hint:'Новая сторона прямоугольника должна лежать напротив AB.',
         wrong:'Нужно пересечь O₂B под прямым углом. Как должна располагаться новая сторона относительно AB?',
         ok:'Провели O₁K ∥ AB. В прямоугольнике O₁ABK противоположные стороны равны. KB = 4, O₁K = AB.'},
        {q:'Чему равен катет O₂K?', answer:5,
         hint:'K лежит между O₂ и B. Весь радиус равен 9, отрезок KB равен 4.',
         errors:{13:'13 — длина гипотенузы O₁O₂. Здесь нужна часть радиуса O₂B.',4:'4 — длина KB. Ищи оставшуюся часть радиуса.'},
         wrong:'Раздели радиус O₂B на две части. Если к ответу прибавить KB, должно получиться 9.',
         ok:'O₂K = O₂B − KB = 9 − 4 = 5. Получили прямоугольный треугольник с гипотенузой 13.'},
        {q:'Найди AB. Ему равен второй катет O₁K.', answer:12,
         hint:'По теореме Пифагора O₁K² = 13² − 5². Осталось извлечь квадратный корень.',
         errors:{144:'Ты нашёл квадрат длины. Какое положительное число в квадрате равно 144?',13:'Отрезок между центрами — гипотенуза. Нужен катет, он короче.'},
         wrong:'Проверь равенство AB² + 5² = 13². Не забудь извлечь корень.',
         ok:'AB = O₁K = √(169 − 25) = √144 = 12. Проверяем. 5² + 12² = 13².'}
      ]
    }
  };
  const topic=topics[number];
  if (!topic) return;
  const actions={16:'Найти вписанный угол',24:'Доказать, что AB = CB',25:'Две окружности · найти AB'};
  panel.innerHTML=`<summary><b></b><span>${actions[number]}</span><strong class="bk-cta">Решить по шагам</strong></summary><div class="bk-grid"></div>`;
  const action=panel.querySelector('.bk-cta');
  panel.addEventListener('toggle',()=>{
    action.textContent=panel.open?'Свернуть задачу':'Решить по шагам';
  });
  const body=panel.querySelector('.bk-grid');
  const find=selector=>panel.querySelector(selector);
  const steps=topic.steps;
  let i=0;
  body.innerHTML=`<div class="bk-art"></div><div>
    <p class="bk-given"></p>
    <div class="bk-question" tabindex="-1"><span class="bk-count"></span><span id="bk-prompt"></span></div>
    <form class="bk-controls"></form>
    <div class="bk-feedback" role="status" aria-live="polite"></div>
    <div class="bk-row"><button class="bk-small" type="button">Подсказка к шагу</button>
    <button type="button" class="bk-go" hidden>Дальше</button></div></div>`;
  find('.bk-given').textContent=topic.given;
  const feedback=find('.bk-feedback'), form=find('form'), help=find('.bk-small'), next=find('.bk-row .bk-go');
  const links=document.createElement('nav');
  links.setAttribute('aria-label','Продолжить подготовку к ОГЭ');
  links.className='bk-links';
  links.innerHTML=`<a>Три задачи по теме</a>
    <a>Задание ОГЭ №${number}</a>
    <a></a>`;
  panel.append(links);
  const show=(msg,state)=>{
    feedback.dataset.state=state;
    feedback.textContent=msg;
  };
  // A complete worked example leads to a new problem without multiple choice.
  // The pupil compares arguments. Never award a mark for opening the model.
  let transfer, draft;
  if (number==='24' || number==='25') {
    const prove=number==='24';
    const question=prove
      ? 'В треугольнике ABC стороны AB и AC равны. Точки D и E лежат соответственно на AB и AC, причём BD = CE. Докажи, что BE = CD.'
      : 'В равнобедренную трапецию с основаниями 8 и 18 вписана окружность. Найди площадь трапеции. Объясни, где понадобилось условие об окружности.';
    const hint=prove
      ? 'В каких треугольниках BE и CD будут соответствующими сторонами? Запиши AD и AE через разности известных отрезков.'
      : 'Из одной вершины проведены две касательные. Сравни их отрезки от вершины до точек касания. Как связаны суммы противоположных сторон?';
    const model=prove ? [
      'Если D и E совпали с A, то BE = BA = CA = CD. В остальных случаях рассмотрим △ABE и △ACD.',
      'AB = AC и BD = CE по условию. Вычитаем равные отрезки. AD = AB − BD = AC − CE = AE.',
      'Углы BAE и CAD совпадают, так как лучи AE и AC совпадают, как и лучи AD и AB. Это углы между равными сторонами.',
      'Треугольники равны по двум сторонам и углу между ними. Значит, BE = CD как соответствующие стороны.'
    ] : [
      'Отрезки касательных, проведённых из каждой вершины, попарно равны. В каждой сумме противоположных сторон встречается по одному отрезку из каждой пары.',
      'Поэтому сумма боковых сторон равна 8 + 18 = 26. Они равны, значит, каждая равна 13.',
      'Две высоты с концов меньшего основания отсекают равные прямоугольные треугольники. Горизонтальный катет равен (18 − 8) / 2 = 5.',
      'Высота равна √(13² − 5²) = 12. Площадь равна (18 + 8) · 12 / 2 = 156.'
    ];
    transfer=document.createElement('section');
    transfer.className='bk-transfer';
    transfer.tabIndex=-1;
    transfer.hidden=true;
    transfer.innerHTML=`<h3>Теперь самостоятельно</h3><p>${question}</p>
      <label>Запиши ход решения<textarea rows="4" autocomplete="off" spellcheck="false" maxlength="12000"></textarea></label>
      <p class="bk-note">Самопроверка без баллов. Черновик хранится в этом браузере. Чтобы удалить его, очисти поле.</p>
      <button type="button" aria-expanded="false">С чего начать?</button>
      <p hidden>${hint}</p>
      <button type="button" aria-expanded="false">Сравнить с образцом</button>
      <div hidden><ol>${model.map(line=>'<li>'+line+'</li>').join('')}</ol>
      <b>${prove?'В твоём доказательстве указаны обе пары сторон, угол между ними и причина равенства BE и CD?':'В твоём решении есть обоснование для каждой длины и формула площади?'}</b></div>`;
    draft=transfer.querySelector('textarea');
    const draftKey='mathexam.ogeBook.written.v1.'+number;
    const draftNote=transfer.querySelector('.bk-note');
    const unavailable='Самопроверка без баллов. Браузер не сохранил черновик. Скопируй текст перед закрытием страницы.';
    const savedNote=draftNote.textContent;
    try{
      draft.value=(localStorage.getItem(draftKey)||'').slice(0,draft.maxLength);
    }catch(e){draftNote.textContent=unavailable;}
    draft.addEventListener('input',()=>{
      try{
        if(draft.value.trim())localStorage.setItem(draftKey,draft.value);
        else localStorage.removeItem(draftKey);
        draftNote.textContent=savedNote;
      }catch(e){draftNote.textContent=unavailable;}
    });
    for(const button of transfer.querySelectorAll('button')){
      const target=button.nextElementSibling, label=button.textContent;
      button.onclick=()=>{
        target.hidden=!target.hidden;
        button.setAttribute('aria-expanded',String(!target.hidden));
        button.textContent=target.hidden?label:target.tagName==='P'?'Скрыть подсказку':'Скрыть образец';
      };
    }
    body.after(transfer);
  }
  function render(focus) {
    if(transfer){
      transfer.hidden=!draft.value.trim();
      for(const b of transfer.querySelectorAll('button[aria-expanded="true"]'))b.click();
    }
    const s=steps[i];
    find('.bk-art').innerHTML=topic.draw(i);
    find('.bk-count').textContent=`Шаг ${i+1} из ${steps.length}`;
    find('#bk-prompt').textContent=s.q;
    form.replaceChildren();
    panel.classList.remove('bk-done');
    links.firstElementChild.textContent='Три задачи по теме';
    form.hidden=false; help.hidden=false; next.hidden=true;
    show('','');
    if (s.options) {
      s.options.forEach((option,j)=>{
        const button=document.createElement('button');
        button.type='button';
        button.textContent=option;
        button.onclick=()=>check(j);
        form.append(button);
      });
    } else {
      form.innerHTML='<input aria-labelledby="bk-prompt" inputmode="decimal" autocomplete="off" maxlength="16"><button class="bk-go" type="submit">Проверить</button>';
    }
    if(focus) find('.bk-question').focus({preventScroll:true});
  }
  function check(value) {
    const s=steps[i];
    if(form.hidden) return;
    if(value!==s.answer){
      show(s.errors?.[value] || s.wrong,'wrong');
      const input=find('input');
      if(input){input.focus();input.select();}
      return;
    }
    find('.bk-art').innerHTML=topic.draw(i+1);
    show(s.ok,'right');
    form.hidden=true; help.hidden=true; next.hidden=false;
    next.textContent=i===steps.length-1?'Повторить разбор':'Следующий шаг';
    const done=i===steps.length-1;
    if(done){
      panel.classList.add('bk-done');
      if(transfer) transfer.hidden=false;
      links.firstElementChild.textContent='Решить три задачи →';
    }
    (done?(transfer||links.firstElementChild):next).focus({preventScroll:true});
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const input=find('input');
    if(!input)return;
    const raw=input.value.trim().replace(',','.');
    if(!/^\d+(?:\.\d+)?$/.test(raw)){
      show('Введи одно число без единиц измерения.','wrong');
      input.focus();return;
    }
    check(Number(raw));
  };
  help.onclick=()=>show(steps[i].hint,'hint');
  next.onclick=()=>{i=(i+1)%steps.length;render(true);};
  render(false);
  const path = document.createElement('nav');
  path.className = 'bk-course';
  path.setAttribute('aria-label','Указатель книги и курс ОГЭ');
  // A QR carries the same address in both editions. Let the reader change
  // numbering without reloading the picture, answer or current proof step.
  path.innerHTML = `<a>Весь курс ОГЭ — 25 заданий</a>
    <span class="bk-return">
      <select aria-label="Издание книги">
        <option value="75">Литрес</option><option value="79">PDF</option>
      </select>
      <a></a>
    </span>`;
  const edition=path.querySelector('select');
  if(new URLSearchParams(location.search).get('edition')==='79') edition.value='79';
  function setEdition(){
    const pdf=edition.value==='79';
    const p=topic.page+(pdf && number!=='16'?1:0);
    const context=pdf?'?edition=79':'';
    const index=`/books/oge-links.html?edition=${edition.value}&p=${p}#find-topic`;
    find('summary b').textContent=`ОГЭ №${number} · книга, с. ${p}`;
    links.children[0].href=`/books/oge-practice/?edition=${edition.value}&t=${topic.key}&p=${p}`;
    links.children[1].href=`/trainers/${topic.full}.html${context}`;
    links.children[2].href=index;
    links.children[2].textContent='К странице '+p;
    path.firstElementChild.href='/oge/'+context+'#all-topics';
    if(number==='24'){
      const route='https://mathexam.space/oge/skills/?route=route-second-n24-congruence';
      const support=document.querySelector('a[href="'+route+'"],a[href="'+route+'&edition=79"]');
      if(support) support.href=route+(pdf?'&edition=79':'');
    }
    const home=path.querySelector('.bk-return a');
    home.href=index;
    home.textContent='С. '+p;
    home.setAttribute('aria-label','К странице '+p+' книги');
  }
  edition.addEventListener('change',setEdition);
  window.addEventListener('pageshow',setEdition);
  setEdition();
  anchor.before(panel, path);
  const lesson=document.getElementById('lesson');
  const layout=lesson?.closest('.layout');
  if(layout){
    const container=anchor.parentElement;
    const moveSchoolLinks=()=>{
      const school=container.querySelector(':scope > [data-oge-school]');
      if(!school)return;
      const working=['2','3'].includes(lesson.dataset.lessonStage);
      if(working && school.previousElementSibling!==layout)layout.after(school);
      if(!working && school.nextElementSibling!==panel)panel.before(school);
    };
    // Keep the mathematical condition and first control on the first screen.
    // The same links go back above the lesson when the learner returns to the map.
    const observe=new MutationObserver(moveSchoolLinks);
    observe.observe(lesson,{attributeFilter:['data-lesson-stage']});
    observe.observe(container,{childList:true});
    moveSchoolLinks();
  }

  if (number==='24') {
    // The original buttons open the quiz and the result above the mobile toolbar.
    // Follow those transitions after the proof trainer has rendered the new step.
    function reveal(id) {
      const target=document.getElementById(id);
      if (window.innerWidth>820 || !target?.getClientRects().length) return;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    }
    document.getElementById('nextBtn')?.addEventListener('click',()=>reveal('poolTtl'));
    document.getElementById('pool')?.addEventListener('click',event=>{
      if(window.innerWidth>820 || !event.target.closest('button')) return;
      if(msg?.classList.contains('err')) msg.scrollIntoView({block:'nearest'});
      else reveal('finLbl');
    });
    // Explain the original manipulation to readers who skipped the previous lesson.
    const msg=document.getElementById('msg');
    const note=document.querySelector('.law');
    const intro='Доказывать будем тем же наложением, которое вы делали руками. С чего оно начиналось?';
    if (msg) {
      const clarify=()=>{
        if(msg.textContent===intro) msg.textContent='Мысленно наложи один треугольник на другой. Какие равные углы нужно совместить сначала?';
      };
      clarify();
      new MutationObserver(clarify).observe(msg,{childList:true});
      msg.setAttribute('role','status');
    }
    if(note) for(const node of note.childNodes) {
      if(node.nodeType===Node.TEXT_NODE && node.textContent.includes('которое вы делали руками')) {
        node.textContent='При наложении сначала совместили равные углы. Равенство сторон позволило совместить точки B и B₁, затем C и C₁. Так совпали оба треугольника.';
      }
    }
  }
  if(number==='25') {
    const heading=anchor.querySelector('.pill');
    if(heading) {
      heading.classList.add('bk-distance');
      heading.textContent='r — радиус, d — расстояние от центра до прямой';
    }
  }
})();

// Optional united book route. Never load the personal course in shared or exam views.
(() => {
  if (self !== top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
      window.OgeCourseSharedMode || window.MathExamLearning?.managed ||
      /[?&](?:board|teacher|learning|groupLesson|g7-board|room|exam|embed|embedded|offline|preview|print)(?:=|&|$)/.test(location.search) ||
      document.querySelector('script[data-oge-school-entry]')) return;
  const src = document.createElement('script');
  src.dataset.ogeSchoolEntry = '1';
  src.src = '/assets/oge-wayfinding.js';
  document.head.append(src);
})();
