// Use the current tasks, including the current order of the explanation choices.
// No attempt data (answers, names, timer or review code) enters the paper model.
(() => {
  'use strict';

  const ru = {
    course: 'Подготовка к МЦКО · 7 класс · Базовый уровень',
    variant: ({seed}) => `Вариант №${seed}`,
    sheet: ({page}) => `Лист ${page} из 2`,
    section: 'Математика · Часть 1',
    directions: '10 заданий · 45 минут. Запиши ответы. В № 5, 8 и 9 обведи номер объяснения.',
    pupil: 'Имя и фамилия', date: 'Дата', answer: 'Ответ', unsure: 'Сомневаюсь',
    graphLetters: ['А', 'Б', 'В'],
    qr: 'Открыть этот же вариант на сайте', qrLabel: 'QR-код варианта для ученика',
    key: 'Ключ для учителя', check: 'Ответы и ход решения',
    choice: ({number}) => `Объяснение ${number}`,
    scoring: 'Дайте по одному баллу за каждый верный ответ. Отдельно отметьте, где ученик сомневался или ошибся в объяснении. Эти задания стоит разобрать вместе.',
    author: 'Авторская работа MathExam'
  };

  const text = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  function question(task, t) {
    const {id, anchor, type, promptHtml, extraHtml} = task;
    const choices = anchor ? `<div class="p-choices">
      <strong>${text(anchor.question)}</strong>
      ${anchor.options.map((label, i) => `<div><b>${i + 1}</b> ${text(label)}</div>`).join('')}
    </div>` : '';
    const fields = type === 'matching' ?
      t.graphLetters.map(letter => `<b>${text(letter)}</b><i></i>`).join('') : '<i></i>';

    return `<div class="p-task p-task-${id}">
      <b class="p-num">${id}</b>
      <div class="p-problem">
        <div class="p-prompt">${promptHtml}</div>
        ${extraHtml}
        ${choices}
        <div class="p-answer">${text(t.answer)}${fields}<span>${text(t.unsure)}</span></div>
      </div>
    </div>`;
  }

  function result(task, t) {
    const {id, shortName, answer, anchor, displayAnswer, type, solution} = task;
    const choice = anchor ? `<div class="p-reason"><b>${text(t.choice({number: anchor.correctIdx + 1}))}</b>
      · ${text(anchor.options[anchor.correctIdx])}</div>` : '';
    return `<div class="p-task">
      <b class="p-num">${id}</b>
      <div class="p-value">${text(shortName)}<strong>${text(type === 'matching' ? answer : displayAnswer)}</strong></div>
      <div>${solution}${choice}</div>
    </div>`;
  }

  function render({seed, tasks, studentUrl, mode = 'student', labels = {}}) {
    const t = {...ru, ...labels};
    const variant = text(t.variant({seed}));
    const footer = label => `<div class="p-foot">
      <span>${text(t.author)} · mathexam.space</span><span>${variant} · ${text(label)}</span>
    </div>`;
    const title = label => `<div class="p-title"><b>∑ MathExam</b>
      <span>${text(t.course)}</span></div>
      <div class="p-heading">${text(label)} <b>${variant}</b></div>`;
    let paper = '';
    if (mode !== 'key') {
      const qr = window.QR.svg(window.QR.encode(studentUrl), {label: t.qrLabel});
      paper = `<div class="p-sheet">
        <div class="p-head">
          <div>${title(t.section)}<div class="p-guide">${text(t.directions)}</div></div>
          <a class="p-qr" href="${text(studentUrl)}">${text(t.qr)}${qr}</a>
        </div>
        <div class="p-name">${text(t.pupil)}<i></i>${text(t.date)}<i></i></div>
        ${tasks.slice(0,6).map(task => question(task, t)).join('')}
        ${footer(t.sheet({page: 1}))}
      </div>
      <div class="p-sheet">
        <div class="p-line"><b>∑ MathExam</b>${text(t.section)}<b>${variant}</b></div>
        ${tasks.slice(6).map(task => question(task, t)).join('')}
        ${footer(t.sheet({page: 2}))}
      </div>`;
    }
    if (mode === 'both' || mode === 'key') {
      paper += `<div class="p-sheet p-key">
        <div class="p-head">${title(t.key)}</div>
        <div class="p-guide">${text(t.scoring)}</div>
        ${tasks.map(task => result(task, t)).join('')}
        ${footer(t.check)}
      </div>`;
    }
    return paper;
  }

  window.Mcko7Print = {render};
})();
