// A reminder for voluntary navigation only. An assigned URL, Back or
// Forward always opens the requested problem immediately.
(() => {
  'use strict';
  const notice = document.querySelector('.lab-review');
  if (!notice) return;
  const days = new Map([['later', 2], ['week', 7]]);
  const dates = new Map();
  const opened = new Set();
  const dateText = date => date.toLocaleDateString('ru-RU', {day:'numeric', month:'long', year:'numeric'}).replace(/\sг\.$/u, ' года');

  // The date comes from the lab's own successful numeric check. Reading a
  // lesson or opening the reminder never changes the record of an attempt.
  window.mxLabReview = time => {
    if (!Number.isSafeInteger(time) || time <= 0 || time > Date.now()) return;
    for (const [stage, offset] of days) {
      const date = new Date(time);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + offset);
      dates.set(stage, date);
    }
    notice.textContent = 'Повторите без образца ' + dateText(dates.get('later')) +
      ' и ' + dateText(dates.get('week')) + '.';
    notice.hidden = false;
  };

  function early(event, stage) {
    const due = dates.get(stage);
    if (!due || Date.now() >= due || opened.has(stage) || location.hash === '#' + stage) return;
    const dialog = document.createElement('dialog');
    if (!dialog.showModal) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dialog.className = 'lab-later';
    dialog.setAttribute('aria-labelledby', 'lab-later-title');
    dialog.innerHTML = '<h2 id="lab-later-title">Оставить задачу на потом?</h2>' +
      '<p></p><form method="dialog"><button autofocus class="primary" value="wait">Подожду</button>' +
      '<button value="open">Открыть сейчас</button></form>';
    dialog.querySelector('p').textContent = 'Попробуйте ' + dateText(due) +
      '. После перерыва легче проверить, сможете ли вы вспомнить ход решения без образца.';
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (dialog.returnValue === 'open') {
        opened.add(stage);
        location.hash = stage;
      }
    }, {once: true});
    document.body.append(dialog);
    dialog.showModal();
    return true;
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const trigger = event.target.closest('#tabs a, #tabs button, a#next');
    if (trigger) early(event, trigger.dataset.phase || trigger.hash?.slice(1));
  }, true);
  document.addEventListener('change', event => {
    const select = event.target;
    if (select.id === 'mode' && early(event, select.value)) {
      select.value = Array.from(select.options).some(o => '#' + o.value === location.hash)
        ? location.hash.slice(1) : 'lesson';
    }
  }, true);
})();
