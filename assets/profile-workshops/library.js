import {catalog, getLesson, getProblem, practiceCards, readRoute, sheets} from './catalog.js';
import {createWorkshop} from './workshop.js';

const cardsLabel = 'Практика вперемешку';
function heading(n,url,title) {
  return `<header class="pw-head">
      <a data-practice href="${url(n)}">← К заданию № ${n}</a>
      <span><span class="pw-exam">Профильный ЕГЭ · </span>Авторские задачи</span>
    </header>
    <h2 tabindex="-1">${title}</h2>`;
}

function numbers(n,url) {
  return `<nav class="pw-numbers" aria-label="Выбери номер профильного ЕГЭ">
    ${Object.entries(catalog).map(([number,group]) =>
      `<a data-practice href="${url(number,'topics')}" aria-current="${Number(number) === n ? 'page' : 'false'}">
        <b>№ ${number}</b> ${group.name}
      </a>`).join('')}
    </nav>`;
}

function directory(n,url,course) {
  const root = document.createElement('div');
  root.className = 'pw-directory';
  const {topics} = catalog[n];
  root.innerHTML = `${heading(n,url,'Как решать задачи второй части')}
    ${numbers(n,url)}
    <div class="pw-directory-grid">
      <section>
        <h3>Пять тем задания № ${n}</h3>
        <p>Нажми на название темы, чтобы открыть опыт. Можно сразу выбрать любой этап.</p>
        <nav class="pw-mobile-links" aria-label="Другая практика">
          <a data-practice href="${url(n,'mix',{card:1})}">Вперемешку</a>
          <a data-practice href="${url(n,'mix',{card:11})}">Новые</a>
          <a data-practice href="${url(n,'sheet',{sheet:1})}">Для печати</a>
        </nav>
        <ol class="pw-topic-list">
          ${topics.map(([method,name,question],i) =>
            `<li>
              <span aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
              <div>
                <a data-practice class="pw-title" href="${url(n,'try',{method})}">${name}</a>
                <p>${question}</p>
                <div class="pw-shortcuts">
                  <a data-practice href="${url(n,'steps',{method})}" aria-label="${name}. Разобрать по шагам">По шагам</a>
                  <a data-practice href="${url(n,'solve',{method})}" aria-label="${name}. Решить самостоятельно">Самостоятельно</a>
                </div>
              </div>
            </li>`).join('')}
        </ol>
      </section>
      <div>
        <section class="at-pad pw-invitation">
          <p class="at-meta">${cardsLabel}</p>
          <h3>Узнаешь метод по условию?</h3>
          <p>Выбери задачу без названия темы. В первых десяти ты встретишь условия из занятий. В задачах 11–15 новые сюжеты.</p>
          <a data-practice class="pw-primary" href="${url(n,'mix',{card:1})}">Открыть задачу →</a>
          <a data-practice class="pw-fresh" href="${url(n,'mix',{card:11})}">Начать с новых →</a>
          <div class="pw-card-index"></div>
        </section>
        <section class="pw-resources">
          <h3>Для занятия в классе</h3>
          <p>В каждом листе пять задач. Условия и разборы можно печатать отдельно.</p>
          ${sheets.map(({sheet,title}) =>
            `<a data-practice href="${url(n,'sheet',{sheet})}">Лист ${sheet} · ${title}</a>`).join('')}
        </section>
        <a class="pw-course" href="${course}">Перейти в полный курс № ${n} →</a>
      </div>
    </div>`;
  return root;
}

function cardMenu(n,url,current,seen) {
  return `<nav class="pw-cards" aria-label="Пятнадцать задач без названия темы">
    ${practiceCards(n).map(({card}) =>
      `<a data-practice href="${url(n,'mix',{card})}" aria-current="${card === current ? 'page':'false'}"
        aria-label="Задача ${card}${seen.has(card) ? ', уже открыта' : ''}" class="${seen.has(card) ? 'pw-seen' : ''}">${card}</a>`).join('')}
    </nav>${seen.size ? '<p class="pw-seen-note">Точкой отмечены условия, которые ты уже открывал на этой странице.</p>' : ''}`;
}

function reading(n,url,method,data,course) {
  const topic = catalog[n].topics.find(([id]) => method === id);
  const view = createWorkshop(data,n,stage => url(n,stage,stage ? {method} : {}),course,topic[3],method);
  const root = view.root;
  const navigation = document.createElement('nav');
  navigation.className = 'pw-switch';
  navigation.setAttribute('aria-label','Выбор темы и практики');
  navigation.innerHTML = `<a data-practice href="${url(n,'topics')}">Все темы № ${n}</a>
    <a data-practice href="${url(n,'mix',{card:1})}">Вперемешку →</a>`;
  const practice = navigation.lastElementChild;
  const resume = document.createElement('a');
  resume.className = 'pw-resume';
  resume.dataset.practice = '';
  navigation.append(resume);
  const menu = document.createElement('div');
  menu.className = 'pw-mixed-top';
  const picker = document.createElement('button');
  picker.type = 'button';
  picker.className = 'pw-pick-card';
  picker.textContent = 'Список задач';
  picker.addEventListener('click', () => {
    const expanded = picker.getAttribute('aria-expanded') !== 'true';
    picker.setAttribute('aria-expanded',String(expanded));
    menu.classList.toggle('pw-show-list',expanded);
  });
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'pw-skip-cards';
  skip.textContent = 'К условию ↓';
  skip.addEventListener('click', () => {
    const heading = root.querySelector('.pw-source h3');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  });
  navigation.prepend(skip);
  navigation.append(picker);
  root.querySelector('.pw-body').before(menu);
  const next = document.createElement('nav');
  next.className = 'pw-mixed-bottom';
  next.setAttribute('aria-label','Следующее условие');
  root.append(next);
  return function show({stage,card},seen,problem,source) {
    const mixed = !!card;
    const short = stage === 'quick';
    const previous = view.has(stage);
    view.show(stage,problem);
    root.classList.toggle('pw-anonymous',mixed);
    // Navigation focuses h2. On a new card the first Tab must reach the
    // shortcut before the fifteen links, including after “Следующая задача”.
    const compact = !method && stage === 'try' && !source;
    root.querySelector(mixed ? 'h2' : compact ? '.pw-body' : '.pw-head').after(navigation);
    navigation.hidden = short;
    root.querySelectorAll('.pw-stages,.pw-links,.pw-bottom,.pq-link,.ab-entry')
      .forEach(el => { el.hidden = mixed; });
    root.querySelector('.pw-goal').hidden = short || mixed;
    if (!short) root.querySelector('h2').textContent = mixed ? `№ ${n} · Задача ${card} из 15` : data.lesson.title;
    resume.hidden = !source || source.method !== method || !['try','steps'].includes(stage);
    if (!resume.hidden) {
      resume.href = source.card ? url(n,'mix',{card:source.card}) : url(n,source.stage,{method});
      resume.textContent = source.card ? '← К задаче ' + source.card + ' из 15' :
        source.stage === 'again' ? '← К задаче для повторения' : '← К самостоятельной задаче';
    } else resume.removeAttribute('href');
    practice.hidden = mixed || !resume.hidden;
    picker.hidden = skip.hidden = menu.hidden = next.hidden = !mixed;
    if (stage === 'again') {
      const heading = root.querySelector('.pw-source h3');
      if (!heading.dataset.original) heading.dataset.original = heading.textContent;
      heading.textContent = mixed ? 'Условие' : heading.dataset.original;
    }
    if (mixed) {
      const another = card === 15 ? 1 : card+1;
      const id = 'pw-list-'+n+'-'+card;
      picker.setAttribute('aria-expanded','false');
      picker.setAttribute('aria-controls',id);
      menu.classList.remove('pw-show-list');
      menu.innerHTML = `<div id="${id}" class="pw-selector">${cardMenu(n,url,card,seen)}</div>
        <p>${previous ? 'Ты уже открывал это условие. Проверь своё решение ещё раз.' :
          'С чего начнёшь? Запиши идею до вычислений.'}</p>`;
      next.innerHTML = `<a data-practice class="pw-primary" href="${url(n,'mix',{card:another})}">
        ${card === 15 ? 'Вернуться к задаче 1' : 'Следующая задача'} →</a>
        <a data-practice href="${url(n,'topics')}">Выбрать тему</a>`;
    }
    return root;
  };
}

// The paired tasks also power other editions. Add links only to the online course.
const changeLabels = {
  open: ({number,variant}) => `Что изменится? Опыт № ${number}${variant} →`,
  tab: 'Откроется в новой вкладке',
  worksheet: ({number}) => `Что изменится? Два листа № ${number} без ответов · PDF`,
  offline: 'Что изменится? Восемь опытов без сети · HTML'
};

function addChangeExperiment(root, number, index) {
  const base = '/downloads/profile-change/';
  const kit = root.querySelector('.ab-kit');
  const entry = document.createElement('a');
  entry.dataset.changeExperiment = '';
  entry.href = base + 'MathExam.html#' + number + ['a','b'][index];
  entry.target = '_blank';
  entry.rel = 'noopener noreferrer';
  entry.textContent = changeLabels.open({number,variant:['А','Б'][index]});
  entry.title = changeLabels.tab;
  entry.setAttribute('aria-description', changeLabels.tab);
  kit.parentElement.prepend(entry);
  const teacher = kit.querySelector('details');
  for (const [file, label] of [
    [`worksheets-${number}.pdf`, changeLabels.worksheet({number})],
    ['MathExam.html', changeLabels.offline]
  ]) {
    const link = document.createElement('a');
    link.href = base + file;
    link.download = 'MathExam-change-' + file;
    link.textContent = label;
    teacher.before(link);
  }
}

// The directory, the practice deck and direct links share a single copy of each exercise.
// Loading can be asynchronous. Only the latest navigation is allowed to update a mounted screen.
export function createLibrary(url, exam) {
  const views = new Map(), booklets = new Map(), opened = new Map();
  const pairs = new Map(), lastStep = new Map();
  async function prepare(n,params,returnQuery) {
    const route = readRoute(n, params);
    if (!route) return null;
    const {kind,method,stage,sheet} = route;
    if (!opened.has(n)) opened.set(n,new Set());
    const seen = opened.get(n);
    const course = exam.href(n);
    if (kind === 'pair') {
      const key = n + ':' + stage;
      if (!pairs.has(key)) {
        const practice = await import('./pair/view.js');
        await practice.stylesReady();
        if (!pairs.has(key)) {
          const index = stage === 'pair-a' ? 0 : 1;
          const pair = practice.createPair(n,index,s => url(n,s));
          addChangeExperiment(pair.root,n,index);
          pairs.set(key,pair);
        }
      }
      return () => {
        const pair = pairs.get(key);
        pair.show(lastStep.get(n) || 'try');
        return pair.root;
      };
    }
    if (kind === 'topics') return () => {
      const root = directory(n,url,course);
      root.querySelector('.pw-card-index').innerHTML = cardMenu(n,url,0,seen);
      return root;
    };
    if (kind === 'sheet') {
      const key = n+'-'+sheet;
      if (!booklets.has(key)) {
        const [printer,...items] = await Promise.all([import('./print.js'),
          ...catalog[n].topics.map(([id]) => sheet === 3 ? getProblem(n,id) : getLesson(n,id))]);
        booklets.set(key,printer.makeSheet(n,sheet,items,url));
      }
      return booklets.get(key);
    }
    const key = n+'-'+method;
    if (!views.has(key)) {
      const data = await getLesson(n, method);
      if (!views.has(key)) views.set(key,reading(n,url,method,data,course));
    }
    const problem = stage === 'challenge' ? await getProblem(n,method) : undefined;
    const previous = new URLSearchParams(returnQuery);
    const source = previous.get('ege') === String(n) && readRoute(n,previous);
    const written = source && ['solve','again','challenge'].includes(source.stage);
    return () => {
      const root = views.get(key)(route,seen,problem,written ? source : null);
      // Only the original lesson has a paired practical. Never return to an anonymous card.
      if (kind === 'lesson' && !method) lastStep.set(n,stage);
      const entry = practiceCards(n).find(c => c.method === method && c.stage === stage);
      if (entry) seen.add(entry.card);
      return root;
    };
  }
  return {prepare};
}
