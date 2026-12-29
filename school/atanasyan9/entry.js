/* Each chapter is a separate native textbook catalogue. Reuse the course's
   storage model and validate all references before exposing the reader. */
(() => {
  'use strict';
  const chapters = [
    [10, 'Векторы', 926, 997, 84, 92],
    [11, 'Метод координат', 998, 1097, 93, 99],
    [12, 'Треугольники и скалярное произведение', 1098, 1166, 100, 112],
    [13, 'Длина окружности и площадь круга', 1167, 1239, 113, 121],
    [14, 'Преобразования плоскости', 1240, 1295, 122, 129],
    [15, 'Подобие фигур', 1296, 1367, 130, 137],
    [16, 'Задачи повышенной трудности', 1368, 1431]
  ].map(([chapter, title, first, last, start, end]) => ({chapter, title, first, last, start, end}));
  const chapterOf = (n, kind) => chapters.find(c => kind === 'theory'
    ? c.start <= n && n <= c.end : c.first <= n && n <= c.last);
  const target = (n, part=1, kind='main') => {
    const group = chapterOf(n,kind);
    return group && '?chapter='+group.chapter+'#atanasyan-7-9-'+kind+'-'+n+'-part-'+part;
  };
  const id = name => document.getElementById(name);
  const finder = id('grade9-finder');
  const field = id('grade9-number');
  const message = id('finder-note');
  const app = id('grade9-app');
  const status = id('grade9-state');
  const neighbors = id('neighbors');
  const key = 'mathexam.atanasyan9.last.v1';
  const mainPattern = /^atanasyan-7-9-(main|theory)-(\d+)-part-(\d+)$/;
  function showBookmark() {
    try {
      const match = mainPattern.exec(localStorage.getItem(key));
      const link = id('resume');
      if (!match) return;
      const path = target(+match[2], +match[3], match[1]);
      if (!path) return;
      link.href = path;
      link.textContent = 'Продолжить · '+(match[1]==='theory' ? 'п. ' : '№ ')+match[2]+(+match[3]>1 ? ', часть '+match[3] : '')+' →';
      link.hidden = false;
    } catch { /* The contents list works without local storage. */ }
  }
  showBookmark();
  window.addEventListener('pageshow', showBookmark);
  finder.hidden = false;
  const parse = text => {
    const match = text.trim().toLowerCase().match(/^(№|п\.?|пункт)?\s*(\d{2,4})\s*([а-яё])?\)?$/u);
    if (!match) return null;
    const [,prefix,digits,part] = match;
    const kind = prefix?.startsWith('п') ? 'theory' : 'main';
    const group = chapterOf(+digits,kind);
    if (!group || (kind==='theory' && part)) return null;
    return {group, digits, kind, part};
  };
  finder.addEventListener('submit', event => {
    event.preventDefault();
    const found = parse(field.value);
    if (!found) {
      message.textContent = 'Введи номер от 926 до 1431 или пункт теории, например п. 106.';
      field.setAttribute('aria-invalid','true');
      field.focus();
      return;
    }
    const {group,digits,part,kind} = found;
    if (part) location.href = '?chapter='+group.chapter+'&exercise='+digits+'&part='+encodeURIComponent(part);
    else location.href = target(+digits,1,kind);
  });
  field.addEventListener('input', () => { field.removeAttribute('aria-invalid'); message.textContent=''; });
  const url = new URL(location.href);
  const q = url.searchParams;
  const fragment = location.hash.slice(1);
  const found = mainPattern.exec(fragment);
  const group = (found && chapterOf(+found[2],found[1])) || chapters.find(c => String(c.chapter)===q.get('chapter'));
  if (!group) {
    if (q.has('chapter') || fragment.startsWith('atanasyan-7-9-'))
      message.textContent = 'Такого раздела нет. Выбери главу из списка или введи номер.';
    return;
  }
  q.set('chapter',String(group.chapter));
  history.replaceState(null,'',url);
  id('grade9-start').hidden = true;
  id('grade9-back').hidden = false;
  id('grade9-chapter').hidden = false;
  status.textContent = 'Загружаем главу «'+group.title+'»…';
  let previous;
  function addLink(text,url) {
    if (!url) return;
    const link = document.createElement('a');
    link.textContent = text;
    link.href = url;
    neighbors.append(link);
  }
  // The shared catalogue includes references for the theory dialog. Count
  // only this chapter's own lessons, with one number per multipart exercise.
  function chapterSummary(bank) {
    const byKind = kind => new Set(bank.lessons.filter(row=>row.source.collection===kind)
      .map(row=>row.source.point || row.source.exercise)).size;
    const counts = ['Задачи — '+byKind('main')];
    if (group.start) counts.push('пункты теории — '+byKind('theory'), 'вопросы — '+byKind('selfcheck'));
    const summary = app.querySelector('.course-coverage');
    summary.textContent = counts.join(' · ');
    const note = summary.nextElementSibling;
    note.textContent = 'Карточек с учётом подпунктов — '+bank.lessons.length+'.';
    // The full-book inventory shows empty grades and partial, unrelated chapters
    // in a single-chapter reader. Grade navigation is available above the list.
    app.querySelector('.book-inventory')?.remove();
    const chapter = id('catalog-chapter');
    if (!bank.supportingTheory.length) {
      chapter.closest('label').hidden = true;
      return;
    }
    note.textContent += ' Для повторения можно выбрать другую главу в фильтре и открыть нужный пункт теории.';
    chapter.options[0].textContent = 'Вместе с теорией для повторения';
    chapter.value = bank.lessons[0].source.chapter;
    chapter.dispatchEvent(new Event('change'));
  }
  // The reader uses history.replaceState for same-document lesson switches.
  // Observe only structural changes, never the text of a pupil's answer.
  function navigation(rows,notice,bank) {
    const title = group.title+' · № '+group.first+'–'+group.last;
    function update() {
      const active = location.hash.slice(1);
      if (previous === active) return;
      previous = active;
      neighbors.replaceChildren();
      const row = rows.get(active);
      const header = app.querySelector('.textbook-lesson-header');
      if (row && header) {
        header.querySelector('button').textContent='← К списку главы';
        status.textContent = title;
        const ref = mainPattern.exec(active);
        if (ref) {
          const [,kind,num,part] = ref;
          const n = Number(num);
          if (chapterOf(n,kind)) {
            try { localStorage.setItem(key,active); } catch { /* Reader warns about unavailable storage. */ }
            const prefix = kind==='theory' ? 'п. ' : '№ ';
            if (part > 1) addLink('← Часть '+(+part-1),target(n,+part-1,kind));
            else addLink('← '+prefix+(n-1),target(n-1,1,kind));
            const exists = rows.has('atanasyan-7-9-'+kind+'-'+num+'-part-'+(+part+1));
            if (exists) addLink('Часть '+(+part+1)+' →',target(n,+part+1,kind));
            else if (target(n+1,1,kind)) addLink(prefix+(n+1)+' →',target(n+1,1,kind));
            else addLink('К темам 9 класса →','./');
          }
        }
      } else {
        const heading = app.querySelector('main > h1');
        if (heading) {
          heading.textContent = group.title;
          chapterSummary(bank);
        }
        const search = id('catalog-search');
        if (search) search.placeholder = 'Номер или название в этой главе';
        status.textContent = '9 класс · № '+group.first+'–'+group.last;
      }
      if (notice) {
        status.textContent += ' · '+notice;
        notice='';
      }
      neighbors.hidden = !neighbors.childElementCount;
      document.title = (row ? GeometryTextbook.lessonTitle(row) : group.title)+' · Геометрия 9 класса | MathExam';
    }
    update();
    new MutationObserver(update).observe(app,{childList:true,subtree:true});
  }
  fetch('/learning/atanasyan-grade9/data/chapter-'+group.chapter+'.json')
    .then(response => {
      if (!response.ok) throw Error('Chapter unavailable');
      return response.json();
    })
    .then(bank => {
      const lessons = bank.lessons.concat(bank.supportingTheory);
      addGrade9RightAngles(lessons);
      const rows = new Map(lessons.map(row=>[row.id,row]));
      let notice='';
      if (q.has('exercise')) {
        const pieces=bank.lessons.filter(row=>row.source.collection==='main' && row.source.exercise===q.get('exercise'));
        const part = pieces.find(row=>row.source.subpart===q.get('part'));
        if (!part) notice=pieces.length?'У этого номера нет такого подпункта. Открыта первая часть.':'Проверь номер задания.';
        url.hash = (part || pieces[0])?.id || '';
        q.delete('exercise'); q.delete('part');
        history.replaceState(null,'',url);
      } else if (fragment && !rows.has(fragment)) notice='Такой карточки нет. Выбери материал в списке главы.';
      const entries = lessons.map(({id, revision, kind, title, status, source}) => ({id, revision, kind, title, status, source}));
      const bundle = GeometryStepViews.prepare({
        catalog:{schemaVersion:1, inventoryComplete:true, book:bank.book, entries},
        sourceInventory:bank.sourceInventory, lessons, sceneViewer:window.GradeNineViewer
      });
      const course = GeometryTextbook.createApp(app, bundle);
      if (course.issues.length || course.coverage.available !== lessons.length) {
        course.destroy();
        throw Error('Incomplete collection');
      }
      navigation(rows,notice,bank);
    }).catch(() => {
      app.replaceChildren();
      status.textContent='Главу не удалось загрузить. Проверь соединение и попробуй ещё раз.';
      const retry=id('grade9-retry');
      retry.hidden=false;
      retry.addEventListener('click',()=>location.reload(),{once:true});
    });
})();
