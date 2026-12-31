// A book problem stays in the DOM, including unfinished working, while the
// pupil practises. A wrong final answer is not by itself a diagnosis.
import {parse} from './oge-answer.js';
import {drills} from './oge-drills.js';
import {bookSkills, extraDrills, bookVariant} from './oge-book-skills.js';
import {completeBookSeries, persistent} from './ogeLikbezBridge.js';

function el(tag, text, cls) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}
function button(text, action, cls) {
  const b = el('button', text, cls);
  b.type = 'button';
  b.onclick = action;
  return b;
}

export function openDrill(dialog, topic, slot, original, trigger) {
  const id = bookSkills[topic][slot];
  const drill = drills[id] || extraDrills[id];
  const title = el('h2', drill.title);
  title.id = 'drill-name';
  const counter = el('div', '', 'badge');
  const meter = el('progress');
  meter.max = 4;
  meter.setAttribute('aria-label', 'Верно подряд без подсказок');
  const content = el('div');
  const close = button('← К своей задаче', () => dialog.close());
  close.dataset.close = '';
  dialog.dataset.trap = id;
  dialog.replaceChildren(counter, meter, title, content, close);
  let streak = 0, index = 0;
  const leave = () => {
    if (dialog.open) dialog.close();
  };
  window.addEventListener('popstate', leave);
  const restore = () => {
    window.removeEventListener('popstate', leave);
    if (original.getClientRects().length && trigger.isConnected) {
      original.focus();
      original.select();
    }
  };
  dialog.onclose = restore;
  function updateProgress() {
    counter.textContent = 'Техника ОГЭ · ' + streak + ' из 4 подряд';
    meter.value = streak;
  }
  function draw() {
    const q = drill.make(bookVariant(topic,slot,index++));
    let assisted = false, finished = false;
    const prompt = el('p', q.prompt, 'example');
    prompt.id = 'drill-question';
    const form = el('form');
    const feedback = el('p');
    feedback.setAttribute('role','status');
    const note = el('p','Реши четыре примера подряд без подсказок. Вернуться можно в любой момент.','secondary');
    const actions = el('div', '', 'actions');
    const help = button('Подсказка', () => interrupt());
    let input;
    function interrupt(mistake) {
      assisted = true;
      streak = 0;
      updateProgress();
      feedback.textContent = (mistake ? 'Проверь свой ответ. ' : '') + q.hint;
      help.disabled = true;
      feedback.scrollIntoView({block:'nearest'});
    }
    function submit(raw) {
      if (finished || !dialog.open) return;
      const correct = parse(q, raw);
      if (correct === null) {
        feedback.textContent = 'Проверь формат записи. ' + format;
        input?.focus();
        return;
      }
      if (!correct) {
        interrupt(true);
        input?.select();
        return;
      }
      finished = true;
      if (!assisted) streak++;
      updateProgress();
      const answer = q.choices ? q.choices[Number(raw)-1] : raw;
      const result = el('p','Верно · ' + answer,'good');
      if (streak < 4) {
        const next = button('Следующий пример →', draw, 'primary');
        next.dataset.next = '';
        content.replaceChildren(prompt, result);
        if (assisted) content.append(el('p','Ты разобрался. Начни серию без помощи со следующего примера.','secondary'));
        content.append(next);
        next.focus();
      } else {
        completeBookSeries(topic,slot,streak);
        const back = button('Вернуться к своему ответу →',leave,'primary');
        back.dataset.return = '';
        content.replaceChildren(result,el('p','Четыре верных ответа подряд. Проверь теперь своё решение в книге.','example'));
        if (!persistent()) content.append(el('p','Результат серии доступен только в этой вкладке.','secondary'));
        close.hidden = true;
        trigger.textContent = '✓ Серия пройдена · потренироваться ещё';
        content.append(back);
        back.focus();
      }
    }
    const expected = String(q.answer);
    const format = expected.includes('/') ? 'Запиши дробь через /.' :
      expected.includes(';') ? 'Раздели числа точкой с запятой.' : 'Введи число, например 2,5.';
    if (q.choices) {
      q.choices.forEach((option,i) => {
        const choice = button(option, () => submit(String(i+1)));
        choice.dataset.choice = String(i+1);
        form.append(choice);
      });
    } else {
      input = el('input');
      input.setAttribute('aria-labelledby','drill-question');
      input.autocomplete = 'off';
      input.maxLength = 32;
      input.inputMode = /[;/]/.test(expected) ? 'text' : 'decimal';
      input.placeholder = expected.includes('/') ? 'a/b' : expected.includes(';') ? 'a;b' : 'Ответ';
      const row = el('div','','row');
      const sign = button('−', () => {
        input.value = /^[-−]/.test(input.value) ? input.value.slice(1) : '-' + input.value;
        input.focus();
      });
      sign.setAttribute('aria-label','Изменить знак');
      row.append(input,sign);
      form.append(row);
      const go = el('button','Проверить','primary');
      go.type = 'submit';
      actions.append(go);
    }
    form.onsubmit = event => {event.preventDefault(); if (input) submit(input.value);};
    actions.append(help);
    form.append(actions,feedback);
    content.replaceChildren(note,prompt,form);
    close.hidden = false;
    updateProgress();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    (input || form.querySelector('button')).focus({preventScroll:true});
  }
  draw();
}
