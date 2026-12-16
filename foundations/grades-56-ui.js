/* The lesson controller owns answers, progress and storage. This file renders its public view. */
(function () {
  'use strict';

  const byId = id => document.getElementById(id);
  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = String(text);
    return element;
  }

  function blocks(count, classify) {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) fragment.append(el('span', classify(i)));
    return fragment;
  }

  function placeValue() {
    const chart = el('div', 'f56-places');
    for (const [place, count] of [['Единицы', 3], ['Десятые', 0], ['Сотые', 7]]) {
      const column = el('div', 'f56-place');
      const counters = el('div', 'f56-counters');
      counters.append(blocks(count, () => 'f56-counter'));
      column.append(el('span', 'f56-unit', place), counters, el('strong', '', count));
      chart.append(column);
    }
    return chart;
  }

  function decimalGrid() {
    const model = el('div', 'f56-decimals');
    const grids = el('div', 'f56-grids');
    // Each square represents one whole. The third square is subdivided in hundredths.
    for (let n = 0; n < 2; n++) grids.append(el('div', 'f56-one', '1'));
    const grid = el('div', 'f56-hundred');
    grid.append(blocks(100, i => i < 40 ? 'f56-fill-a' : i < 75 ? 'f56-fill-b' : ''));
    grids.append(grid);
    const key = el('div', 'f56-key');
    key.append(el('span', 'f56-key-a', '2 целых и 40 сотых'), el('span', 'f56-key-b', 'Ещё 35 сотых'));
    model.append(grids, key);
    return model;
  }

  function stripRow(label, total, first, second) {
    const row = el('div', 'f56-strip-row');
    const bar = el('div', 'f56-strip');
    bar.style.setProperty('--pieces', total);
    bar.append(blocks(total, i => i < first ? 'f56-fill-a' : i < first + second ? 'f56-fill-b' : ''));
    row.append(el('span', 'f56-strip-label', label), bar);
    return row;
  }

  function fractionStrips(addition) {
    const chart = el('div', 'f56-strips');
    if (addition) {
      chart.append(stripRow('½ = 3/6', 6, 3, 0), stripRow('⅓ = 2/6', 6, 0, 2), stripRow('5/6', 6, 3, 2));
    } else {
      chart.append(stripRow('3/4', 4, 3, 0), stripRow('6/8', 8, 6, 0));
    }
    return chart;
  }

  function ratioParts() {
    const model = el('div', 'f56-ratio');
    for (const [count, label, color] of [[2, '2 доли', 'a'], [3, '3 доли', 'b']]) {
      const group = el('div', 'f56-ratio-group');
      const bar = el('div', 'f56-ratio-bar');
      for (let i = 0; i < count; i++) bar.append(el('span', 'f56-fill-' + color, '4'));
      group.append(el('span', 'f56-unit', label), bar, el('strong', '', count * 4));
      model.append(group);
    }
    return model;
  }

  function doubleLine() {
    const chart = el('div', 'f56-double-line');
    for (const [label, unit] of [['Тетради, шт.', 1], ['Стоимость, ₽', 30]]) {
      const line = el('div', 'f56-scale');
      for (let i = 0; i <= 5; i++) line.append(el('span', i === 3 || i === 5 ? 'f56-scale-mark' : '', i * unit));
      chart.append(el('span', 'f56-unit', label), line);
    }
    return chart;
  }

  // These figures illustrate these particular worked examples. Practice and transfer show only their own prompts.
  const figures = {
    'place-value': [placeValue, 'В столбце единиц три фишки, в десятых пусто, в сотых семь фишек. Получилось 3,07.'],
    'decimal-grid': [decimalGrid, 'Два полных квадрата. В третьем квадрате из 100 клеток закрашены 40, затем ещё 35. Итого 2 целых и 75 сотых.'],
    'equal-strips': [() => fractionStrips(false), 'Две полоски одинаковой длины. На первой закрашены 3 части из 4, на второй 6 из 8. Концы закрашенных частей совпадают.'],
    'common-strips': [() => fractionStrips(true), 'Каждая полоска разделена на шесть равных частей. Половина занимает три части, треть занимает две. Вместе они занимают пять шестых.'],
    'ratio-parts': [ratioParts, 'Двадцать разделено на пять долей по четыре. Первая группа из двух долей даёт восемь, вторая из трёх даёт двенадцать.'],
    'double-line': [doubleLine, 'На верхней шкале от нуля до пяти тетрадей, на нижней от нуля до 150 рублей. Трём тетрадям соответствуют 90 рублей, пяти — 150.']
  };

  function fractionWorkshop(scaffold) {
    const area = el('div', 'f56-workshop'), figure = el('figure', 'f56-model');
    figure.dataset.model = 'common-strips';
    const stage = scaffold?.step || 0, wholeParts = stage === 0;
    const chart = el('div', 'f56-strips');
    chart.dataset.subdivided = String(!wholeParts);
    chart.append(stripRow(stage === 2 ? '½ = 3/6' : '1/2', wholeParts ? 2 : 6, wholeParts ? 1 : 3, 0),
      stripRow('1/3', wholeParts ? 3 : 6, 0, wholeParts ? 1 : 2));
    chart.setAttribute('role', 'img');
    chart.setAttribute('aria-label', wholeParts
      ? 'Одинаковые полоски. Первая разделена пополам, закрашена одна часть. Вторая разделена натрое, закрашена одна часть.'
      : 'Полоски разделены на шестые. Первая: закрашено, закрашено, закрашено, пусто, пусто, пусто. Вторая: закрашено, закрашено, пусто, пусто, пусто, пусто.');
    figure.append(chart);
    const prompt = el('p', 'f56-micro-prompt', scaffold?.prompt);
    prompt.id = 'f56-micro-prompt'; prompt.tabIndex = -1;
    const choices = el('div', 'f56-micro-choices');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-labelledby', prompt.id);
    for (const value of scaffold?.values || []) {
      const choice = el('button', 'button', value);
      choice.type = 'button'; choice.dataset.action = 'micro'; choice.dataset.value = value;
      if (stage === 0) choice.dataset.modelAction = 'partition';
      choices.append(choice);
    }
    area.append(figure, prompt, choices);
    return area;
  }

  function workedExample(lesson, scaffold) {
    const area = el('div', 'f56-example');
    area.append(el('p', 'f56-prompt', lesson.worked.prompt));
    if (lesson.id === 'fraction-add' && !scaffold?.done) {
      area.append(fractionWorkshop(scaffold));
      return area;
    }
    const model = figures[lesson.model.kind];
    const figure = el('figure', 'f56-model');
    figure.dataset.model = lesson.model.kind;
    if (model) {
      const [draw, description] = model;
      const diagram = draw();
      diagram.setAttribute('role', 'img');
      diagram.setAttribute('aria-label', description);
      figure.append(diagram);
    }
    figure.append(el('figcaption', '', lesson.model.caption));
    area.append(figure);
    const steps = el('ol', 'f56-steps');
    for (const text of lesson.worked.steps) steps.append(el('li', '', text));
    const answer = el('p', 'f56-example-answer');
    answer.append(el('strong', '', 'Ответ'), document.createTextNode(' ' + lesson.worked.answer));
    const explanation = el('details', 'f56-explanation');
    explanation.append(el('summary', '', 'Почему так получается?'), steps, answer);
    area.append(explanation);
    return area;
  }

  function exchangePieces(tenths, first, second, exchanged) {
    const model = el('div', 'f56-exchange-model');
    model.setAttribute('role','img');
    const parts = Array(first + second - 10).fill('кусочек').join(', ');
    const bundled = exchanged ? (tenths ? 'Одна целая' : 'Одна десятая') : 'Десять кусочков';
    model.setAttribute('aria-label', bundled + ' в рамке. За рамкой: ' + parts + '.');
    const bundle = el('span', 'f56-exchange-bundle');
    if (!exchanged) {
      for (let n = 0; n < 10; n++) {
        bundle.append(el('i', n < first ? 'f56-exchange-first' : 'f56-exchange-second'));
      }
    } else {
      bundle.classList.add('f56-bundled');
      bundle.append(el('b', '', tenths ? '1' : '0,1'));
    }
    model.append(bundle);
    for (let n = 10; n < first + second; n++) model.append(el('i', 'f56-exchange-second'));
    return model;
  }

  function carryWorkshop(step) {
    const tenths = step < 2, exchanged = step % 2 === 1;
    const first = tenths ? 7 : 8, second = tenths ? 6 : 7;
    const small = tenths ? 'десятых' : 'сотых';
    const panel = el('section', 'f56-exchange');
    panel.id = 'f56-warmup';
    panel.setAttribute('aria-label', 'Тренировка обмена');
    const subtitle = tenths ? '4,70 + 1,60' : '2,48 + 0,37';
    panel.append(el('strong', '', subtitle));
    if (exchanged) panel.append(el('span', 'f56-exchange-equation', tenths
      ? 'К целым: 4 + 1 + 1 из обмена = 6.' : 'К десятым: 4 + 3 + 1 из обмена = 8.'));
    panel.append(el('p', '', exchanged ? 'Сколько ' + small + ' осталось за рамкой?' :
      first + ' + ' + second + ' ' + small + '. Собери десяток.'));
    panel.append(exchangePieces(tenths, first, second, exchanged));
    if (!exchanged) {
      const button = el('button', 'button', 'Обменять 10 ' + small + (tenths ? ' на целую' : ' на десятую'));
      button.type = 'button'; button.dataset.action = 'warmExchange'; panel.append(button);
    } else {
      const choices = el('div', 'f56-micro-choices');
      for (const value of (tenths ? [2, 3, 4] : [4, 5, 6])) {
        const button = el('button', 'button', value);
        button.type = 'button'; button.dataset.action = 'warmRemainder'; button.dataset.value = String(value);
        choices.append(button);
      }
      panel.append(choices);
    }
    return panel;
  }

  // Exchange a bundle while keeping the pupil's own editable answer in the original form.
  function decimalExchange(index, step) {
    const tenths = index === 0;
    const first = tenths ? 8 : 6, second = tenths ? 4 : 5;
    const small = tenths ? 'десятых' : 'сотых';
    const unit = tenths ? 'целую' : 'десятую';
    const panel = el('section', 'f56-exchange');
    panel.id = 'f56-exchange';
    const prompt = el('p', '', step === 1
      ? first + ' + ' + second + ' ' + small + '. Собери десяток.'
      : tenths ? 'Одна целая и две десятых. Куда прибавишь целую?' : 'Одна десятая и одна сотая. Куда прибавишь десятую?');
    prompt.id = 'f56-exchange-title';
    panel.setAttribute('aria-labelledby', prompt.id);
    const model = exchangePieces(tenths, first, second, step === 2);
    const act = el('button', 'button', step === 1 ? 'Обменять 10 ' + small + ' на одну ' + unit : 'Исправить мой ответ');
    act.type = 'button';
    if (step === 1) act.dataset.action = 'exchange';
    else act.onclick = () => byId('f56-answer').focus();
    panel.append(prompt, model, act);
    return panel;
  }

  const stageNames = {
    probe: 'Проверь себя', worked: 'Разберём пример', practice: 'Потренируйся',
    carry: 'Собери десяток', transfer: 'Реши новую задачу', done: 'Итог урока'
  };
  const resultNames = {
    unstarted: 'Пока не начат', started: 'В работе',
    supported: 'Решено с помощью или после исправления', independent: 'Решено самостоятельно',
    corrected: 'Исправлено с помощью разбора ошибки', hint: 'Решено с помощью подсказки',
    both: 'Исправлено с помощью разбора и подсказки'
  };

  function init() {
    const root = byId('course-5-6');
    const controller = window.MathExamFoundation56;
    const lessons = window.MathExamFoundation56Content;
    if (!root || !controller || !Array.isArray(lessons) || !lessons.length) return;

    const address = new URL(window.location.href);
    const requested = address.searchParams.get('lesson');
    const explicitLesson = lessons.some(lesson => lesson.id === requested);
    if (explicitLesson && lessons[controller.view().lessonIndex].id !== requested) controller.act('choose', requested);

    const activity = byId('f56-activity'), feedback = byId('f56-feedback'), actions = byId('f56-actions');
    const nav = byId('f56-lessons'), results = byId('f56-results');
    const buttons = new Map(), labels = new Map();
    let activityKey = '';

    function button(label, action, primary) {
      const item = el('button', 'button' + (primary ? ' primary' : ''), label);
      item.type = 'button';
      item.dataset.action = action;
      return item;
    }

    const map = byId('f56-map'), mapTitle = byId('f56-map-title'), detail = byId('f56-map-detail');
    const mapButton = byId('f56-map-toggle'), listButton = byId('f56-lessons-toggle');
    const how = byId('f56-how'), howButton = byId('f56-how-toggle');
    const work = root.querySelector('.f56-work');
    const topics = [
      {id: 'decimals', name: 'Десятичные числа', lessons: ['place-value', 'decimal-ops']},
      {id: 'fractions', name: 'Обыкновенные дроби', lessons: ['fraction-meaning', 'fraction-add']},
      {id: 'ratios', name: 'Отношения и пропорции', lessons: ['ratio', 'proportion']}
    ];
    const nodes = new Map();
    for (const topic of topics) {
      const group = el('li', 'f56-topic'), heading = el('button', 'f56-topic-name', topic.name);
      heading.type = 'button'; heading.dataset.mapTopic = topic.id;
      const children = el('ol', 'f56-topic-lessons');
      group.append(heading, children); nav.append(group);
      nodes.set(topic.id, {group, heading, children});
    }

    let panel = 'lesson', focusSkill = '';
    function showPanel(mode, id, focus) {
      panel = mode;
      const isMap = ['overview', 'topic', 'skill'].includes(mode);
      const topic = mode === 'topic' ? topics.find(item => item.id === id)
        : mode === 'skill' ? topics.find(item => item.lessons.includes(id)) : null;
      const skill = mode === 'skill' ? lessons.find(item => item.id === id) : null;
      if (skill) focusSkill = skill.id;
      map.hidden = !isMap && mode !== 'list';
      work.hidden = mode !== 'lesson';
      how.hidden = mode !== 'how';
      map.dataset.mapView = isMap ? mode : 'list';
      mapButton.setAttribute('aria-expanded', String(isMap));
      listButton.setAttribute('aria-expanded', String(mode === 'list'));
      howButton.setAttribute('aria-expanded', String(mode === 'how'));
      mapTitle.textContent = skill ? skill.title : topic ? topic.name : isMap ? 'Карта навыков' : 'Выбери урок';
      map.querySelector('[data-map-action=overview]').hidden = !topic;
      for (const t of topics) {
        const n = nodes.get(t.id);
        n.group.hidden = !!topic && t.id !== topic.id;
        n.heading.hidden = !isMap || mode === 'skill' || mode === 'topic';
        for (const lessonId of t.lessons) {
          const item = buttons.get(lessonId);
          if (!item) continue;
          item.parentElement.hidden = !!skill && skill.id !== lessonId;
          item.classList.toggle('f56-focused-skill', isMap && focusSkill === lessonId);
        }
      }
      detail.hidden = !skill;
      detail.replaceChildren();
      if (skill) {
        const open = button('Открыть урок', 'choose', true);
        open.dataset.mapAction = 'open'; open.dataset.targetLesson = skill.id;
        detail.append(el('p', '', skill.goal), open);
      }
      if (focus) {
        const target = mode === 'lesson' ? byId('f56-lesson-title') : mode === 'how' ? how.querySelector('button') : mapTitle;
        target?.focus();
      }
    }

    function rehearsal(step = 0) {
      const count = step === 0 ? 3 : 4;
      const prompt = el('strong', '', step === 2 ? 'Можно переходить к уроку.' : step === 0 ? 'Сколько здесь точек?' : 'А теперь сколько?');
      how.replaceChildren(prompt);
      if (step === 2) {
        const finish = button('К моему уроку', '', true);
        finish.onclick = () => showPanel('lesson', null, true);
        how.append(finish); return;
      }
      const dots = el('div', 'f56-rehearsal-dots');
      dots.setAttribute('role', 'img');
      dots.setAttribute('aria-label', Array.from({length: count}, () => 'точка').join(', '));
      dots.append(blocks(count, () => 'f56-counter'));
      const controls = el('div', 'f56-micro-choices');
      const response = el('p', 'f56-help-response');
      response.setAttribute('role', 'status');
      for (const n of [count - 1, count, count + 1]) {
        const option = el('button', 'button', n);
        option.type = 'button';
        option.onclick = () => {
          if (n === count) {rehearsal(step + 1); how.querySelector('button')?.focus();}
          else response.textContent = 'Попробуй сосчитать ещё раз.';
        };
        controls.append(option);
      }
      const clue = el('button', 'f56-text-button', 'Подсказка');
      clue.type = 'button';
      clue.onclick = () => {
        Array.from(dots.children).forEach((dot, index) => {dot.textContent = index + 1;});
        response.textContent = 'Теперь точки пронумерованы.';
      };
      how.append(dots, controls, clue, response);
    }
    listButton.onclick = () => showPanel(panel === 'list' ? 'lesson' : 'list', null, true);
    mapButton.onclick = () => {
      const active = ['overview', 'topic', 'skill'].includes(panel);
      if (!active) focusSkill = lessons[controller.view().lessonIndex].id;
      showPanel(active ? 'lesson' : 'overview', null, true);
    };
    howButton.onclick = () => {if (panel !== 'how') rehearsal(); showPanel(panel === 'how' ? 'lesson' : 'how', null, true);};

    for (const [index, lesson] of lessons.entries()) {
      const item = el('li'), choose = el('button', 'f56-choose');
      choose.type = 'button';
      choose.dataset.lesson = lesson.id;
      choose.dataset.action = 'choose';
      const number = el('span', 'f56-step-number', index + 1);
      number.setAttribute('aria-hidden', 'true');
      choose.append(number, el('span', 'f56-step-name', lesson.title));
      item.append(choose);
      const topic = topics.find(t => t.lessons.includes(lesson.id));
      nodes.get(topic.id).children.append(item); buttons.set(lesson.id, choose);
      const row = el('li'), status = el('span', 'f56-result-status');
      row.dataset.result = lesson.id;
      row.append(el('span', '', lesson.title), status);
      results.append(row); labels.set(lesson.id, status);
    }

    function questionForm(question, placeProbe) {
      const form = el('form', 'f56-question');
      const label = el('label', 'f56-prompt', question.prompt);
      label.id = 'f56-question-text';
      label.htmlFor = 'f56-answer';
      const field = el('input');
      field.type = 'text';
      field.id = 'f56-answer';
      field.name = 'answer';
      field.autocomplete = 'off';
      field.spellcheck = false;
      field.setAttribute('autocapitalize', 'off');
      const submit = button('Проверить', 'answer', true);
      submit.type = 'submit';
      const controls = el('div', 'f56-input-row');
      controls.append(field, submit);
      form.append(label);
      if (placeProbe) {
        const board = el('div', 'f56-digit-board');
        board.setAttribute('role', 'group');
        board.setAttribute('aria-label', 'Выбери цифру числа 5,24');
        for (const digit of '5,24') {
          if (digit === ',') { board.append(el('span', 'f56-comma', ',')); continue; }
          const option = el('button', 'f56-digit', digit);
          option.type = 'button'; option.dataset.digit = digit;
          option.setAttribute('aria-label', 'Выбрать цифру ' + digit);
          option.setAttribute('aria-pressed', 'false');
          option.onclick = () => {
            field.value = digit;
            field.dispatchEvent(new Event('input', {bubbles: true}));
          };
          board.append(option);
        }
        form.append(board);
      }
      form.append(controls);
      return form;
    }

    function decimalEstimateLine() {
      const picture = el('figure', 'f56-decimal-estimate');
      const axis = el('div', 'f56-decimal-estimate-axis');
      axis.setAttribute('aria-hidden', 'true');
      for (const [label,position] of [['3','0%'],['3,2','20%'],['4','100%']]) {
        const tick = el('span', '', label);
        tick.style.left = position;
        axis.append(tick);
      }
      picture.append(axis, el('figcaption', '', 'От 3,2 до 4 — ещё 0,8. Прибавляем 0,15: это меньше, чем 0,8.'));
      return picture;
    }

    function corridorQuestion(question, v) {
      const c = v.corridor;
      const area = el('div', 'f56-corridor');
      area.id = 'f56-corridor';
      area.dataset.corridorStep = c.step;
      if (c.previousCompleted) {
        area.append(el('p', 'f56-prompt', question.prompt), el('p', '', 'Точный ответ уже проверен. Можно перейти к новой задаче.'));
        return area;
      }
      if (!c.natural) area.append(el('p', 'f56-prompt', question.prompt));
      const estimate = el('fieldset', 'f56-estimate');
      estimate.append(el('legend', '', 'Прикидка до вычисления'));
      if (c.step === 'bounds') {
        const form = el('form', 'f56-bounds-form');
        const prompt = el('p', 'f56-prompt', c.natural
          ? 'Между какими двумя соседними натуральными числами находится сумма 3,2 + 0,15?'
          : question.estimate === 'pie-pieces' ? 'Какую часть пирога займут оба куска? Выбери два числа, между которыми ты ожидаешь ответ. Можно использовать 0, 1 и дроби.'
          : 'Выбери два числа для прикидки: от какого до какого значения ты ожидаешь ответ?');
        const fields = el('div', 'f56-bounds-inputs');
        for (const [id, label, value] of [['f56-lower', c.natural ? 'Меньшее число' : 'От какого числа?', c.low], ['f56-upper', c.natural ? 'Большее число' : 'До какого числа?', c.high]]) {
          const fieldLabel = el('label', '', label);
          const input = el('input');
          input.id = id;
          input.type = 'text';
          if (c.natural) input.inputMode = 'numeric';
          input.value = value;
          input.autocomplete = 'off';
          input.spellcheck = false;
          fieldLabel.htmlFor = id;
          fieldLabel.append(input); fields.append(fieldLabel);
        }
        const submit = button('Проверить', 'bounds', true);
        submit.type = 'submit';
        estimate.append(prompt, fields, submit);
        if (c.natural && c.attempted) estimate.append(decimalEstimateLine());
        form.append(estimate); area.append(form);
      } else {
        const range = el('div', 'f56-bound-axis');
        range.setAttribute('aria-hidden', 'true');
        range.append(el('span', '', c.low), el('span', '', c.high));
        const saved = el('p', '', c.natural
          ? 'Твоя прикидка: сумма больше ' + c.low + ' и меньше ' + c.high + '.'
          : 'Твоя прикидка — от ' + c.low + ' до ' + c.high + ' включительно.');
        estimate.append(saved, c.natural ? decimalEstimateLine() : range);
        if (c.position) {
          const comparison = c.position === 'edge' ? v.draft + ' — одно из выбранных чисел.'
            : c.position === 'below' ? v.draft + ' < ' + c.low
            : c.position === 'above' ? v.draft + ' > ' + c.high : c.natural ? c.low + ' < ' + v.draft + ' < ' + c.high : c.low + ' ≤ ' + v.draft + ' ≤ ' + c.high;
          estimate.append(el('p', 'f56-comparison', comparison));
        }
        area.append(estimate);
        if (c.step === 'answer') area.append(questionForm({prompt: c.natural ? 'Теперь вычисли 3,2 + 0,15 точно.' : 'Теперь введи точный ответ.'}));
      }
      return area;
    }

    function currentBounds() {
      return {low: byId('f56-lower').value, high: byId('f56-upper').value};
    }

    function updateActions(v, lesson) {
      const list = [];
      if (lesson.id === 'decimal-ops' && v.stage === 'probe' && !v.canNext) list.push(button('Попробовать обмен', 'startCarry'));
      if (!v.canNext && v.stage === 'probe') list.push(button('Сначала посмотреть разбор', 'skipProbe'));
      if (!v.canNext && v.corridor?.step === 'outside') {
        list.push(button('Проверить свой ответ', 'reviseAnswer', true), button('Изменить прикидку', 'reviseBounds'));
      } else if (!v.canNext && (!v.corridor || v.corridor.step === 'answer') && ['practice', 'transfer'].includes(v.stage)) {
        list.push(button('Подсказка', 'hint'));
        if (v.corridor) list.push(button('Изменить прикидку', 'reviseBounds'));
      }
      const nextLabels = {probe: 'Продолжить', worked: 'Перейти к практике', practice: 'Перейти к новой задаче', transfer: 'Посмотреть результат'};
      const workshopPending = lesson.id === 'fraction-add' && v.stage === 'worked' && !v.scaffold?.done;
      if (!workshopPending && (v.stage === 'worked' || (v.canNext && nextLabels[v.stage]))) list.push(button(nextLabels[v.stage], 'next', true));
      if (v.stage === 'done') {
        if (v.canRetry) {
          const label = v.currentOutcome !== 'independent' ? 'Попробовать самостоятельно ещё раз'
            : lesson.id === 'decimal-ops' ? 'Решить задачу с двумя обменами' : 'Решить ещё одну задачу';
          list.push(button(label, 'retry'));
        }
        const remaining = lessons.slice(v.lessonIndex + 1).concat(lessons.slice(0, v.lessonIndex));
        const next = remaining.find(item => !['supported', 'independent'].includes(v.statuses[item.id]));
        if (next) {
          const nextLesson = button('Дальше · ' + next.title, 'choose', true);
          nextLesson.dataset.targetLesson = next.id;
          list.push(nextLesson);
        }
      }
      // Retain the focus of a keyboard user who requests help repeatedly.
      const oldAction = actions.contains(document.activeElement) ? document.activeElement.dataset.action : '';
      actions.replaceChildren(...list);
      if (oldAction) list.find(item => item.dataset.action === oldAction)?.focus({preventScroll: true});
    }

    function render(moveFocus = false) {
      const v = controller.view(), lesson = lessons[v.lessonIndex];
      if (!lesson) return;
      const key = [lesson.id, v.stage, v.transferIndex, v.corridor?.step, v.corridor?.position, v.corridor?.attempted, v.scaffold?.step].join('/');
      const activityVersion = key + '/' + v.warmStep;
      const changed = activityVersion !== activityKey, newLesson = root.dataset.lessonId !== lesson.id;
      root.dataset.stage = v.stage;
      root.dataset.lessonId = lesson.id;
      byId('f56-position').textContent = 'Урок ' + (v.lessonIndex + 1) + ' из ' + lessons.length;
      byId('f56-lesson-title').textContent = lesson.title;
      byId('f56-goal').textContent = lesson.goal;
      byId('f56-stage-title').textContent = stageNames[v.stage];
      for (const item of lessons) {
        const current = item.id === lesson.id, choose = buttons.get(item.id), status = v.statuses[item.id] || 'unstarted';
        if (current) choose.setAttribute('aria-current', 'step');
        else choose.removeAttribute('aria-current');
        choose.dataset.status = status;
        const completed = v.attempts?.[item.id]?.filter(Boolean) || [];
        const report = completed.map((mark, i) =>
          (completed.length > 1 ? String(i + 1) + '. ' : '') + resultNames[mark]
        ).join(' · ') || resultNames[status];
        choose.setAttribute('aria-label', item.title + '. ' + report);
        labels.get(item.id).textContent = report;
        labels.get(item.id).dataset.status = status;
      }
      if (changed) {
        activityKey = activityVersion;
        if (v.stage === 'carry') activity.replaceChildren(carryWorkshop(v.warmStep));
        else if (v.stage === 'worked') activity.replaceChildren(workedExample(lesson, v.scaffold));
        else if (v.stage === 'done') {
          const outcome = v.attempts?.[lesson.id]?.[v.transferIndex] || v.currentOutcome;
          const result = el('p', 'f56-outcome', resultNames[outcome] + '.');
          activity.replaceChildren(result);
          if (v.practiceLinks?.length) {
            const links = el('ul', 'f56-extra');
            for (const item of v.practiceLinks) {
              const link = el('a', '', item.title);
              link.href = item.href;
              const entry = el('li'); entry.append(link); links.append(entry);
            }
            activity.append(links);
          }
        } else {
          const q = v.stage === 'transfer' ? lesson.transfer[v.transferIndex] : lesson[v.stage];
          activity.replaceChildren(v.corridor ? corridorQuestion(q, v) : questionForm(q, lesson.id === 'place-value' && v.stage === 'probe'));
        }
        if (lesson.id === 'fraction-add' && ['probe', 'worked'].includes(v.stage)) {
          const studio = el('a', 'button', 'Сложить половину и треть на полосках');
          studio.href = './fraction-studio.html';
          activity.append(studio);
        }
      }
      const field = byId('f56-answer');
      let exchange = byId('f56-exchange');
      const carryStep = lesson.id === 'decimal-ops' && v.stage === 'transfer' && !v.canNext ? v.carryStep : 0;
      if (carryStep && exchange?.dataset.step !== String(carryStep)) {
        const updated = decimalExchange(v.transferIndex, carryStep);
        updated.dataset.step = String(carryStep);
        if (exchange) exchange.replaceWith(updated);
        else activity.append(updated);
        if (moveFocus) updated.querySelector('button').focus();
      } else if (!carryStep && exchange) exchange.remove();
      if (field) {
        const draft = v.draft || '';
        if (field.value !== draft) field.value = draft;
        for (const option of activity.querySelectorAll('[data-digit]')) {
          option.setAttribute('aria-pressed', String(option.dataset.digit === draft));
          option.disabled = !!v.canNext;
        }
        field.readOnly = !!v.canNext;
        field.setAttribute('aria-invalid', String(v.feedback?.kind === 'incorrect' || v.feedback?.kind === 'empty'));
        if (v.feedback?.text) field.setAttribute('aria-describedby', 'f56-feedback');
        else field.removeAttribute('aria-describedby');
        field.form.querySelector('[type=submit]').hidden = !!v.canNext;
      }
      feedback.dataset.kind = v.feedback?.kind || '';
      feedback.textContent = [...new Set([v.refreshNotice, v.scaffold?.hint, v.corridor?.notice, v.feedback?.text].filter(Boolean))].join(' ');
      updateActions(v, lesson);
      const count = Object.values(v.statuses).filter(s => s === 'supported' || s === 'independent').length;
      byId('f56-family-note').textContent = 'Завершено ' + count + ' из ' + lessons.length + '. Результаты новых задач показаны в порядке решения.';
      byId('f56-storage').textContent = v.storageOK ? 'Место остановки и результаты сохраняются в этом браузере.' : 'Сейчас браузер не сохраняет результат. Можно продолжать заниматься до закрытия страницы.';
      byId('f56-app').hidden = false;
      byId('f56-tools').hidden = false;
      if (moveFocus && changed) {
        const target = newLesson ? byId('f56-lesson-title')
          : v.stage === 'carry' ? byId('f56-warmup').querySelector('button')
          : v.stage === 'worked' && v.scaffold && !v.scaffold.done ? byId('f56-micro-prompt')
          : v.corridor?.step === 'bounds' ? byId('f56-lower')
          : v.corridor?.step === 'outside' ? actions.querySelector('[data-action=reviseAnswer]')
          : v.corridor?.step === 'answer' && !v.canNext ? field : byId('f56-stage-title');
        target?.focus();
      }
    }

    function act(name, value) {
      const result = controller.act(name, value);
      if (result?.refreshed) {
        activityKey = '';
        render(true);
        return false;
      }
      return true;
    }
    root.addEventListener('click', event => {
      const zoom = event.target.closest('button[data-map-topic], button[data-map-action=overview]');
      if (zoom) {
        showPanel(zoom.dataset.mapTopic ? 'topic' : 'overview', zoom.dataset.mapTopic, true); return;
      }
      const clicked = event.target.closest('button[data-action]');
      if (!clicked || !clicked.dataset.action || ['answer', 'bounds'].includes(clicked.dataset.action)) return;
      if (clicked.dataset.lesson && ['overview', 'topic', 'skill'].includes(panel)) {
        showPanel('skill', clicked.dataset.lesson, true); return;
      }
      if (clicked.dataset.action === 'choose') showPanel('lesson', null, false);
      if (!act(clicked.dataset.action, clicked.dataset.value || clicked.dataset.lesson || clicked.dataset.targetLesson)) return;
      render(true);
      if (clicked.dataset.action === 'choose') {
        if (explicitLesson) {
          const current = new URL(window.location.href);
          current.searchParams.set('lesson', lessons[controller.view().lessonIndex].id);
          history.replaceState(history.state, '', current);
        }
        byId('f56-lesson-title').focus();
      }
    });
    root.addEventListener('submit', event => {
      if (event.target.matches('.f56-bounds-form')) {
        event.preventDefault();
        if (!act('bounds', currentBounds())) return;
        render(true);
        return;
      }
      if (!event.target.matches('.f56-question')) return;
      event.preventDefault();
      const before = activityKey;
      if (!act('answer', byId('f56-answer').value)) return;
      render(true);
      if (activityKey === before && controller.view().canNext) actions.querySelector('[data-action=next]')?.focus();
      else if (activityKey === before) (byId('f56-exchange')?.querySelector('button') || byId('f56-answer'))?.focus();
    });
    root.addEventListener('input', event => {
      if (event.target.id === 'f56-answer') {
        if (!act('draft', event.target.value)) return;
        for (const option of activity.querySelectorAll('[data-digit]')) option.setAttribute('aria-pressed', String(option.dataset.digit === event.target.value));
        const comparison = root.querySelector('.f56-comparison');
        if (comparison) {
          comparison.remove();
          activityKey = '';
          feedback.textContent = controller.view().feedback?.text || '';
        }
        event.target.setAttribute('aria-invalid', 'false');
      }
      else if (event.target.id === 'f56-lower' || event.target.id === 'f56-upper') act('boundsDraft', currentBounds());
    });
    render();
    showPanel('lesson', null, false);
    const fallback = byId('f56-fallback');
    if (fallback) fallback.hidden = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
