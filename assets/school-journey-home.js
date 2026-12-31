/* Public home route; no API, no mastery writes and no personal data. */
(function ui(){
  'use strict';
  // Enhance only the live home. Preserve the static routes and numbered viewer
  // links used by bookmarks, embedded lessons and the fixed book editions.
  const standard = document.body.dataset.mxSchool === 'home' &&
    !window.MathExamBookEdition && window.self === window.top;
  const entrance = document.querySelector('#vybor a[href="#learning-journey"]');
  const by=id=>document.getElementById(id);
  function label(selector,text) {
    const a=document.querySelector(selector);
    if(a)a.textContent=text;
  }
  function arrangeHome() {
    const teachers=by('other-courses'),workshop=document.querySelector('#vybor .mx-web-course');
    const heading=teachers?.querySelector('h2');
    if(heading&&workshop){
      workshop.parentElement.setAttribute('aria-label','Каталог учебников');
      workshop.replaceChildren('Создать тренажёр · веб-кодинг');
      heading.after(workshop);
    }
    label('.site-header a[href="/lessons/"]','Репетитор');
    label('.meet .actions a[href="/lessons/"]','Платные занятия и цены');
    label('#vybor a[href="/lessons/diagnostika/"]','С чего начать? 4 задачи');
    label('#vybor a[href="#ekzameny"] .card-title','ОГЭ, ЕГЭ, ВПР и МЦКО');
    label('#exam-title','ОГЭ, ЕГЭ, ВПР и МЦКО');
    label('footer a[href="/books/oge-links.html"]','Курс молодого ОГЭшника · по страницам книги');
    label('#other-courses a[href="/topics/metod-arzhenikova/"]','Как решать задачи по схемам · метод Арженикова');
    label('#other-courses a[href*="arzhenikov-map"]','Задачи по схемам · карта уроков');
    label('.school-foot .social a[href*="t.me/"]','Telegram автора');
    label('.school-foot .social a[href*="vk.ru/"]','ВКонтакте автора');
    label('.foot-news > span','Новости MathExam');

    // Group the existing links by purpose. Keep their canonical destinations
    // in the HTML, so the exam picker and the shortcuts cannot drift apart.
    const shortcuts=by('sj-fallback'),courses=shortcuts?.parentElement;
    const exam=by('oge-models'),vpr=courses?.querySelector('a[href="/vpr/"]')?.closest('article');
    const pdf=document.querySelector('#vybor a[href="/oge/variants/2027/"]');
    if(!courses||!exam||exam.parentElement!==shortcuts||!vpr||!pdf)return;
    const subjects=document.createElement('div'),exams=document.createElement('div');
    const rows=[[subjects,'Школьные курсы'],[exams,'Экзамены, ВПР и МЦКО']];
    for(const [row,title] of rows){
      const h=document.createElement('strong');
      h.textContent=title;
      row.className='course-row';
      row.setAttribute('role','group');
      row.setAttribute('aria-label',title);
      row.append(h);
    }
    let row=subjects;
    for(const item of Array.from(shortcuts.children)){
      if(item===exam)row=exams;
      row.append(item);
    }
    exams.append(vpr);
    const mcko=courses.querySelector('a[href="/mcko/"]')?.closest('article');
    if(mcko)exams.append(mcko);
    exams.append(pdf);
    shortcuts.append(subjects,exams);
    courses.classList.add('grouped');
    label('#where-to-start','Курсы и экзамены');
    by('learning-journey')?.setAttribute('aria-label','План занятий, курсы и экзамены');
    by('learning-journey')?.removeAttribute('aria-labelledby');
    label('.fast-courses a[href="/foundations/"]','Основы математики');
    label('.fast-courses a[href="/oge/variants/2027/"]','Пробники ОГЭ · PDF');
  }
  // The lesson sets the due date. The home page only reads the reminder.
  function gridReminder(){
    const card=by('grid-week'),key='mathexam.grid.reminder.v1';
    if(!card)return;
    let timer;
    function refresh(){
      clearTimeout(timer);
      let mark;
      try{mark=JSON.parse(localStorage.getItem(key));}catch(_){/* No readable reminder. */}
      const due=mark?.nextCheckDueAt;
      const pending=mark?.checked===false&&Number.isSafeInteger(due)&&due>0;
      const now=Date.now();
      card.hidden=!pending||due>now;
      if(pending&&due>now)timer=setTimeout(refresh,Math.min(due-now,2147483647));
    }
    refresh();
    window.addEventListener('pageshow',refresh);
    window.addEventListener('storage',event=>{if(event.key===key||event.key===null)refresh();});
  }
  if(standard){arrangeHome();gridReminder();}
  // Reuse the course links when the exam topic is open. The ordinary anchor
  // reaches the same courses without JS and in a cached copy of the page.
  const examLinks=document.querySelector('.exam-pick');
  if(examLinks){
    const fallback=examLinks.firstElementChild;
    const links=['/vpr/','/mcko/','/oge/','/ege-baza/','/ege-profil/'].map(href=>
      document.querySelector('.fast-courses a[href="'+href+'"]')?.cloneNode(true));
    if(links.every(Boolean)){
      const showExams=()=>examLinks.replaceChildren(...(location.hash==='#ekzameny'?links:[fallback]));
      window.addEventListener('hashchange',showExams);
      showExams();
    }
  }
  const root=document.getElementById('learning-journey'),m=window.MathExamSchoolJourney,registry=window.LearningPreparation;
  if(!root||!m||!registry)return; // the original static choices remain visible
  const key='mathExam.schoolJourney.selection.v1';
  const detourKey='mathExam.schoolJourney.detour.v1';
  let choice=m.selection(null),saved=true,probeChecked=false;
  // Exposure is only a transient tab-local UI fact, never mastery or a stored attempt.
  const exposed=new Set();
  let previous=false;
  try{
    const raw=JSON.parse(localStorage.getItem(key)||'null');
    choice=m.selection(raw);
    previous=raw?.node===choice.node&&raw?.goal===choice.goal;
  }catch(_){saved=false;}
  const goal=by('sj-goal'),topic=by('sj-topic'),map=by('sj-map'),details=by('sj-details'),form=by('sj-probe'),result=by('sj-result'),note=by('sj-storage');
  const element=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e;};
  const button=(text,handler)=>{const b=element('button',text);b.type='button';b.addEventListener('click',handler);return b;};
  const link=(text,href)=>{const a=element('a',text);a.href=href;return a;};
  const fractionsPath='/trainers/fractions-to-equations.html';
  const routeLabel='От дробей до уравнений · 5 задач с разбором';
  // A direct link outside the numbered viewer. Do not shift saved #otkryt links.
  for(const id of ['drobi','uravneniya']){
    const list=by(id)?.querySelector('.lesson-list');
    if(!list)continue;
    const li=element('li'),a=link(routeLabel,fractionsPath);
    a.className='lesson-title';
    a.style.cssText='display:flex;align-items:center;min-height:48px;padding:.65rem 1rem;color:#085949;background:#e6f4ee;border-radius:12px';
    li.append(a);list.append(li);
  }
  function showStorageNote(){note.textContent=saved?'Запоминается только твой выбор. К теме можно вернуться с этого устройства.':'Браузер не разрешил прочитать или сохранить выбор. Можно продолжать заниматься.';}
  function showChoice(){
    if(standard&&entrance)entrance.textContent=previous?'Мой план · '+m.find(choice.node).title:'Составить план занятий';
  }
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(choice));saved=true;}catch(_){saved=false;}
    // Keep the original in-plan topic across nested reviews, in this tab only.
    // Invalidate the old record first in case the new write exceeds the quota.
    try{
      sessionStorage.removeItem(detourKey);
      if(lastStep?.goal===choice.goal&&!m.goal(choice.goal).path.includes(choice.node)){
        sessionStorage.setItem(detourKey,JSON.stringify({...choice,from:lastStep.node}));
      }
    }catch(_){/* The current document still has lastStep. */}
    previous=true;showChoice();showStorageNote();
  }
  function setNode(id){if(!m.find(id))return;choice={goal:choice.goal,node:id};topic.value=id;persist();render();topic.focus();}
  for(const g of m.goals){const o=element('option',g.title);o.value=g.id;goal.append(o);}
  for(const group of [...new Set(m.nodes.map(n=>n.group))]){
    const opt=element('optgroup');opt.label=group;
    for(const n of m.nodes.filter(n=>n.group===group)){const o=element('option',n.title);o.value=n.id;opt.append(o);}
    topic.append(opt);
  }
  goal.value=choice.goal;topic.value=choice.node;
  const check=by('sj-check');
  const toggle=button('Проверить себя · 2 задачи',()=>{
    const opening=check.hidden;
    check.hidden=!opening;
    toggle.setAttribute('aria-expanded',String(opening));
    toggle.textContent=opening?'Свернуть задачи':'Проверить себя · 2 задачи';
    if(opening)form.querySelector('input')?.focus();
  });
  // The existing journey remains available when opened with a cached HTML file.
  if(check){
    toggle.className='check-choice';
    toggle.setAttribute('aria-controls',check.id);
    check.before(toggle);
  }
  // The device-wide selection can change in another tab. Never apply a
  // return point belonging to a different goal or a different review.
  function restoreDetour(){
    try{
      const step=JSON.parse(sessionStorage.getItem(detourKey));
      if(step?.goal===choice.goal&&step.node===choice.node&&m.goal(choice.goal).path.includes(step.from)){
        return {goal:choice.goal,node:step.from};
      }
    }catch(_){/* Invalid or unavailable session storage. */}
    return null;
  }
  let lastStep=restoreDetour();
  function showPlanPosition(g,n){
    const header=by('sj-target'),position=g.path.indexOf(n.id);
    const line=element('span');
    line.className='sj-position';
    header.replaceChildren(line);
    if(position>=0){
      lastStep={goal:g.id,node:n.id};
      line.textContent='Тема '+(position+1)+' из '+g.path.length+' · '+n.title;
    }else{
      line.textContent='Сейчас ты повторяешь тему вне плана.';
      const previous=lastStep?.goal===g.id?lastStep.node:null;
      const target=m.find(previous||g.start);
      header.append(button((previous?'Вернуться к теме «':'К началу плана · «')+target.title+'»',()=>setNode(target.id)));
    }
    header.append(link('Курс по выбранной цели →',g.href));
  }
  function showResources(g,n){
    const list=by('sj-resources'),seen=new Set();
    const basic=m.resource(n.id,registry);
    const primary=m.lessonRoute?.(g.id,n.id,registry);
    list.replaceChildren();
    const more=element('details'),other=element('ul');
    function add(href,text){
      if(!m.publicHref(href)||seen.has(href))return;
      const li=element('li');
      li.append(link(text,href));
      (seen.size?other:list).append(li);
      seen.add(href);
    }
    if(primary)add(primary.href,primary.action);
    // A short check stays next to the lesson; it is a different action.
    if(n.id==='fractions'){
      const li=element('li');
      li.append(link('Проверить сложение дробей','/route/fractions/'));
      list.append(li);
    }
    if(standard&&n.id==='geometry'){
      const li=element('li'),practice=link('Найти площадь по плану участка','/school-discovery/grid-area.html');
      practice.style.minHeight='44px';
      li.append(practice);
      other.append(li);
    }
    add(basic,registry.get?.(n.source)?.title||n.title);
    const alternatives={
      '/topics/obyknovennye-drobi/':'Разбор примера с дробями',
      '/topics/procenty/':'Примеры с процентами',
      '/school/makarychev7/':'Алгебра, 7 класс · Макарычев',
      '/school/makarychev8/':'Алгебра, 8 класс · Макарычев',
      '/trainers/like-terms-factory.html':'Привести подобные слагаемые',
      '/trainers/negative-numbers-line.html':'Отметить числа на прямой',
      '/trainers/oge-basics/arithmetic-route.html':'Повторить арифметику',
      '/trainers/oge-task21-word-problems.html':'Текстовые задачи ОГЭ №21',
      '/trainers/motion-grade6/':'Задачи на движение',
      '/trainers/oge-task22-functions-graphs.html':'Графики ОГЭ №22',
      '/trainers/college-functions/':'Практикум по функциям',
      '/trainers/oge-written-practice.html':'Оформить решение второй части',
      '/trainers/tyurin-statistics/':'Статистика по Тюрину',
      '/ege-profil/trainers/probability-t45.html?topic=basic':'Вероятность · ЕГЭ №4 и №5',
      '/ege-profil/trainers/derivative-t8.html':'Производная · ЕГЭ №8',
      '/ege-profil/trigonometry/':'Курс тригонометрии',
      '/ege-profil/':'Профильный ЕГЭ',
      '/geometry-course/textbook/':'Задачи из учебника Атанасяна',
      '/geometry-course/':'Курс геометрии',
      '/stereo-course/textbook/':'Учебник стереометрии',
      '/equations/linear-pilot/':'Линейные уравнения по шагам',
      '/equations/':'Все типы уравнений',
      '/foundations/':'Восстановить основы'
    };
    for(const href of n.extra){
      const title=href.includes('arzhenikov-map')?'Задачи по схемам Арженикова':alternatives[href];
      add(href,title||n.title);
    }
    if(['fraction-meaning','fractions','linear'].includes(n.id))add(fractionsPath,routeLabel);
    if(!seen.size)list.append(element('li','Вход пока недоступен. Выбери соседнюю тему.'));
    if(other.childElementCount){
      more.append(element('summary','Другие материалы по теме'),other);
      const li=element('li');li.className='sj-more';li.append(more);list.append(li);
    }
  }
  function render(expand=true){
    const g=m.goal(choice.goal),n=m.find(choice.node);
    map.replaceChildren();
    for(const id of g.path){const li=element('li'),b=button(m.find(id).title,()=>setNode(id));if(id===n.id)b.setAttribute('aria-current','step');li.append(b);map.append(li);}
    showPlanPosition(g,n);
    by('sj-title').textContent=n.title;
    showResources(g,n);
    by('sj-before').replaceChildren();
    n.before.forEach(id=>{const li=element('li');li.append(button(m.find(id).title,()=>setNode(id)));by('sj-before').append(li);});
    by('sj-before-wrap').hidden=!n.before.length;
    probeChecked=false;form.replaceChildren();result.replaceChildren();result.hidden=true;
    const repeated=exposed.has(n.id);
    if(check){
      toggle.hidden=!n.questions.length;
      check.hidden=!expand||!n.questions.length;
      toggle.setAttribute('aria-expanded',String(!check.hidden));
      toggle.textContent=check.hidden?'Проверить себя · 2 задачи':'Свернуть задачи';
    }
    by('sj-probe-note').textContent=n.questions.length?(repeated?'Вы уже видели разбор этих задач. Можно повторить решение.':'Реши два примера. По ответам подберём следующий шаг.'):'Начни с занятия по выбранной теме.';
    form.hidden=!n.questions.length;
    n.questions.forEach((q,i)=>{
      const field=element('fieldset'),legend=element('legend',(i+1)+'. '+q.prompt);
      field.append(legend);
      [...q.choices,'Пока не знаю'].forEach((s,j)=>{
        const label=element('label'),input=element('input');input.type='radio';input.name='sj-q'+i;input.value=j===q.choices.length?'?':String(j);
        label.append(input,element('span',s));field.append(label);
      });form.append(field);
    });
    if(n.questions.length){const submit=element('button',repeated?'Проверить повторение':'Проверить две задачи');submit.type='submit';form.append(submit);}
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(probeChecked)return;
    const n=m.find(choice.node),answers=n.questions.map((_,i)=>form.querySelector('input[name="sj-q'+i+'"]:checked')?.value);
    const r=m.result(n.id,answers);
    result.hidden=false;result.replaceChildren();
    if(r.kind==='incomplete'){result.append(element('p','Выберите ответ или «Пока не знаю» в каждой задаче.'));return;}
    if(r.kind==='not-tested')return;
    const repeated=exposed.has(n.id);
    exposed.add(n.id);
    probeChecked=true;
    for(const control of form.querySelectorAll('input,button[type="submit"]'))control.disabled=true;
    const unanswered=answers.filter(a=>a==='?').length;
    const title=unanswered===2?'Ответы пока не даны':unanswered===1?(r.correct===1?'Одна проба верна, другая без ответа':'Одна проба не совпала, другая без ответа'):r.kind==='two-correct'?'Обе пробы верны':r.kind==='check-again'?'Одна проба верна — нужна ещё проверка':'Стоит повторить эту тему';
    result.append(element('strong',repeated?'Повторение после разбора: '+title.toLowerCase():title));
    result.append(element('p',repeated?'Вы уже видели разбор этой пары в текущей вкладке. Это упражнение для повторения, а не новая самостоятельная проверка.':r.kind==='two-correct'?'Это ещё не подтверждение освоения. Решите новые задачи самостоятельно.':unanswered===2?'Без ответов нельзя определить, что именно вызывает затруднение. Можно начать с объяснения текущей темы.':unanswered===1?'Одна проба осталась без ответа. Этого недостаточно, чтобы определить уровень знаний или причину затруднения. Можно разобрать текущую тему.':'По двум задачам нельзя определить точную причину ошибки. Начните с разбора текущей темы; при необходимости проверьте её основы.'));
    const ul=element('ul');n.questions.forEach((q,i)=>ul.append(element('li',(answers[i]==='?'?'Ответ не дан. Разбор: ':answers[i]===q.answer?'Верно. ':'Ответ не совпал. Разбор: ')+q.explain)));result.append(ul);
    result.append(element('p','Разбор уже показан. Повтор этих же задач не является новой самостоятельной проверкой.'));
    // A submitted error offers a more precise starting point than a skipped task.
    const wrong=answers.findIndex((a,i)=>a!=='?'&&a!==n.questions[i].answer);
    const missed=wrong===-1?answers.indexOf('?'):wrong;
    if(missed>=0){
      const practice=m.practiceFor?.(n.id,missed,registry);
      if(practice){
        const lead=element('p','К задаче '+(missed+1)+' · ');
        lead.className='sj-practice';
        lead.append(link(practice.action,practice.href));
        result.append(lead);
      }
      for(const id of n.before)result.append(button('Проверить основу: '+m.find(id).title,()=>setNode(id)));
    }else{
      if(n.id==='fractions')result.append(link('Сложить новые дроби самостоятельно','/route/fractions/'));
      const next=m.next(choice.goal,n.id);
      if(next)result.append(button('Посмотреть следующий шаг: '+next.title,()=>setNode(next.id)));
    }
  });
  goal.addEventListener('change',()=>{const g=m.goal(goal.value);if(!g)return;choice={goal:g.id,node:g.start};topic.value=choice.node;persist();render();});
  topic.addEventListener('change',()=>{if(!m.find(topic.value))return;choice={goal:choice.goal,node:topic.value};persist();render();});
  // On a history traversal the browser can restore <select> values after the
  // page loads, even if storage is blocked. Keep the title and lesson in sync.
  // A cached live document still owns its unanswered questions.
  window.addEventListener('pageshow',event=>{
    if(event.persisted||performance.getEntriesByType?.('navigation')[0]?.type!=='back_forward')return;
    requestAnimationFrame(()=>{
      if(goal.value===choice.goal&&topic.value===choice.node)return;
      if(!m.goal(goal.value)||!m.find(topic.value))return;
      choice={goal:goal.value,node:topic.value};
      lastStep=restoreDetour();
      previous=true;
      showChoice();
      if(!details.hidden)render(false);
    });
  });
  // The same static shortcuts must stay visible with and without JavaScript.
  // They are real public entrances, not a hidden duplicate ahead of the old cards.
  function startPlanner(){
    render(false);
    showStorageNote();
    details.hidden=false;
  }
  if(standard&&entrance){
    // Show the planner on explicit request, including old deep links.
    // Hiding it keeps the form and any unsubmitted answers in the document.
    const title=by('sj-heading'),intro=root.querySelector('.journey-lead');
    const panel=element('div'),back=link('← К выбору темы','#vybor');
    panel.id='sj-planner';
    panel.setAttribute('role','region');
    panel.setAttribute('aria-labelledby',title.id);
    back.className='plan-back';
    title.tabIndex=-1;
    intro.textContent='Выбери цель и тему. Если есть две пробные задачи, можешь сначала проверить себя.';
    title.before(panel);
    panel.append(back,title,intro,details);
    root.classList.add('plan-on-request');
    entrance.setAttribute('aria-controls',panel.id);
    showChoice();
    function present(focus){
      const target=by(location.hash.slice(1));
      const active=target===root||!!(target&&panel.contains(target));
      if(active&&details.hidden)startPlanner();
      panel.hidden=!active;
      entrance.setAttribute('aria-expanded',String(active));
      if(active&&focus&&target===root){
        title.focus({preventScroll:true});
        root.scrollIntoView({block:'start'});
      }
    }
    window.addEventListener('hashchange',()=>present(true));
    present(false);
  }else startPlanner();
})();
