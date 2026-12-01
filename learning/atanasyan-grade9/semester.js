(() => {
  'use strict';
  // The two short checks for each topic are original examples. Numbers in the
  // learning path open the existing reviewed cards in the numbered textbook.
  const topics = [
    { key:'direction', title:'Начало, конец и равенство векторов', chapter:10, theory:84, practice:926, independent:935,
      hint:'Выбери начало. Сколько других точек могут быть концом стрелки?', checks:[
        ['Сколько разных ненулевых направленных отрезков можно начертить между тремя различными точками? Считай AB и BA отдельно.',6,'Из каждой из трёх точек выходят две стрелки. Получается 3 · 2 = 6.'],
        ['Отметили четыре различные точки. Сколько есть способов выбрать из них начало и конец ненулевого направленного отрезка?',12,'Для начала есть четыре выбора, для конца остаётся три. Всего 4 · 3 = 12.']] },
    { key:'sum', title:'Сложение и вычитание векторов', chapter:10, theory:87, practice:941, independent:958,
      hint:'Положительное направление — вправо. Запиши каждое перемещение со знаком.', checks:[
        ['На оси Ox пройди на 7 единиц влево, затем на 4 вправо. Найди координату суммарного вектора.',-3,'−7 + 4 = −3. Итоговое смещение направлено влево.'],
        ['На оси Ox пройди на 3 единицы влево, затем на 8 вправо. Найди координату суммарного вектора.',5,'−3 + 8 = 5. Итоговое смещение направлено вправо.']] },
    { key:'scale', title:'Умножение вектора на число', chapter:10, theory:91, practice:963, independent:967,
      hint:'Умножь длину исходного вектора на модуль коэффициента.', checks:[
        ['Длина вектора a равна 4. Найди длину вектора −3a.',12,'Знак меняет направление, длина равна 3 · 4 = 12.'],
        ['Длина вектора b равна 10. Найди длину вектора −0,5b.',5,'Модуль коэффициента равен 0,5. Длина равна 0,5 · 10 = 5.']] },
    { key:'components', title:'Координаты вектора', chapter:11, theory:94, practice:1008, independent:1013,
      hint:'Вычти координату начала из координаты конца.', checks:[
        ['A(−2; 1), B(3; −4). Найди первую координату вектора AB.',5,'Первая координата равна 3 − (−2) = 5.'],
        ['A(2; −3), B(−1; 5). Найди вторую координату вектора BA.',-8,'Вектор BA заканчивается в A. Его вторая координата равна −3 − 5 = −8.']] },
    { key:'distance', title:'Расстояние между точками', chapter:11, theory:96, practice:1027, independent:1081,
      hint:'Найди разности координат, сложи их квадраты и извлеки квадратный корень.', checks:[
        ['Каково расстояние между A(−1; 2) и B(2; 6)?',5,'Разности равны 3 и 4. Расстояние равно √(9 + 16) = 5.'],
        ['Каково расстояние между C(2; −3) и D(7; 9)?',13,'Разности равны 5 и 12. Расстояние равно √(25 + 144) = 13.']] },
    { key:'circle', title:'Окружность и прямая', chapter:11, theory:98, practice:1053, independent:1063,
      hint:'Прямая проходит через центр по вертикали. Верхняя точка выше центра на один радиус.', checks:[
        ['Окружность имеет центр (2; −1) и радиус 5. Найди ординату верхней точки пересечения с прямой x = 2.',4,'От ординаты центра поднимаемся на 5. Получаем −1 + 5 = 4.'],
        ['Окружность имеет центр (−3; 2) и радиус 4. Найди ординату верхней точки пересечения с прямой x = −3.',6,'Ордината верхней точки равна 2 + 4 = 6.']] },
    { key:'trigonometry', title:'Синус и косинус угла', chapter:12, theory:100, practice:1101, independent:1104,
      hint:'Используй sin² α + cos² α = 1. Косинус тупого угла отрицателен.', checks:[
        ['Угол α тупой, sin α = 3/5. Найди cos α. Можно ввести обыкновенную или десятичную дробь.',-0.8,'cos² α = 1 − 9/25 = 16/25. Вторая четверть даёт cos α = −4/5.'],
        ['Угол β тупой, sin β = 4/5. Найди cos β.',-0.6,'cos² β = 1 − 16/25 = 9/25. Получаем cos β = −3/5.']] },
    { key:'triangles', title:'Площадь треугольника по двум сторонам и углу', chapter:12, theory:104, practice:1109, independent:1111,
      hint:'Умножь половину произведения сторон на синус угла между ними. sin 30° = 0,5.', checks:[
        ['Две стороны треугольника равны 8 и 5, угол между ними равен 30°. Найди площадь.',10,'S = ½ · 8 · 5 · 0,5 = 10.'],
        ['Две стороны треугольника равны 6 и 10, угол между ними равен 30°. Найди площадь.',15,'S = ½ · 6 · 10 · 0,5 = 15.']] },
    { key:'sine-law', title:'Теорема синусов', chapter:12, theory:105, practice:1114, independent:1115,
      hint:'Раздели известную сторону на синус противолежащего угла. Умножь полученное число на синус угла напротив искомой стороны.', checks:[
        ['В ABC сторона BC равна 5, угол A равен 30°, угол B равен 90°. Найди AC.',10,'BC / sin A = 5 / 0,5 = 10. Поэтому AC = 10 · sin 90° = 10.'],
        ['В ABC сторона BC равна 14, угол A равен 90°, угол B равен 30°. Найди AC.',7,'BC / sin A = 14. Поэтому AC = 14 · sin 30° = 7.']] },
    { key:'cosine-law', title:'Теорема косинусов', chapter:12, theory:106, practice:1120, independent:1119,
      hint:'Квадрат третьей стороны равен a² + b² − 2ab · cos γ. При γ = 60° косинус равен 0,5.', checks:[
        ['Две стороны треугольника равны 5 и 8. Угол между ними равен 60°. Найди третью сторону.',7,'Её квадрат равен 25 + 64 − 2 · 5 · 8 · 0,5 = 49. Сторона равна 7.'],
        ['Две стороны треугольника равны 4 и 6. Угол между ними равен 60°. Найди квадрат третьей стороны.',28,'По теореме косинусов квадрат равен 16 + 36 − 2 · 4 · 6 · 0,5 = 28.']] },
    { key:'product', title:'Скалярное произведение в координатах', chapter:12, theory:111, practice:1133, independent:1136,
      hint:'Перемножь первые координаты, затем вторые. Сложи оба произведения с их знаками.', checks:[
        ['Даны векторы a = (2; −1) и b = (3; 4). Найди их скалярное произведение.',2,'2 · 3 + (−1) · 4 = 6 − 4 = 2.'],
        ['Даны векторы u = (−3; 2) и v = (1; 5). Найди их скалярное произведение.',7,'(−3) · 1 + 2 · 5 = −3 + 10 = 7.']] }
  ];
  const stages = [['theory','Теория'], ['practice','Разобрать задачу'], ['independent','Решить самостоятельно']];
  function lessonId(topic, stage) {
    return 'atanasyan-7-9-' + (stage === 'theory' ? 'theory' : 'main') + '-' + topic[stage] + '-part-1';
  }
  function numeric(value) {
    const cleaned = value.trim().replace(/−/g, '-').replace(/,/g, '.');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(cleaned)) return NaN;
    const [a, b = '1'] = cleaned.split('/');
    return Number(b) ? Number(a) / Number(b) : NaN;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = { topics, lessonId, numeric };
    return;
  }
  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function link(label, href) {
    const node = element('a', label);
    node.href = href;
    return node;
  }
  function lessonLink(topic, stage, label) {
    return link(label, '?chapter=' + topic.chapter + '&topic=' + topic.key + '#' + lessonId(topic, stage));
  }
  function makeCheck(topic) {
    let variant = 0;
    const form = element('form');
    form.className = 'semester-check';
    const prompt = element('label', topic.checks[variant][0]);
    const input = element('input');
    input.id = 'answer-' + topic.key;
    input.autocomplete = 'off';
    input.required = true;
    prompt.htmlFor = input.id;
    const submit = element('button', 'Проверить');
    const another = element('button', 'Другой пример');
    another.type = 'button';
    const feedback = element('p');
    feedback.setAttribute('role','status');
    form.addEventListener('submit', event => {
      event.preventDefault();
      const [,expected,explanation] = topic.checks[variant];
      const answer = numeric(input.value);
      feedback.textContent = Number.isFinite(answer) && Math.abs(answer - expected) < 1e-9
        ? 'Верно. ' + explanation : topic.hint;
    });
    another.addEventListener('click', () => {
      variant = (variant + 1) % topic.checks.length;
      prompt.textContent = topic.checks[variant][0];
      input.value = '';
      feedback.textContent = '';
      input.focus();
    });
    form.append(prompt, input, submit, another, feedback);
    return form;
  }
  const outline = document.getElementById('semester-course');
  const params = new URLSearchParams(location.search);
  if (params.has('chapter')) {
    const topic = topics.find(item => item.key === params.get('topic') && item.chapter === Number(params.get('chapter')));
    if (!topic) return;
    const bar = element('nav');
    bar.setAttribute('aria-label','Продолжение темы');
    bar.className = 'semester-next';
    document.getElementById('grade9-chapter').append(bar);
    let lastHash;
    function showNextStage() {
      if (lastHash === location.hash) return;
      lastHash = location.hash;
      const current = stages.findIndex(([stage]) => '#' + lessonId(topic, stage) === lastHash);
      bar.hidden = current < 0;
      if (current < 0) return;
      const next = stages[current + 1];
      bar.replaceChildren(link(topic.title, './#topic-' + topic.key),
        next ? lessonLink(topic, next[0], next[1] + ' →') : link('К короткой проверке →', './#check-' + topic.key));
    }
    // Native textbook links can change the selected card with history.replaceState.
    new MutationObserver(showNextStage).observe(document.getElementById('grade9-app'), {subtree:true,childList:true});
    window.addEventListener('hashchange', showNextStage);
    showNextStage();
    return;
  }
  for (const topic of topics) {
    const panel = element('details');
    panel.id = 'topic-' + topic.key;
    const summary = element('summary', topic.title);
    const links = element('div');
    links.className = 'semester-links';
    for (const [stage,label] of stages) {
      links.append(lessonLink(topic, stage, label + (stage === 'theory' ? ' · п. ' : ' · №') + topic[stage]));
    }
    const check = element('details');
    check.id = 'check-' + topic.key;
    check.append(element('summary','Короткая проверка'), makeCheck(topic));
    panel.append(summary, links, check);
    outline.append(panel);
  }
  function restoreTarget() {
    const id = location.hash.slice(1);
    const target = document.getElementById(id);
    if (!target || !outline.contains(target)) return;
    for (let node = target; node; node = node.parentElement) {
      if (node.tagName === 'DETAILS') node.open = true;
    }
    target.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange', restoreTarget);
  restoreTarget();
})();
