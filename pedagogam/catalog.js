(() => {
  'use strict';
  const catalog = window.MathExamCatalog;
  if (!catalog) return;
  const $ = selector => document.querySelector(selector);
  const routes = [...document.querySelectorAll('[data-route]')];
  const storageKey = 'mathexam.teachers.route';
  let preference;
  try { preference = localStorage.getItem(storageKey); } catch {}
  function navigate() {
    const id = location.hash.slice(1);
    const target = document.getElementById(id);
    const named = id === 'school' || id === 'tutor';
    const route = named ? id : target?.closest('#tutor') ? 'tutor' : id ? 'school' : preference;
    const selected = route === 'tutor' ? 'tutor' : 'school';
    if (named) {
      preference = selected;
      try { localStorage.setItem(storageKey, selected); } catch {}
    }
    document.body.dataset.persona = selected;
    for (const link of routes) {
      const active = link.dataset.route === selected;
      document.getElementById(link.dataset.route).hidden = !active;
      if (active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    // Old classroom links may point to content mounted later by lesson-desk.js.
    if (/^(materialy|teacher-sets|razbor|lesson-board)/.test(id)) $('#library-tools').open = true;
    if (named) {
      window.scrollTo({top:0,behavior:'instant'});
    } else if (target) {
      for (let node = target; node; node = node.parentElement) {
        if (node.tagName === 'DETAILS') node.open = true;
      }
      if (id !== 'lesson-board' && id !== 'materialy') target.scrollIntoView({behavior:'instant'});
    }
  }
  navigate();
  window.addEventListener('hashchange', navigate);
  for (const link of routes) link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    navigate();
  });

  const button = (title, action) => {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = title;
    control.addEventListener('click', action);
    return control;
  };
  function link(title, href) {
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.textContent = title;
    return anchor;
  }
  const taskUrl = (item, mode) => '/pedagogam/task.html?mode=' + mode + '&id=' + encodeURIComponent(item.id);
  const dialog = $('#catalog-dialog');
  const body = $('#dialog-body');
  function show(title) {
    $('#dialog-title').textContent = title;
    body.replaceChildren();
    dialog.showModal();
  }
  let toastTimer;
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      if (dialog.open) {
        body.querySelector('button').textContent = 'Ссылка скопирована';
        return;
      }
      $('#copied').textContent = 'Текст и ссылка скопированы';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { $('#copied').textContent = ''; }, 2800);
    } catch {
      show('Скопируйте выделенный текст');
      const area = document.createElement('textarea');
      area.readOnly = true;
      area.setAttribute('aria-label','Текст для дневника');
      area.value = text;
      body.append(area);
      area.focus();
      area.select();
    }
  }

  function printChoices(item) {
    show(item.title);
    function group(title, compact, work, keys) {
      const heading = document.createElement('h3');
      heading.textContent = title + ' · 4 варианта';
      body.append(heading, link('Компактно', compact), link('С местом для решения', work),
        link('Ответы и критерии', keys));
    }
    if (item.kit) {
      const path = '/pedagogam/materialy/' + item.kit + '/4-varianta/';
      group('Работа', path+'compact.pdf', path+'zadaniya.pdf', path+'otvety.pdf');
      body.append(link('Версия для браузера', path+'list.html'));
    } else {
      for (const [key, label] of [['samostoyatelnaya','Самостоятельная'],['kontrolnaya','Контрольная']]) {
        const slug = item.bank + '/' + key;
        const path = '/pedagogam/raboty/' + slug;
        group(label, '/pedagogam/compact/'+slug+'.pdf', path+'.pdf', path+'-otvety.pdf');
      }
    }
    body.append(button('Закрыть', () => dialog.close()));
  }

  function shareTask(item) {
    const url = new URL(taskUrl(item,'class'), location.origin).href;
    show('Задание ученику');
    const code = window.QR?.encode(url);
    if (code) {
      const box = document.createElement('div');
      box.className = 'lesson-qr';
      box.innerHTML = QR.svg(code,{border:4,label:'QR-код задания без разбора'});
      body.append(box);
    }
    body.append(link(item.title,url),button('Скопировать ссылку',()=>copy(url)));
  }

  // The preview reuses the catalogue prompt, student URL and share dialog.
  // Without JavaScript both the task and the printable sheet stay accessible.
  const sample = catalog.find(item => item.id === 'percent');
  const kit = $('#primer-komplekta');
  if (kit && sample?.prompt) {
    kit.querySelector('[data-kit-prompt]').textContent = sample.prompt;
    kit.querySelector('[data-kit-project]').href = taskUrl(sample,'projector');
    const share = button('Ссылка и QR', () => shareTask(sample));
    share.setAttribute('aria-haspopup','dialog');
    kit.querySelector('[data-kit-share]').replaceWith(share);
    const diary = kit.querySelector('[data-kit-diary]');
    diary.onclick = () => copy(sample.diary + '\n' + new URL(taskUrl(sample,'class'),location.href));
    diary.hidden = false;
  }

  const icons = {
    share:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 4h3m4-1v1"/>',
    projector:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v5m-5 0 5-4 5 4"/>',
    print:'<path d="M6 8V3h12v5m-12 9H3V8h18v9h-3M6 14h12v7H6zm11-3h1"/>',
    diary:'<rect x="8" y="7" width="12" height="14" rx="2"/><path d="M5 17H3V3h12v1"/>'
  };
  const triangle = '<path d="M16 69 77 9l31 60zM46 69 107 9l31 60z" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m42 33 9 10m21-10 9 10M58 62v14m5-14v14m25-14v14m5-14v14" stroke="currentColor" stroke-width="2.1"/>';
  const grid = '<path d="M14 10h120v60H14z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M34 10v60m20-60v60m20-60v60m20-60v60m20-60v60M14 30h120M14 50h120" stroke="currentColor" fill="none"/><path d="M14 10h120v20H14Z" fill="currentColor" opacity=".24"/>';
  function renderCard(item) {
    const card = document.createElement('article');
    card.className = 'lesson-item ' + (item.color || 'paper');
    const header = document.createElement('header');
    const grade = document.createElement('span');
    const grades = item.grades;
    const range = grades.length === 1 ? grades[0] : grades.every((g,i) => g === grades[0]+i)
      ? grades[0] + '–' + grades.at(-1) : grades.join(', ');
    grade.textContent = range + (grades.length === 1 ? ' класс' : ' классы');
    header.append(grade);
    const art = document.createElement('div');
    art.setAttribute('aria-hidden','true');
    if (item.art === 'grid' || item.art === 'triangle') {
      art.innerHTML = '<svg viewBox="0 0 150 82">' + (item.art === 'grid' ? grid : triangle) + '</svg>';
    } else {
      art.textContent = item.art || 'A4';
    }
    header.append(art);
    const title = document.createElement('h3');
    title.textContent = item.title;
    const info = document.createElement('p');
    info.textContent = item.info || item.subject + ' · Самостоятельная и контрольная, по четыре варианта.';
    const time = document.createElement('small');
    time.textContent = item.minutes ? item.minutes + ' мин' : 'Печать';
    grade.append(time);
    const controls = document.createElement('div');
    function add(control, type) {
      control.className = type;
      control.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[type]+'</svg>');
      controls.append(control);
    }
    if (item.prompt) {
      add(link('На проектор',taskUrl(item,'projector')), 'projector');
      add(button('Ссылка и QR',()=>shareTask(item)), 'share');
      add(button('Для ЭЖД', () => copy(item.diary + '\n' + new URL(taskUrl(item,'class'), location.href))), 'diary');
    }
    if (item.bank || item.kit) {
      const print = button('Печать А4 · 4 варианта', () => printChoices(item));
      print.setAttribute('aria-haspopup','dialog');
      add(print, 'print');
    } else if (item.sheet) {
      add(link('Лист без ответов · PDF',item.sheet),'print');
    }
    if(item.bank==='alg-identities'){
      const fresh=link('Новые числа · 4 варианта','/pedagogam/web-coding/cards.html');
      fresh.className='template-link';
      controls.append(fresh);
    }
    card.append(header, title, info, controls);
    return card;
  }

  const lessons = catalog.filter(item => item.grades);
  const gradeButtons = [...document.querySelectorAll('#grade-buttons button')];
  const book = $('#lesson-book'), format = $('#lesson-format'), search = $('#lesson-search');
  const output = $('#lesson-catalog'), more = $('#more-lessons'), clear = $('#clear-lessons');
  const normalize = value => value.toLowerCase().replaceAll('ё','е')
    .replace(/фсу/g,'формулы сокращенного умножения')
    .replace(/дроб[ияьею]*/g,'дроб').replace(/уравнен[а-я]*/g,'уравнен');
  let selectedGrade = 0, limit = 6, bank = [];
  function matchesGrade(grades) {
    return !selectedGrade || grades.includes(selectedGrade) || (selectedGrade === 10 && grades.includes(11));
  }
  function render() {
    for (const chip of document.querySelectorAll('[data-preset]')) {
      if (format.value === chip.dataset.preset) chip.setAttribute('aria-current','true');
      else chip.removeAttribute('aria-current');
    }
    const tokens = normalize(search.value.trim()).split(/\s+/);
    function matches(item) {
      if (format.value === 'print' && !item.kit && !item.bank) return false;
      if (['projector','diary'].includes(format.value) && !item.prompt) return false;
      if (!matchesGrade(item.grades)) return false;
      if (book.value && !(item.books?.includes(book.value) || (item.byAuthor?.[book.value] && matchesGrade(item.byAuthor[book.value])))) return false;
      const text = normalize([item.title,item.subject,item.info].filter(Boolean).join(' '));
      return tokens.every(token => text.includes(token));
    }
    // Use the same textbook assignments as the numbered collection for shared topics.
    const chosen = lessons.map(item => {
      const work = item.bank && bank.find(t => t.bank === item.bank);
      return work ? {...item, books:undefined, byAuthor:work.byAuthor, subject:work.subject} : item;
    }).filter(matches);
    const listed = new Set(chosen.map(c => c.bank));
    const items = chosen.concat(bank.filter(item => !listed.has(item.bank) && matches(item)));
    $('#result-count').textContent = String(items.length);
    output.replaceChildren(...items.slice(0,limit).map(renderCard));
    if (!items.length) {
      const empty = document.createElement('p');
      empty.textContent = 'Такого сочетания пока нет. Измените класс, формат, учебник или тему.';
      output.append(empty);
    }
    more.hidden = items.length <= limit;
    clear.hidden = !(book.value || selectedGrade || format.value || search.value);
  }
  function refresh() { limit = 6; render(); }
  function changeGrade(button) {
    for (const choice of gradeButtons) choice.setAttribute('aria-pressed',String(choice === button));
    selectedGrade = Number(button.dataset.grade);
    if (selectedGrade) {
      $('#check-grade').value = String(selectedGrade);
      updateCheck();
    }
    refresh();
  }
  for (const choice of gradeButtons) choice.onclick = () => changeGrade(choice);
  for (const select of [book,format]) select.onchange = refresh;
  search.oninput = refresh;
  for (const chip of document.querySelectorAll('[data-preset]')) {
    chip.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      format.value = format.value === chip.dataset.preset ? '' : chip.dataset.preset;
      refresh();
      if (innerWidth < 700) format.focus();
    });
  }
  clear.onclick = () => {
    book.value = format.value = search.value = '';
    changeGrade(gradeButtons[0]);
    gradeButtons[0].focus();
  };
  more.onclick = () => {
    const first = limit;
    limit += 12;
    render();
    output.children[first]?.querySelector('button,a')?.focus({preventScroll:true});
  };
  function updateCheck() {
    const path = '/pedagogam/ponimanie/' + $('#check-grade').value;
    $('#pupil-sheet').href = path + '-student.pdf';
    $('#teacher-sheet').href = path + '-teacher.pdf';
  }
  $('#check-grade').parentElement.hidden = false;
  $('#check-grade').onchange = updateCheck;
  updateCheck();
  $('.catalog-filters').hidden = $('.catalog-search').hidden = false;
  render();
  fetch('/pedagogam/catalog-print.json').then(r => {
    if (!r.ok) throw new Error('catalog');
    return r.json();
  }).then(data => { bank = data; render(); }).catch(() => { $('#catalog-warning').hidden = false; });

  const practice = $('#class-practice');
  let loaded=false;
  practice.addEventListener('toggle', async () => {
    if (!practice.open || loaded) return;
    loaded=true;
    const list=$('#series-choices');
    list.textContent='Загрузка…';
    const base='/pedagogam/praktikum/';
    try {
      const response=await fetch(base+'catalog.json');
      if (!response.ok) throw new Error('catalog');
      const works=await response.json();
      list.replaceChildren();
      for (const work of works) {
        const row=document.createElement('div');
        row.className='series-row';
        const title=document.createElement('strong');
        title.textContent=work.title+' · '+work.grade+' · '+work.minutes;
        const task=base+'?work='+encodeURIComponent(work.id);
        const pupil=task+'&mode=class';
        const files=base+work.id+'/';
        const print=button('Печать А4',()=>{
          show(work.title);
          body.append(link('Компактно',files+'compact.pdf'), link('С местом для решения',files+'work.pdf'),
            link('Ответы и критерии',files+'keys.pdf'), button('Закрыть',()=>dialog.close()));
        });
        print.setAttribute('aria-haspopup','dialog');
        row.append(title,link('На проектор',task+'&mode=projector'),print,
          button('Для ЭЖД',()=>copy(work.diaryPrompt+'\n'+new URL(pupil,location.href))));
        list.append(row);
      }
    } catch {
      list.textContent='Не удалось загрузить список. Откройте архив или попробуйте ещё раз.';
      loaded=false;
    }
  });

  const picker = $('#exam-picker');
  const pair = $('#exam-pair');
  function selectExam(item, control) {
    for (const b of picker.children) b.setAttribute('aria-pressed',String(b === control));
    const title = document.createElement('h3');
    title.textContent = item.exam + ' · ' + item.title;
    const student = link('Условие ученику',taskUrl(item,'class'));
    student.className = 'primary';
    const teacher = link('Карточка преподавателя',taskUrl(item,'teacher'));
    for (const a of [student, teacher]) { a.target = '_blank'; a.rel = 'noopener'; }
    pair.replaceChildren(title, student, teacher,button('Ссылка и QR',()=>shareTask(item)));
  }
  for (const item of catalog.filter(t => t.exam)) {
    const control = button(item.exam, () => selectExam(item,control));
    picker.append(control);
    if (picker.children.length === 1) selectExam(item,control);
    else control.setAttribute('aria-pressed','false');
  }
})();
