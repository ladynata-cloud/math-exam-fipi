(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const player = window.MathExamPlayer;
  const key = 'mathexam-author-v1';
  const fields = ['question', 'answer', 'hint', 'wrong', 'feedback', 'explanation'];
  const maxTasks = 30;
  const task = (question='', answer='', hint='', wrong='', feedback='', explanation='') =>
    ({question, answer, hint, wrong, feedback, explanation});
  const templates = {
    parts: {
      title:'Какую часть закрасили?',
      tasks:[
        task('В полоске 8 равных клеток. Закрасили 4. Какая часть полоски закрашена?', '1/2',
          'Запишите общее число клеток под чертой дроби. Сколько клеток окажется над чертой?',
          '2', 'Вы разделили 8 на 4. Закрашено меньше целой полоски. Какое число должно стоять в знаменателе?',
          'Закрасили 4 из 8 клеток. Это половина полоски. Сравните длины закрашенных частей на рисунке.'),
        task('Теперь в полоске 10 равных клеток. Закрасили те же 4. Какая часть полоски закрашена?', '2/5',
          'Сравните число всех клеток с первым заданием. Как изменится знаменатель?',
          '1/2', 'Половина новой полоски — 5 клеток. Сколько из 10 закрасили на самом деле?',
          'Четыре десятых равны двум пятым. При том же числе закрашенных клеток доля стала меньше.'),
        task('Из 12 равных долек шоколада съели 3. Какая часть плитки осталась?', '3/4',
          'Сначала посчитайте, сколько долек осталось из двенадцати.',
          '1/4', 'Это доля, которую съели. Какая доля дополняет её до целой плитки?',
          'Осталось 9 долек из 12. Разделим оба числа на 3 и получим 3/4.')
      ]
    },
    sale: {
      title:'Цена после скидки',
      tasks:[
        task('Книга стоила 400 ₽. Скидка 15 %. На сколько рублей подешевела книга?', '60',
          'Найдите 1 % цены. Сколько таких частей в скидке?', '340',
          'Столько заплатит покупатель. Вычтите эту сумму из старой цены.',
          'Один процент равен 4 ₽. Скидка составит 4 × 15 = 60 ₽.'),
        task('Книга стоила 400 ₽. Сколько рублей заплатят за неё со скидкой 15 %?', '340',
          'Примите прежнюю цену за 100 %. Сколько процентов цены останется заплатить после скидки?', '60',
          'Это размер скидки. Вычтите его из 400 ₽.', '400 − 60 = 340 ₽.'),
        task('За альбом со скидкой 10 % заплатили 270 ₽. Сколько рублей он стоил до скидки?', '300',
          'Сколько процентов прежней цены составляют 270 ₽?', '297',
          'Вы прибавили 10 % от новой цены. Скидку считали от прежней цены. Найдите её 1 % по известным 90 %.',
          '90 % составляют 270 ₽. Значит, 1 % равен 3 ₽, а 100 % равны 300 ₽.')
      ]
    },
    linear: {
      title:'Проверка подстановкой',
      tasks:[
        task('Найдите x, если 3x − 4 = 11.', '5', 'Прибавьте 4 к обеим частям уравнения.', '15',
          'Вы нашли значение 3x. Как получить один x?', '3x = 15, поэтому x = 5. Проверка даёт 3 × 5 − 4 = 11.'),
        task('Найдите x, если 3x + 4 = 1.', '−1', 'Вычтите 4 из обеих частей. Какой знак у результата?', '1',
          'При x = 1 получается 7. Чтобы получить 1, к четвёрке нужно прибавить положительное или отрицательное число?',
          '3x = −3, поэтому x = −1. Проверка даёт −3 + 4 = 1.'),
        task('Найдите x, если 2x + 3 = 4.', '0,5', 'Вычтите 3 с обеих сторон. Как теперь найти половину правой части?', '1',
          'При x = 1 левая часть равна 5. Если 2x = 1, как найти один x?',
          '2x = 1, поэтому x = 1/2. Подставим 0,5 и получим 1 + 3 = 4.')
      ]
    },
    blank: {title:'', tasks:[task()]}
  };

  // Read data only, including when opening an HTML export. Never mount an imported document.
  function readTasks(value) {
    if (!Array.isArray(value) || !value.length || value.length > maxTasks)
      throw Error('Нужен список от 1 до 30 заданий.');
    return value.map((item, index) => {
      const clean = task();
      if (!item || typeof item !== 'object' || Array.isArray(item))
        throw Error('Проверьте запись задания № ' + (index + 1) + '.');
      for (const id of fields) {
        let value = item[id] ?? '';
        if ((id === 'answer' || id === 'wrong') && Number.isSafeInteger(value)) value = String(value);
        if (typeof value !== 'string' || value.length > byId(id).maxLength)
          throw Error('В задании № ' + (index+1) + ' поле «' + byId(id).labels[0].textContent.trim() +
            '» должно быть текстом до ' + byId(id).maxLength + ' знаков.');
        clean[id] = value;
      }
      return clean;
    });
  }
  function readProject(value) {
    if (typeof value?.title !== 'string' || value.title.length > byId('title').maxLength)
      throw Error('Проверьте название тренажёра.');
    return {title:value.title, tasks:readTasks(value.tasks)};
  }
  function errorFor(t) {
    if (!t.question.trim()) return ['question', 'Напишите вопрос.'];
    if (!player.parseNumber(t.answer)) return ['answer', 'Укажите число или дробь с ненулевым знаменателем.'];
    if (!t.hint.trim()) return ['hint', 'Подскажите ученику одно действие, с которого можно начать.'];
    if (t.wrong.trim() || t.feedback.trim()) {
      if (!player.parseNumber(t.wrong)) return ['wrong', 'Введите типичную ошибку числом или уберите комментарий к ней.'];
      if (player.equal(t.wrong, t.answer)) return ['wrong', 'Этот ответ тоже верный. Выберите другую ошибку.'];
      if (!t.feedback.trim()) return ['feedback', 'Напишите, что проверить при этой ошибке.'];
    }
  }
  function validate(project) {
    if (!project.title.trim()) throw Error('Добавьте название.');
    project.tasks.forEach((t,i) => {
      const issue = errorFor(t);
      if (issue) throw Error('Задание ' + (i+1) + '. ' + issue[1]);
    });
    return project;
  }

  let project = readProject(templates.parts), current = 0, previous, whole = false, previewTimer;
  const revised = new WeakSet();
  function showReview() {
    const t = project.tasks[current];
    const review = revised.has(t);
    byId('reviewAnswer').textContent = t.answer.trim() || 'ответ пока не указан';
    byId('verified').disabled = Boolean(errorFor(t));
    byId('notice').hidden = !review;
    if (review) byId('support').open = true;
  }
  byId('verified').onclick = () => {
    if (errorFor(project.tasks[current])) return;
    revised.delete(project.tasks[current]);
    save();
    showReview();
  };
  byId('clear').onclick = () => {
    for (const id of ['wrong','feedback','explanation']) {
      project.tasks[current][id] = byId(id).value = '';
    }
    whole = false;
    showReview();
    showPreview();
    save();
  };
  function save() {
    try {
      // Review state belongs only to this local draft. Never include it in a pupil file.
      const review = project.tasks.map(t=>revised.has(t));
      localStorage.setItem(key, JSON.stringify({...project,review}));
      byId('saved').textContent = 'Черновик сохранён в этом браузере на этом устройстве.';
    } catch {
      byId('saved').textContent = 'Браузер не сохраняет черновик. Скачайте HTML перед выходом.';
    }
    byId('exported').textContent = '';
  }
  function showPreview() {
    clearTimeout(previewTimer);
    const t = project.tasks[current];
    const issue = !project.title.trim() ? ['title', 'Добавьте название тренажёра.'] : errorFor(t);
    byId('issue').textContent = issue?.[1] || '';
    for (const id of ['title', ...fields]) byId(id).setAttribute('aria-invalid', String(issue?.[0] === id));
    byId('mode').textContent = whole ? 'К одному заданию' : 'Пройти весь набор';
    byId('modeNote').textContent = whole ? 'Все задания по порядку, как в файле для класса.' :
      'Проба задания № ' + (current+1) + (t.wrong.trim() ? '. Сначала введите ' + t.wrong.trim() + ' и прочитайте подсказку.' : '. Попробуйте неверный и верный ответы.');
    byId('empty').hidden = !issue;
    byId('preview').hidden = !!issue;
    if (issue) {
      byId('empty').textContent = issue[1];
      byId('preview').removeAttribute('srcdoc');
    } else {
      byId('preview').srcdoc = player.html(whole ? project : {title:project.title,tasks:[t]});
    }
  }
  function render(index) {
    current = index;
    whole = false;
    byId('title').value = project.title;
    for (const id of fields) byId(id).value = project.tasks[index][id];
    byId('which').textContent = 'Задание ' + (index+1) + ' из ' + project.tasks.length;
    byId('remove').disabled = project.tasks.length === 1;
    byId('duplicate').disabled = byId('add').disabled = project.tasks.length >= maxTasks;
    byId('numbers').replaceChildren(...project.tasks.map((t,i) => {
      const button = document.createElement('button');
      button.textContent = i+1;
      button.setAttribute('aria-label', 'Задание ' + (i+1));
      button.setAttribute('aria-pressed', String(i === index));
      if (i !== index) button.className = 'secondary';
      button.onclick = () => { render(i); byId('numbers').children[i].focus(); };
      return button;
    }));
    byId('revert').hidden = !previous;
    showReview();
    showPreview();
  }
  function replace(next, index=0, action='замену') {
    previous = {project, current, action};
    byId('undo').textContent = '↶ Отменить ' + action;
    project = next;
    byId('fileError').textContent = '';
    render(index);
    save();
  }
  function requireComplete() {
    const index = project.tasks.findIndex(errorFor);
    if (index < 0 && project.title.trim()) return true;
    render(Math.max(0,index));
    const id = !project.title.trim() ? 'title' : errorFor(project.tasks[current])[0];
    if (byId('support').contains(byId(id))) byId('support').open = true;
    byId(id).focus();
    return false;
  }
  function trainer() {
    if (!requireComplete()) return null;
    const pending = project.tasks.findIndex(t=>revised.has(t));
    if (pending !== -1) {
      render(pending);
      byId('verified').focus();
      byId('exported').textContent = 'Задание № '+(pending+1)+'. Сверьте условие, ответ и подсказку перед выдачей.';
      return null;
    }
    return {title:project.title.trim(), filename:'trenazher.html', html:player.html(project)};
  }
  byId('mode').onclick = () => {
    if (!whole && !requireComplete()) return;
    whole = !whole;
    showPreview();
  };
  for (const id of ['title', ...fields]) byId(id).oninput = () => {
    if (id === 'title') project.title = byId(id).value;
    else project.tasks[current][id] = byId(id).value;
    if (id === 'question' || id === 'answer') {
      revised.add(project.tasks[current]);
    }
    showReview();
    save();
    whole = false;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(showPreview, 240);
  };
  byId('load').onclick = () => {
    replace(readProject(templates[byId('template').value]));
    byId(project.title ? 'question' : 'title').focus();
  };
  byId('undo').onclick = () => {
    if (previous.action !== 'замену') previous.project.title = project.title;
    project = previous.project;
    const index = previous.current;
    previous = null;
    render(index);
    save();
  };
  function insert(duplicate) {
    const tasks = project.tasks.slice();
    const copy = duplicate ? {...tasks[current]} : task();
    if (duplicate && revised.has(tasks[current])) revised.add(copy);
    tasks.splice(current + 1, 0, copy);
    replace({...project,tasks},current+1,'добавление');
    byId('question').focus();
    byId('question').select();
  }
  byId('add').onclick = () => insert(false);
  byId('duplicate').onclick = () => insert(true);
  byId('remove').onclick = () => {
    const tasks = project.tasks.filter((_, i) => i !== current);
    replace({...project,tasks},Math.min(current,tasks.length-1),'удаление');
  };
  byId('download').onclick = () => {
    const file = trainer();
    if (!file) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([file.html],{type:'text/html;charset=utf-8'}));
    a.download = file.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),60000);
    byId('exported').textContent = 'Откройте ' + file.filename + ' в браузере и решите все задания. Для телефона удобнее ссылка на сайт класса.';
  };
  byId('openFile').onclick = () => byId('file').click();
  byId('file').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 1024*1024) throw Error('Выберите HTML из этого конструктора размером до 1 МБ.');
      const data = (await file.text()).match(/<script type="application\/json" id="math-exam-project">([^<]*)<\/script>/);
      if (!data) throw Error('Здесь открываются только файлы из этого конструктора. Готовые HTML из других источников можно добавить в «Сайт класса».');
      replace(validate(readProject(JSON.parse(data[1]))));
    } catch (error) {
      byId('fileError').textContent = error instanceof SyntaxError ? 'Не удалось прочитать задания. Выберите исходную копию.' : error.message;
    }
  };

  function preparePrompt() {
    byId('prompt').value = [
      'Составь три задачи по математике. Тема и класс — ' + byId('topic').value.trim() + '.',
      'Первая на одно действие, вторая меняет одно данное, третья проверяет тот же навык в новой ситуации. Пересчитай ответы.',
      'Каждый ответ — одно точное число без единиц или дробь a/b. Равные дроби и десятичные записи засчитываются одинаково. Не спрашивай о форме записи.',
      'Верни только массив JSON из трёх объектов. Пример структуры одного объекта',
      JSON.stringify(task('Сколько минут в четверти часа?', '15', 'Разделите 60 минут на четыре равные части.', '30', 'Это половина часа. Сколько четвертей помещается в половине?', '60 : 4 = 15 минут.')),
      'Все шесть полей — строки. hint предлагает одно действие без ответа. wrong — типичная ошибка, feedback объясняет её и предлагает проверку. explanation показывается после верного ответа. Без HTML и без кода.'
    ].join('\n');
    byId('copied').textContent = '';
  }
  byId('topic').oninput = preparePrompt;
  byId('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(byId('prompt').value);
      byId('copied').textContent = 'Запрос скопирован. Вставьте его в чат.';
    } catch {
      byId('prompt').select();
      byId('copied').textContent = 'Скопируйте выделенный текст вручную.';
    }
  };
  byId('import').onclick = () => {
    byId('dataError').textContent = byId('added').textContent = '';
    try {
      const raw = byId('data').value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
      const tasks = readTasks(JSON.parse(raw));
      validate({title:'Импорт', tasks});
      const empty = project.tasks.length === 1 && fields.every(id => !project.tasks[0][id].trim());
      const start = empty ? 0 : project.tasks.length;
      if (tasks.length + start > maxTasks) throw Error('В наборе помещается до 30 заданий. Добавьте меньше.');
      replace({...project, tasks:empty ? tasks : project.tasks.concat(tasks)},start,'импорт');
      byId('data').value = '';
      byId('added').textContent = 'Добавлено заданий — ' + tasks.length + '. Проверьте каждый ответ самостоятельно.';
      byId('question').focus();
    } catch (error) {
      byId('dataError').textContent = error instanceof SyntaxError ?
        'Скопируйте ответ целиком от [ до ]. Если чат прервался, попросите заново вывести только одно задание в массиве JSON.' : error.message;
    }
  };
  byId('addToSite').onclick = () => window.MathExamSite.addTrainer(trainer());
  window.MathExamSite.init(byId('site'),trainer);
  preparePrompt();
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const draft = JSON.parse(raw);
      project = readProject(draft);
      project.tasks.forEach((t,i)=>{ if (draft.review?.[i] === true) revised.add(t); });
      byId('saved').textContent = 'Открыт последний черновик из этого браузера.';
    } else byId('saved').textContent = 'Попробуйте изменить первую задачу. До 30 заданий в наборе.';
  } catch {
    byId('saved').textContent = 'Черновик недоступен. Открыт пример.';
  }
  render(0);
  if (location.hash === '#from-lesson') {
    try {
      const pending = validate(readProject(JSON.parse(sessionStorage.getItem('mathexam-from-lesson'))));
      byId('transfer').hidden = false;
      const close = () => {
        byId('transfer').hidden = true;
        sessionStorage.removeItem('mathexam-from-lesson');
        location.hash = 'edit';
      };
      byId('acceptTransfer').onclick = () => { replace(pending); close(); };
      byId('skipTransfer').onclick = close;
    } catch {
      byId('fileError').textContent = 'Нет заданий для переноса. Выберите шаблон или вернитесь в раздел «Педагогам».';
    }
  }
})();
