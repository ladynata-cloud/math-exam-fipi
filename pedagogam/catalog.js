(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const routes = all('.hub-roles a');
  function navigate() {
    const hash = location.hash.slice(1);
    let role = 'school';
    if (!hash) {
      try { if (localStorage.getItem('mx-teacher-route')==='tutor') role='tutor'; } catch {}
    } else if (['tutor','shared-board','slozhnye-zadachi','individual-sheet'].includes(hash)) {
      role = 'tutor';
    }
    for (const link of routes) {
      const active = link.hash === '#'+role;
      byId(link.hash.slice(1)).hidden = !active;
      if (active) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if (['school','tutor'].includes(hash)) {
      try { localStorage.setItem('mx-teacher-route',role); } catch {}
      window.scrollTo(0,0);
    }
    const deskLink = /^(?:lesson-board|teacher-sets|razbor|materialy(?:-|$))/.test(hash);
    const target = deskLink ? byId('lesson-board') : byId(hash);
    if (target) {
      for (let item=target; item; item=item.parentElement) {
        if (item.tagName==='DETAILS') item.open = true;
      }
      if (!deskLink && !['school','tutor'].includes(hash)) {
        requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
      }
    }
  }
  window.addEventListener('hashchange',navigate);
  navigate();
  for (const link of routes) link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.pushState(null,'',link.hash);
    navigate();
  });

  const check = byId('hub-check');
  function diagnostic() {
    const base = '/pedagogam/praktikum/ponimanie/'+check.value+'-';
    byId('hub-pupil').href = base+'pupils.pdf';
    byId('hub-teacher').href = base+'teacher.pdf';
  }
  check.onchange=diagnostic;
  diagnostic();

  const dialog = byId('hub-diary');
  const field = dialog.querySelector('textarea');
  const status = dialog.querySelector('[role=status]');
  const copy = dialog.querySelector('button[type=button]');
  let serial = 0;
  let sourceButton;
  async function copyMessage(text, source=sourceButton) {
    sourceButton=source;
    const request = ++serial;
    field.value=text;
    status.textContent='';
    try {
      await navigator.clipboard.writeText(text);
      if (serial!==request) return;
      status.textContent='Текст и ссылка скопированы.';
      if (dialog.open) dialog.close();
      if (source) {
        source.textContent='Скопировано в буфер';
        clearTimeout(source.restoreLabel);
        source.restoreLabel=setTimeout(()=>{ source.textContent='Текст для ЭЖД'; },3500);
      }
    } catch {
      if (serial!==request) return;
      if (!dialog.open) dialog.showModal();
      status.textContent='Скопируйте выделенный текст через меню устройства.';
      field.focus();
      field.select();
    }
  }
  copy.onclick=()=>copyMessage(field.value);
  function element(tag, text, className) {
    const node=document.createElement(tag);
    if (text) node.textContent=text;
    if (className) node.className=className;
    return node;
  }
  function link(text,href) {
    const a=element('a',text);
    a.href=href;
    return a;
  }
  function actions(card,href,title,question) {
    const url=new URL(href,location.origin);
    url.searchParams.set('mode','projector');
    const row=element('div','','hub-actions');
    row.append(link('На проектор',url.pathname+url.search));
    url.searchParams.set('mode','class');
    const diary=element('button','Текст для ЭЖД');
    diary.type='button';
    diary.setAttribute('aria-live','polite');
    diary.onclick=()=>copyMessage('«'+title+'». Решите задания.\n'+question+
      '\nhttps://mathexam.space'+url.pathname+url.search,diary);
    row.append(diary);
    card.append(row);
  }
  const prompts = {
    'lesson-rentgen':'Запишите в тетради один промежуточный шаг. Как проверить его обратным действием?',
    'lesson-negative':'Нарисуйте в тетради два перехода от −3. Почему прибавление и вычитание двойки ведут в разные стороны?',
    'lesson-oge':'Запишите в тетради, как перевести длину на плане в метры. Что меняется при вычислении площади?',
    'lesson-ege':'Запишите в тетради первый ход для двух задач. Какое условие подсказало этот ход?',
    'plan-title':'Запишите в тетради, чем различаются единицы длины и площади. В чём измерите бордюр?'
  };
  const lessons=all('#na-urok [data-lesson-grades]');
  for (const card of lessons) {
    const h=card.querySelector('h3');
    actions(card,h.querySelector('a').getAttribute('href'),h.textContent,prompts[h.id]);
  }
  const data=window.MathExamTeacherCatalog;
  if (!data) return;
  const format=byId('hub-format'), book=byId('hub-book'), search=byId('hub-search');
  const more=byId('hub-more'), results=byId('hub-results');
  const buttons=all('[data-lesson-grade]');
  const grades=value=>value==='10-11' ? [10,11] : value ? [Number(value)] : [];
  const norm=text=>text.toLowerCase().replaceAll('ё','е').trim().replace(/\s+/g,' ');
  let selected='',limit=3;

  function downloads(row,compact,work,keys) {
    const links=element('div','','hub-files');
    links.append(link('Компактно',compact),link('С местом для решения',work),link('Ответы и критерии',keys));
    row.append(links);
  }
  function showCard(item) {
    const card=element('div','','hub-lesson');
    const practice=Boolean(item.diaryPrompt);
    const base='/pedagogam/'+(practice?'praktikum/':'raboty/')+item.id+'/';
    const task='/pedagogam/praktikum/?work='+item.id;
    card.append(element('p',item.grade+' · '+(practice?item.minutes:'СР и КР')+' · 4 варианта','work-label'));
    const h=element('h3');
    h.append(link(item.title,practice?task+'&mode=class':'/pedagogam/raboty/#'+item.id));
    card.append(h);
    if (practice) {
      if (!format.value || format.value==='print') downloads(card,base+'compact.pdf',base+'work.pdf',base+'keys.pdf');
      if (format.value!=='print') actions(card,task,item.title,item.diaryPrompt);
    } else {
      for (const [key,name] of [['samostoyatelnaya','Самостоятельная'],['kontrolnaya','Контрольная']]) {
        const section=element('details');
        section.append(element('summary',name));
        downloads(section,'/pedagogam/compact/'+item.id+'/'+key+'.pdf',base+key+'.pdf',base+key+'-otvety.pdf');
        card.append(section);
      }
    }
    return card;
  }
  function filter(extend=false) {
    const grade=grades(selected);
    const hasGrade=values=>!grade.length || grade.some(g=>values.includes(g));
    const includes=text=>norm(text).includes(norm(search.value));
    let count=0;
    for (const card of lessons) {
      const visible=!book.value && format.value!=='print' &&
        hasGrade(card.dataset.lessonGrades.split(' ').flatMap(grades)) && includes(card.querySelector('h3').textContent);
      card.hidden=!visible;
      if (visible) count++;
    }
    document.querySelector('.ready-lessons').hidden=!count;
    const works=data.practice.filter(item=>{
      const [start,end=start]=item.grade.match(/\d+/g).map(Number);
      return (!grade.length || grade.some(g=>g>=start && g<=end)) &&
        (!book.value || item.umk.includes(book.value)) && includes(item.title);
    });
    if (!format.value || format.value==='print') {
      works.push(...data.topics.filter(item=>{
        const levels=book.value ? item.books[book.value] : item.grades;
        return levels && hasGrade(levels) && includes(item.title);
      }));
    }
    if (!extend) limit = selected || format.value || book.value || search.value ? 6 : 3;
    const n = works.length+count;
    byId('hub-count').textContent=n ? 'Найдено материалов — '+n : 'Нет совпадений. Измените класс, учебник или формат.';
    const previous=results.childElementCount;
    if (!extend) results.replaceChildren();
    results.append(...works.slice(extend?previous:0,limit).map(showCard));
    results.hidden=works.length===0;
    more.hidden=works.length<=limit;
    if (!more.hidden) more.textContent='Показать ещё '+Math.min(9,works.length-limit)+' из '+(works.length-limit);
    if (extend) results.children[previous]?.querySelector('a')?.focus({preventScroll:true});
  }
  function choose(value) {
    selected=value;
    for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.lessonGrade===value));
    if (value) check.value=value==='10-11'?'10':value;
    diagnostic();
    filter();
  }
  for (const button of buttons) button.onclick=()=>choose(button.dataset.lessonGrade);
  format.onchange=book.onchange=search.oninput=()=>filter();
  byId('hub-reset').onclick=()=>{ search.value=book.value=format.value=''; choose(''); };
  more.onclick=()=>{ limit+=9; filter(true); };
  document.querySelector('.lesson-grades').hidden=false;
  document.querySelector('.hub-filters').hidden=false;
  filter();
})();
