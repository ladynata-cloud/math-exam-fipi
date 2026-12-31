/* Shared by the public catalog and the course. Only lesson IDs enter the URL. */
(function () {
  'use strict';
  const {routes, titles} = window.VPRExamData;
  const ru = {
    filters: ['Все задания', 'Часть 1', 'Часть 2'],
    follow: 'Выберите номер, чтобы открыть тренировку по теме. Условия авторские и могут отличаться от варианта в школе.',
    format: ({part, written}) => 'Часть ' + part + ' · ' + (written ? 'с решением' : 'краткий ответ'),
    copy: 'Скопировать ссылку', copied: 'Ссылка скопирована', fallback: 'Выдели и скопируй ссылку',
    done: 'Ответ уже найден', lesson: 'К теме', problem: 'Задание'
  };
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const path = (route, lesson, task) => '/trainers/vpr-math/index.html?' +
    new URLSearchParams({route, lesson, ...(task ? {task, mode:'learn'} : {})});
  function copyButton(url) {
    return '<span class="exam-copy"><button type="button" data-copy-vpr="' + escape(url) + '">' +
      ru.copy + '</button><span role="status"></span></span>';
  }
  async function copy(button) {
    const url = new URL(button.dataset.copyVpr, location.origin).href;
    const status = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = ru.copied;
    } catch {
      const field = document.createElement('input');
      field.value = url;
      field.readOnly = true;
      field.setAttribute('aria-label', ru.fallback);
      status.replaceChildren(ru.fallback,field);
      field.focus();
      field.select();
    }
  }
  function render(route, completed = () => false) {
    if (!Object.hasOwn(routes,route)) return '';
    const parts = ru.filters.map((label,i) =>
      '<button type="button" data-exam-part="'+i+'" aria-pressed="'+(i===0)+'">'+label+'</button>');
    const rows = routes[route].map(slot => {
      const links = slot.examples.map(([lesson,task]) => {
        const url = path(route,lesson,task);
        return '<div><a href="'+escape(url)+'">' + escape(titles[lesson]) +
          ' <small>'+(task ? ru.problem+' '+task.split('-').at(-1) : ru.lesson) +
          (task && completed(task) ? ' · ✓ '+ru.done : '')+'</small></a>'+copyButton(url)+'</div>';
      });
      return '<details data-vpr-part="'+slot.part+'"><summary><strong>№ '+slot.number+
        '</strong> <span>'+escape(slot.title)+' <small>'+ru.format(slot)+'</small></span></summary>'+
        links.join('')+'</details>';
    });
    return '<div class="exam-map"><p>'+ru.follow+'</p><div class="exam-filters" role="group" aria-label="Часть работы">'+
      parts.join('')+'</div><div class="exam-rows">'+rows.join('')+'</div></div>';
  }
  function catalog(route) {
    const host = document.querySelector('[data-vpr-map]');
    if (!host || !Object.hasOwn(routes,route)) return;
    let results;
    try {
      results = JSON.parse(localStorage.getItem('mathexam.vpr2027.offline.v1'))?.achievements;
    } catch { /* The catalog is also usable with storage disabled. */ }
    host.dataset.vprMap = route;
    host.innerHTML = render(route,id => results?.['solo:'+id] || results?.['learn:'+id]);
  }
  document.addEventListener('change',e => {
    if (e.target.matches('[data-vpr-level]')) catalog(e.target.value);
  });
  document.addEventListener('click',e => {
    const button = e.target.closest('[data-exam-part]');
    const share = e.target.closest('[data-copy-vpr]');
    if (share) copy(share);
    if (!button) return;
    const map = button.closest('.exam-map');
    for (const el of map.querySelectorAll('[data-exam-part]')) el.setAttribute('aria-pressed',el===button);
    const selected = button.dataset.examPart;
    for (const row of map.querySelectorAll('[data-vpr-part]')) {
      row.hidden = selected!=='0' && row.dataset.vprPart!==selected;
    }
  });
  const host = document.querySelector('[data-vpr-map]');
  if (host) catalog(document.querySelector('[data-vpr-level]')?.value || host.dataset.vprMap);
  window.VPRExamMap = {render,copyButton};
})();
