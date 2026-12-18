/* A public continuation of the existing lessons. No exam state or analytics. */
(() => {
  'use strict';
  const selectedGrade = /^\/geometry-merzlyak\/(?:index\.html)?$/.test(location.pathname) && /^\?grade=[789]$/.test(location.search);
  const readerEdition = /^(?:\/oge\/(?:index\.html)?|\/geometry-course\/atlas\/inscribed\.html)$/.test(location.pathname) && /^\?edition=(75|79)$/.test(location.search);
  if (top !== window || (location.search && !selectedGrade && !readerEdition) || !/^https?:$/.test(location.protocol) ||
      document.getElementById('planimetry') || window.MathExamBookEdition) return;
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const books = [
    ['/geometry-course/', 'Атанасян', [
      ['7 класс · Сопоставить вершины', 'triangle-signs'],
      ['8 класс · Доказать подобие', 'similarity-signs'],
      ['8 класс · От сторон к площадям', 'similarity'],
      ['9 класс · Выбрать метод', 'similarity-method']
    ], ['triangle-sas','triangle-signs','triangle-signs']],
    ['/geometry-merzlyak/', 'Мерзляк', [
      ['7 класс · Признаки равенства', 'merzlyak-base-7-8'],
      ['8 класс · Увидеть равные углы', 'merzlyak-base-8-9'],
      ['8 класс · Первый признак подобия', 'merzlyak-base-8-13'],
      ['9 класс · Теорема синусов', 'merzlyak-base-9-3']
    ], ['merzlyak-base-7-8','merzlyak-base-7-11','merzlyak-base-7-8']],
    ['/geometry-pogorelov/', 'Погорелов', [
      ['7 класс · Сравнить треугольники', 'pogorelov-base-7-20'],
      ['8 класс · Пропорциональные отрезки', 'pogorelov-base-8-60'],
      ['9 класс · Доказать подобие', 'pogorelov-base-9-103'],
      ['9 класс · Площади подобных фигур', 'pogorelov-base-9-130']
    ], ['pogorelov-base-7-20','pogorelov-base-7-27','pogorelov-base-7-20']]
  ];
  const book = books.find(row => path.startsWith(row[0]));
  const atlas = book && path.includes('/atlas/');
  const topic = path === '/topics/oge-geometriya/';
  const oge = path === '/oge/' || topic;
  const base = path === '/ege-baza/';
  const profile = path === '/ege-profil/';
  if (!book && !oge && !base && !profile) return;
  const at = selectors => document.querySelector(selectors);
  const anchor = atlas ? at('.container > .layout') : book ? at('.container > .hero,.container > .learning-path') :
    base ? at('.workspace > #content') : profile ? at('#course-catalog') :
    topic ? at('section[aria-labelledby="route"]') : at('#all-topics .section-intro');
  if (!anchor) return;
  const host = document.createElement('div');
  host.id = 'planimetry';
  host.style.cssText = 'display:block;min-width:0;max-width:100%;scroll-margin-top:96px';
  const root = host.attachShadow({mode:'open'});
  const link = (url, label) => '<a href="'+url+'">'+label+'</a>';
  const line = links => '<div class="row">'+links.map(pair=>link(...pair)).join('')+'</div>';
  const school = book ? book[0] : books[0][0];
  const routes = [['#podobie','Трапеция'],['#podobie-sam','Треугольник'],['#podobie-krug','Окружность']];
  const equalRoutes = ['#ravenstvo','#ravenstvo-sam','#ravenstvo-pary'];
  // Practice order is SAS, SSS, ASA. Textbooks group these criteria differently.
  const equalLessons = book?.[3];
  const equal = (i,label) => link(atlas ? school+equalRoutes[i] : equalRoutes[i],label);
  const proof = (i,label) => link(book && !atlas ? routes[i][0] : school+routes[i][0],label);
  const bookLinks = line(books.filter(row => row!==book || atlas).map(([url,name])=>[url+'#planimetry',name]));
  const profileLinks = [
    ['/ege-profil/start/index.html#fipi/2027/1','№1 · Длины, углы и площади'],
    ['/ege-profil/part-two/index.html#fipi/2027/17','№17 · Доказательство и расчёт']
  ];
  const baseLinks = [['grid','№9 · Клетки'],['practical','№10 · План и масштаб'],['triangle','№12 · Треугольник'],
    ['quadrilateral','№12 · Четырёхугольник'],['practice-right-ratio','№12 · Синус и косинус']].map(([key,name])=>['/ege-baza/path/index.html#lesson='+key,name]);
  const written = line([['/trainers/oge-written-practice.html#area-workshop','Провести нужный отрезок'],
    ['/trainers/oge-written-practice.html#area-transfer','Решить обратную задачу']]);
  function examContent() {
    if (base) return '<p>Начни с того, что не получается прочитать на чертеже.</p>'+line(baseLinks)+
      '<p>Забыл формулу? '+link('/geometry-course/atlas/area-triangle.html','Площадь треугольника')+
      ' · '+link('/geometry-course/atlas/area-trapezoid.html','Площадь трапеции')+'</p>';
    if (profile) return '<p>Выбери формат задачи в курсе 2027 года.</p>'+line(profileLinks)+
      '<p>Не получается начать доказательство? '+proof(0,'Разобрать подобие в трапеции')+
      ' или '+proof(2,'найти равные углы в окружности')+'.</p>';
    const numbers = [[15,'Треугольники'],[16,'Окружность'],[17,'Четырёхугольники'],[18,'Клетки'],[19,'Утверждения'],
      [23,'Вычисление'],[24,'Доказательство'],[25,'Сложная задача']];
    const targets = numbers.map(([n,title])=>[window.MathExamPublicAssistantData?.catalogue.find(item=>item.id==='oge-'+n)?.url ||
      '/oge/skills/?topic=n'+n,'№'+n+' · '+title]);
    return '<h3>Короткий ответ</h3>'+line(targets.slice(0,5))+'<h3>Развёрнутое решение</h3>'+line(targets.slice(5))+
      '<p>Трудно перейти от рисунка к доказательству? '+proof(0,'Попробовать задачу о трапеции')+'.</p>'+
      '<h3>Площади · письменная практика</h3>'+written+
      '<p>Короткими шагами по одному навыку&nbsp;· '+[23,24,25].map(n=>link('/oge/skills/?topic=n'+n,'№'+n)).join(' · ')+'</p>';
  }
  function content() {
    if (atlas) {
      const labels=['Пересечение отрезков →','Диагональ и два угла →','Два треугольника →'];
      const practice=equalLessons.map((slug,i)=>path===school+'atlas/'+slug+'.html' ? equal(i,labels[i]) : '').join('');
      if (practice) return '<aside class="mini"><strong>Равенство треугольников · 7 класс</strong>'+practice+'</aside>';
      const circle = /inscribed|base-8-9\.|base-9-107\./.test(path);
      return '<aside class="mini"><strong>После тем «Подобие» и «Площади»</strong> '+
        (circle ? proof(2,'Хорды и площади →') : proof(0,'Трапеция и подобие →'))+'</aside>';
    }
    if (!book) {
      const title = base ? 'Планиметрия · №9, 10 и 12' : profile ? 'Планиметрия · №1 и 17' : 'Планиметрия · №15–19 и 23–25';
      return '<details class="exam"'+(topic?' open':'')+'><summary>'+title+'</summary><div class="inside">'+
        examContent()+'<h3>Вернуться к теме по учебнику</h3>'+bookLinks+'</div></details>';
    }
    return '<section class="map" aria-labelledby="mp-title"><div class="top"><div><p class="tag">Планиметрия · '+book[1]+
      ' · 7–9 классы</p><h2 id="mp-title">Как перейти от чертежа к доказательству?</h2>'+
      '<section class="series"><h3>7 класс · Равенство треугольников</h3>'+
      '<p>Сопоставь вершины и найди недостающую сторону по периметру.</p>'+
      '<div class="start">'+equal(0,'Найти сторону →')+equal(1,'Самостоятельно')+'</div></section>'+
      '<section class="series"><h3>'+(book===books[2]?'9 класс':'8–9 классы')+' · Подобие и площади</h3>'+
      '<p>Найди основание трапеции по площадям двух треугольников.</p>'+
      '<div class="begin">'+proof(0,'Решить задачу →')+proof(1,'На другом рисунке')+'</div></section></div>'+
      '<div class="steps"><h3>Повторить по учебнику</h3>'+book[2].map(([name,slug])=>link(school+'atlas/'+slug+'.html',name)).join('')+'</div></div>'+
      '<div class="dock"><details><summary>Сменить учебник</summary>'+bookLinks+'</details>'+
      '<details><summary>ОГЭ и ЕГЭ</summary>'+line([['/topics/oge-geometriya/#planimetry','ОГЭ · обе части'],...baseLinks,...profileLinks])+'</details>'+
      '<details class="for-teacher"><summary>Учителю</summary>'+
      '<h3>Равенство треугольников</h3><p>Вместе разберите '+equal(0,'задачу о пересечении отрезков')+
      '. Предложите ученику самостоятельно '+equal(1,'найти угол')+'. Через неделю дайте '+equal(2,'задачу с двумя треугольниками')+
      '. Попросите объяснить выбор признака и записать вершины в соответствующем порядке.</p>'+
      '<p class="paper-equal" role="status">Готовим чистый лист для печати…</p>'+
      '<h3>Подобие и площади</h3><p>Для совместного разбора дайте '+proof(0,'задачу в трапеции')+'. Затем предложите '+
      proof(1,'задачу в треугольнике')+' без подсказок. Через неделю дайте '+proof(2,'задачу с хордами')+
      '.</p><p class="paper" role="status">Готовим чистый лист для печати…</p>'+
      '<p class="muted">Каждый лист рассчитан на одну страницу А4. Только условия, рисунки и место для записи. Откройте сохранённый файл в браузере и выберите «Печать».</p></details></div></section>'+
      '<div id="proof"'+equalLessons.map((slug,i)=>' data-'+['sas','sss','asa'][i]+'="'+school+'atlas/'+slug+'.html"').join('')+'></div>';
  }
  // The host can keep its own app router and its own typography.
  root.innerHTML = '<link rel="stylesheet" href="/assets/assistant/planimetry.css?v=20261215r">'+content();
  const edition = path === '/oge/' && at('.oge-reader select[name="edition"]');
  if (edition) {
    const lessons = [...root.querySelectorAll('a[href^="/trainers/"]')].filter(a => !a.hash);
    const sync = () => {
      for (const link of lessons) link.setAttribute('href', link.pathname + (edition.value === '79' ? '?edition=79' : ''));
    };
    edition.addEventListener('change', sync);
    addEventListener('pageshow', sync);
    sync();
  }
  if (base) host.style.removeProperty('display');
  if (base || topic) anchor.before(host);
  else anchor.after(host);
  if (atlas) return;
  try {
    const saved = window.navigation?.currentEntry?.getState()?.mathExamReturn || history.state?.mathExamReturn;
    const exam = root.querySelector('details.exam');
    if (exam && saved?.plane && !location.hash) exam.open=true;
  } catch (_) { /* Standard disclosure remains usable. */ }
  if (base) {
    const visibility = () => { host.hidden = !!location.hash && location.hash !== '#map'; };
    visibility();
    addEventListener('hashchange',visibility);
    return;
  }
  if (book) {
    function addPracticeLink() {
      const row = anchor.querySelector('.row');
      if (!row || row.querySelector('a[href="#planimetry"]')) return;
      const shortcut = document.createElement('a');
      shortcut.className='button';
      shortcut.href='#planimetry';
      shortcut.textContent='Практика доказательств';
      row.append(shortcut);
    }
    addPracticeLink();
    if (anchor.classList.contains('learning-path')) {
      new MutationObserver(addPracticeLink).observe(anchor,{childList:true});
    }
  }
  const proofRoot = root.getElementById('proof');
  let loader;
  function change() {
    const inPractice = equalRoutes.includes(location.hash) || routes.some(([hash])=>hash===location.hash);
    if (proofRoot) proofRoot.hidden = !inPractice;
    if (!inPractice || !book) {
      if (location.hash !== '#planimetry') return;
      const details = root.querySelector('details.exam');
      if (details) details.open = true;
      const target = details?.querySelector('summary') || root.querySelector('h2');
      if (target?.tagName === 'H2') target.tabIndex = -1;
      target?.focus({preventScroll:true});
      host.scrollIntoView({block:'start'});
      return;
    }
    if (loader) proofRoot.dispatchEvent(new Event('select-task'));
    else loadProblems();
  }
  const teacher = root.querySelector('.for-teacher');
  teacher?.addEventListener('toggle',()=>{
    if (teacher.open && !loader) loadProblems();
  });
  function loadProblems() {
    loader = document.createElement('script');
    loader.src='/assets/assistant/planimetry-proof.js?v=20261215r';
    loader.onerror=()=>{
      const slug=equalRoutes.includes(location.hash) ? equalLessons[equalRoutes.indexOf(location.hash)] : book[2][2][1];
      proofRoot.innerHTML='<p>Задача пока не загрузилась. '+link(school+'atlas/'+slug+'.html','Открыть тему по учебнику')+'</p>';
      root.querySelectorAll('.paper,.paper-equal').forEach(p=>{
        p.textContent='Лист не загрузился. Закройте и снова раскройте раздел для учителя.';
      });
      loader.remove();
      loader=null;
    };
    document.head.append(loader);
  }
  addEventListener('hashchange',change);
  root.addEventListener('click', e=>{
    const a=e.target.closest('a');
    if (a && a.href===location.href && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      change();
    }
  });
  const style = root.querySelector('link');
  if (style.sheet) change();
  else {
    style.onload = change;
    style.onerror = change;
  }
})();
