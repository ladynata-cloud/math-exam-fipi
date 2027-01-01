// Build one view only. The projector and student pages must never include the
// teacher's notes, even in hidden details, print markup or the page title.
(() => {
  'use strict';
  const main = document.querySelector('main');
  const home = main.querySelector('[data-mathexam-home-link]');
  home.remove();
  const query = new URLSearchParams(location.search);
  const tasks = window.MathExamCatalog;
  const item = tasks?.find(card => card.id === query.get('id'));
  const mode = query.get('mode');
  const teacher = mode === 'teacher' && !document.documentElement.dataset.viewMode;
  const projector = mode === 'projector';

  function element(parent, tag, text, name) {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  if (!location.search) {
    element(main,'h1','Задача для самостоятельного решения');
    element(main,'p','Откройте ссылку от преподавателя или отсканируйте QR-код задания.');
    home.hidden = false;
    element(main,'div',null,'task-actions').append(home);
    return;
  }
  if (!item?.prompt || query.getAll('id').length !== 1 || query.getAll('mode').length > 1) {
    element(main,'h1','Не удалось открыть задание');
    element(main,'p',tasks ? 'Проверьте, целиком ли скопирована ссылка.' : 'Проверьте подключение и обновите страницу.');
    return;
  }

  function cardUrl(card, view) {
    const url = new URL(location.pathname,location.href);
    url.searchParams.set('mode',view);
    url.searchParams.set('id',card.id);
    return url.href;
  }
  const top = element(main,'div',null,'task-bar');
  element(top,'span',teacher ? 'Преподавателю' : projector ? 'Задача на экране' : 'Самостоятельная работа');
  const page = element(main,'article');
  const title = [item.exam, item.title].filter(Boolean).join(' · ');
  element(page,'h1',teacher ? title : 'Запишите первый ход');
  const problem = element(page,'div',null,'task-problem');
  element(problem,'p',item.prompt);
  if (item.figure) {
    // Only the site's own static SVGs in catalog-data.js, never the URL.
    element(problem,'figure').innerHTML = item.figure;
  }

  if (teacher) {
    document.title = title + ' · Карточка преподавателя | MathExam';
    const print = element(top,'button','Распечатать');
    print.onclick = () => window.print();
    const notes = element(page,'div',null,'task-notes');
    function note(title, text) {
      const section = element(notes,'section');
      element(section,'h2',title);
      element(section,'p',text);
    }
    note('Вопрос ученику',item.teacherQuestion || item.question || item.trap);
    if (item.commonError) note('Типичная ошибка',item.commonError);
    note('Решение',item.solution);
    const followUp = tasks.find(card => card.id === item.followUp);
    if (followUp) {
      note('Через 3–5 дней',followUp.prompt);
      element(notes.lastElementChild,'p',followUp.solution,'task-check');
      const follow = element(notes.lastElementChild,'a','Открыть задачу для повторения →');
      follow.href = cardUrl(followUp,'class');
    }
    const actions = element(page,'div',null,'task-actions');
    element(actions,'a','Открыть задание ученика').href = cardUrl(item,'class');
    element(actions,'a','На проектор').href = cardUrl(item,'projector');
    home.hidden = false;
    actions.append(home);
  } else if (projector) {
    window.MathExamProjection = {host:main, trap:item.trap, solution:item.solution, diary:item.diary};
  } else {
    const label = element(page,'label','С чего вы начнёте и почему?');
    const draft = element(page,'textarea');
    label.htmlFor = draft.id = 'draft';
    draft.rows = 4;
    draft.maxLength = 3000;
    draft.autocomplete = 'off';
    element(page,'p','Запись видна только вам. Перенесите её в тетрадь или покажите учителю до обновления страницы.','task-notice');
    const fix = element(page,'button','Зафиксировать ход','task-fix');
    const status = element(page,'div');
    status.setAttribute('role','status');
    const next = element(top,'button','К записи','task-skip');
    next.onclick = () => draft.focus();
    fix.onclick = () => {
      if (!draft.value.trim()) {
        status.textContent = 'Сначала запишите свой ход.';
        draft.focus();
        return;
      }
      draft.readOnly = !draft.readOnly;
      fix.textContent = draft.readOnly ? 'Изменить запись' : 'Зафиксировать ход';
      status.textContent = draft.readOnly ? 'Первый ход записан. Продолжите решение в тетради.' : '';
      if (!draft.readOnly) draft.focus();
    };
  }
})();
