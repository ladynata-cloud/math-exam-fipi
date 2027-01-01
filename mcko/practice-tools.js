// Review uses only previously checked exercises and never writes to the original attempt.
'use strict';
const MckoPracticeTools = (() => {
  const labels = {
    review: 'Отработать тему', retry: ({topic}) => 'Повторение · '+topic,
    back: '← Вернуться к работе', repeatNote: 'Результат повторения не меняет основную работу.',
    print: 'Печать / PDF', heading: 'Материалы для печати',
    instructions: 'Выбери комплект. Для сохранения в PDF укажи формат A4 и отключи колонтитулы.',
    student: 'Задания с QR-кодом', key: 'Ключ для учителя', both: 'Задания и ключ', close: 'Закрыть',
    headingPaper: ({id}) => '∑ MathExam · Подготовка к МЦКО · Вариант '+id,
    name: 'Имя и фамилия', date: 'Дата', answer: 'Ответ',
    qr: 'Открыть эту работу на MathExam', first: 'Первый шаг'
  };

  // These templates have just one distinct answer in the existing catalogue.
  // Route them to an exercise on the same skill instead of repeating that answer.
  const routes = {
    average: '/trainers/tyurin-statistics/#lesson/113-10',
    data: '/trainers/tyurin-statistics/#lesson/113-10',
    chance: '/trainers/tyurin-statistics/#lesson/113-37',
    expectation: '/trainers/tyurin-statistics/#lesson/114-9',
    atLeast: '/trainers/tyurin-statistics/#lesson/113-32',
    derivative: '/trainers/ege-profile-derivative.html',
    log: '/trainers/logarithm-radar-basic.html',
    exponent: '/trainers/ege-profile-equations.html'
  };
  function reviewLink(task, work) {
    const url = routes[task.id] || '?work='+work+'&amp;topic='+task.id;
    return `<a class="repeat" href="${url}">${labels.review} · ${task.topic} →</a>`;
  }

  function exercises(task, links) {
    const result = [];
    // Prefer the same grade, then other grades using the exact same template.
    for (const link of links) {
      const candidate = MckoBank.build(link.dataset).find(item => item.id === task.id);
      if (!candidate || candidate.question === task.question && !candidate.figure) continue;
      if ([task,...result].some(item=>MckoBank.matches(MckoBank.show(item.answer),candidate.answer))) continue;
      result.push(candidate);
      if (result.length === 3) break;
    }
    return result;
  }

  // A separate print tree is built solely from the immutable work. Never clone the
  // student's live form, selections, disclosures, answers or saved browser data.
  function setupPrint({id, name, duration, tasks, figure}) {
    const sheet = document.createElement('div');
    sheet.id='practice-print';
    document.body.append(sheet);
    const dialog=document.createElement('dialog');
    dialog.id='print-options';
    dialog.setAttribute('aria-labelledby','print-heading');
    dialog.innerHTML=`<h2 id="print-heading">${labels.heading}</h2><p>${labels.instructions}</p>
      <form method="dialog">
        <button value="student">${labels.student}</button>
        <button value="key" class="quiet">${labels.key}</button>
        <button value="both" class="quiet">${labels.both}</button>
        <button value="cancel" class="quiet">${labels.close}</button>
      </form>`;
    document.body.append(dialog);
    const url='https://mathexam.space/mcko/?work='+encodeURIComponent(id);
    const heading=`<strong>${labels.headingPaper({id})}</strong><h2>${name}</h2>`;
    let mode='student';
    function prepare() {
      const qr = window.QR ? QR.svg(QR.encode(url),{label:labels.qr}) : '';
      const student = mode==='key' ? '' : `<section>
        <div class="print-top"><div>${heading}${duration}</div><a href="${url}">${qr}</a></div>
        <div class="print-name">${labels.name}<i></i>${labels.date}<i></i></div>
        ${tasks.map((task,i)=>`<div class="print-task">
          <b>${i+1}.</b><div>${task.question}${figure(task.figure)}
          <div class="print-answer">${labels.answer}<i></i></div></div></div>`).join('')}
      </section>`;
      const key = mode==='student' ? '' : `<section>
        ${heading}<h3>${labels.key}</h3>
        ${tasks.map((task,i)=>`<div class="print-task">
          <b>${i+1}.</b><div>${task.topic} · ${labels.first} — ${MckoBank.show(task.step)}</div>
          <strong>${labels.answer} — ${MckoBank.show(task.answer)}</strong></div>`).join('')}
      </section>`;
      sheet.innerHTML=student+key;
    }
    window.addEventListener('beforeprint',prepare);
    window.addEventListener('afterprint',()=>{
      mode='student';
      sheet.replaceChildren();
    });
    dialog.addEventListener('close',()=>{
      if (!['student','key','both'].includes(dialog.returnValue)) return;
      mode=dialog.returnValue;
      window.print();
    });
    return () => {
      dialog.returnValue='cancel';
      dialog.showModal();
    };
  }
  return {labels, reviewLink, exercises, setupPrint};
})();
