import {catalog, practiceCards, sheets} from './catalog.js';

const paragraphs = lines => lines.map(s => `<p>${s}</p>`).join('');

// Build a clean condition from the lesson data. Never copy the learner's draft or the open hints.
function exercise(n,sheet,index,card,data,solutions,url) {
  const key = card.stage === 'solve' ? 'independent' : 'transfer';
  const fresh = card.stage === 'challenge';
  const task = fresh ? data : data.lesson[key];
  const drawing = fresh ? task.diagram?.(solutions) : data.diagram?.(key,solutions);
  const picture = drawing ? `<div class="at-pad pw-pad">${drawing}</div>` : '';
  const statement = `<div>${paragraphs(task.problem)}</div>`;
  const geometry = n === 14 || n === 17;
  const method = catalog[n].topics.find(([id]) => id === card.method);
  const pageBreak = solutions ? index > 0 : index === 3;
  const pageTop = pageBreak ? `<p class="pw-sheet-repeat">MathExam · № ${n} · Лист ${sheet} · ${solutions ? 'Разборы' : 'Условия'}</p>` : '';
  return `<article class="pw-problem${pageBreak ? ' pw-new-page' : ''}">
    ${pageTop}
    <h3>${solutions ? '<span>'+(index+1)+'</span> '+(fresh ? task.title : method[1]) : 'Задача '+(index+1)}</h3>
    <div class="pw-given${drawing ? ' pw-with-picture' : ''}${geometry ? ' pw-geometry' : ''}">
      ${geometry ? picture + statement : statement + picture}
    </div>
    ${solutions ? `<div class="pw-sample">
      <h4>Один из способов решения</h4>
      ${paragraphs(task.solution)}
      <h4>Проверка доказательства</h4>
      <ul>${task.checklist.map(c=>`<li>${c}</li>`).join('')}</ul>
    </div>` : '<div class="pw-writing">Первый ход</div>'}
    <a class="pw-online" data-practice href="${url(n,'mix',{card:card.card})}">
      Открыть задачу ${index+1} с проверкой ответа →
    </a>
  </article>`;
}

export function makeSheet(n,sheet,items,url) {
  const root = document.createElement('div');
  root.className = 'pw-paper';
  const {title,stage} = sheets.find(item => item.sheet === sheet);
  const group = catalog[n];
  const cards = practiceCards(n).filter(c => c.stage === stage);
  root.innerHTML = `<header class="pw-head">
      <a data-practice href="${url(n,'topics')}">← Все темы № ${n}</a>
      <span><span class="pw-exam">Профильный ЕГЭ · </span>Авторские задачи</span>
    </header>
    <div class="pw-sheet-tools">
      <div role="group" aria-label="Содержание листа">
        <button type="button">Условия</button>
        <button type="button">Разборы</button>
      </div>
      <button class="pw-primary" type="button"></button>
    </div>
    <div class="pw-sheet-content"></div>
    <nav class="pw-sheet-links">
      ${sheets.filter(item => item.sheet !== sheet).map(item =>
        `<a data-practice href="${url(n,'sheet',{sheet:item.sheet})}">К листу ${item.sheet} →</a>`).join('')}
      <a data-practice href="${url(n,'topics')}">Вернуться к темам</a>
    </nav>`;
  const buttons = root.querySelectorAll('[role=group] button');
  const print = root.querySelector('.pw-primary');
  const content = root.querySelector('.pw-sheet-content');
  function display(solutions) {
    buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === Number(solutions))));
    print.textContent = solutions ? 'Печатать разборы' : 'Печатать условия';
    root.classList.toggle('pw-answers',solutions);
    content.innerHTML = `<p class="pw-paper-label">MathExam · Профильный ЕГЭ · № ${n} · Лист ${sheet}</p>
      <h2 tabindex="-1">${solutions ? 'Разборы' : title} · ${group.name}</h2>
      <p>${solutions ? 'Сверь объяснения и вычисления. Другой обоснованный способ тоже подходит.' :
        'Решай в тетради. Обоснуй ответ в каждом пункте. Если считаешь случай невозможным, докажи это.'}</p>
      ${cards.map((card,idx) => {
        const data = items[group.topics.findIndex(([id]) => id === card.method)];
        return exercise(n,sheet,idx,card,data,solutions,url);
      }).join('')}
      ${solutions ? '' : `<section class="pw-reflection">
        <h3>Перед сдачей работы</h3>
        <p>Выбери один трудный переход в своём решении. Объясни его так, чтобы одноклассник смог восстановить следующий шаг.</p>
        <div class="pw-writing">Я заметил в условии</div>
        <div class="pw-writing">Из этого следует</div>
        <div class="pw-writing">Проверю себя так</div>
      </section>`}`;
  }
  buttons.forEach((b,i) => b.addEventListener('click', () => display(i===1)));
  print.addEventListener('click', () => window.print());
  return () => {
    // A shared link always brings up a pupil's copy, including after visiting the answer key.
    display(false);
    return root;
  };
}
