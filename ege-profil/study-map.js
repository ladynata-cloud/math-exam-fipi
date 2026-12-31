// Both course entrances use the same topic links. The base course replaces
// its main element's contents on hash navigation, so remount after the router.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const library = document.querySelector('.exam-library, .exam-books');
  if (library && window.self === window.top) {
    const arithmetic = document.createElement('a');
    arithmetic.textContent = 'Счёт без калькулятора';
    arithmetic.href = '/likbez/?from=' + encodeURIComponent(location.pathname);
    if (library.classList.contains('exam-books')) library.append(' · ');
    library.append(arithmetic);
  }
  const topics = [
    ['Практика и проценты', 'Составь таблицу «было → изменение → стало». Проверь единицы и округление.', [1,2,3,4,6,15,20], [9,10,16]],
    ['Выражения и уравнения', 'До преобразований выпиши ограничения. Проверь, можно ли делить на выражение.', [14,16,17,18], [6,7,13,15]],
    ['Функции и графики', 'Что показывает вертикальная ось — величину или скорость её изменения?', [3,7], [8,11,12,18]],
    ['Плоский чертёж и векторы', 'Отметь равные углы. К каким треугольникам можно применить подобие?', [9,10,12], [1,2,17]],
    ['Пространство и масштаб', 'Выдели плоское сечение. Что изменится в k, k² или k³ раз?', [11,13], [3,14]],
    ['Вероятность', 'Нарисуй дерево исходов. Влияет ли первый выбор на второй?', [5], [4,5]],
    ['Числа и рассуждения', 'Построй малый пример. Проверь чётность, остатки и все ограничения.', [8,19,21], [19]]
  ];
  const pairs = {
    1: ['rounding-and-threshold', 'Вверх или вниз?'],
    3: ['temp-axes-baza', 'Дата или температура?'],
    5: ['coffee-prob', 'Зависят ли события друг от друга?'],
    7: ['temp-axes-baza', 'Аргумент или значение?'],
    11: ['cone-scale', 'Площадь или объём?'], 13: ['cone-scale', 'Площадь или объём?']
  };
  function mount() {
    const slot = document.querySelector('[data-base-pair]');
    const pair = pairs[slot?.dataset.basePair];
    if (pair && !slot.children.length) {
      slot.innerHTML = '<a class="study-link" href="/ege-profil/trainers/contrast-pairs.html?track=baza&amp;pair=' +
        pair[0] + '">Контрастная пара · ' + pair[1] + '</a>';
    }
    const box = document.querySelector('[data-bridges]');
    if (!box || box.children.length) return;
    const list = (nums, basic) => nums.map(n => {
      const href = basic ? '/ege-baza/#task?pos=' + n : '/ege-profil/' + (n <= 12 ? 'start/' : 'part-two/') + 'index.html#fipi/2027/' + n;
      return '<a href="' + href + '" aria-label="' + (basic ? 'База' : 'Профиль') + ' №' + n + '">№' + n + '</a>';
    }).join('');
    box.innerHTML = '<details class="study-topics"><summary>База и профиль · 7 общих тем</summary>' +
      '<p>Начни с вопроса, затем выбери номер. В смешанном классе обсудите один рисунок за 7 минут и откройте два варианта практики.</p>' +
      '<a href="/ege-profil/trainers/contrast-pairs.html?track=mixed&amp;clean=1">Общий старт и два QR-кода для класса →</a>' +
      topics.map(([title, cue, base, profile]) => '<section><h3>' + title + '</h3><p>' + cue + '</p><div>База ' +
        list(base, true) + '</div><div>Профиль ' + list(profile, false) + '</div></section>').join('') + '</details>';
  }
  mount();
  if (!$('study-area')) {
    window.addEventListener('hashchange', mount);
    window.addEventListener('pageshow', mount);
    return;
  }

  const area = $('study-area');
  function filter() {
    document.querySelectorAll('[data-area]').forEach(cell => {
      cell.hidden = Boolean(area.value) && area.value !== cell.dataset.area;
    });
    $('part-one-map').hidden = !document.querySelector('[aria-labelledby="part-one-map"] .study-cell:not([hidden])');
  }
  area.onchange = filter;
  filter();

  const stages = [...document.querySelectorAll('[data-stage]')];
  const key = 'ege_prof_map_v1';
  let local = true;
  function progress() {
    const count = stages.filter(el => el.checked).length;
    $('stage-progress').textContent = 'Мои отметки · ' + count + ' из 14. ' +
      (local ? 'Сохраняются в этом браузере отдельно от результатов задач.' : 'Хранилище недоступно. Отметки видны до закрытия страницы.');
  }
  try {
    const done = JSON.parse(localStorage.getItem(key) || '[]');
    stages.forEach(el => { el.checked = Array.isArray(done) && done.includes(el.dataset.stage); });
  } catch { local = false; }
  progress();
  for (const el of stages) el.onchange = () => {
    try { localStorage.setItem(key, JSON.stringify(stages.filter(s => s.checked).map(s => s.dataset.stage))); }
    catch { local = false; }
    progress();
  };

  const teacher = $('study-teacher'), self = $('study-self');
  const url = new URL(location.href);
  function choose(on) {
    teacher.setAttribute('aria-pressed', String(on));
    self.setAttribute('aria-pressed', String(!on));
    const student = $('student-kit');
    if (student) student.hidden = on;
    $('teacher-kit').hidden = !on;
    document.dispatchEvent(new CustomEvent('ege:teacher', {detail:on}));
  }
  choose(url.searchParams.get('teacher') === '1');
  teacher.onclick = () => choose(true);
  self.onclick = () => choose(false);
  const switcher = self.closest('.profile-role');
  if (switcher) switcher.hidden = false;
  for (const btn of document.querySelectorAll('[data-copy]')) btn.onclick = async () => {
    const link = location.origin + '/ege-profil/?clean=1';
    const text = btn.dataset.copy === 'link' ? link :
      'Математика · ЕГЭ. Откройте разведку второй части, выберите три задачи и запишите первые шаги. Объясните, что нужно проверить в решении. ' +
      location.origin + '/ege-profil/trainers/part2-recon.html?clean=1';
    const fallback = $('teacher-kit').querySelector('textarea');
    fallback.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      $('copy-status').textContent = 'Скопировано.';
    } catch {
      $('copy-status').textContent = 'Скопируйте выделенный текст.';
      fallback.value = text;
      fallback.hidden = false;
      fallback.select();
    }
  };

  const sheet = document.createElement('div');
  sheet.id = 'study-print';
  document.body.append(sheet);
  function buildSheet() {
    sheet.innerHTML = '<h1>Профильный ЕГЭ · 2027</h1><p>19 заданий · 32 первичных балла. Отмечай пройденные шаги.</p>';
    for (const card of document.querySelectorAll('.study-cell')) {
      const line = document.createElement('div');
      const name = card.querySelector('strong').textContent;
      const trap = card.querySelector('.study-trap');
      const text = trap ? trap.lastChild.textContent : [...card.querySelectorAll('.study-stage')].map(step =>
        (step.querySelector('input').checked ? '☑ ' : '☐ ') + step.querySelector('span').textContent).join(' ');
      const label = document.createElement('b');
      label.textContent = name;
      line.append(label, text);
      sheet.append(line);
    }
  }
  window.addEventListener('beforeprint', buildSheet);
  $('print-map').onclick = () => window.print();
})();
