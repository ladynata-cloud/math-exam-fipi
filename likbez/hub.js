(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const filters = document.querySelector('.filters');
  const topics = [...document.querySelectorAll('.topics article')];
  const L = window.Likbez;
  let filter = 'all';
  filters.hidden = false;
  if (L.oge) {
    document.querySelector('.hero h1').textContent = 'Техника счёта ОГЭ';
    document.querySelector('.hero .eyebrow').textContent = 'Подготовка к экзамену';
    document.querySelector('[data-filter="school"]').hidden = true;
    document.querySelector('.more a[href="/foundations/"]').hidden = true;
  }
  if (L.source) {
    $('return').hidden = false;
    $('return').href = L.back().url;
    $('return').textContent = L.back().label;
  }
  for (const link of document.querySelectorAll('.links a,#start,#full,#last')) {
    link.href = L.link(link.href);
  }

  function render() {
    const {skills,lastRentgen:last} = L.read();
    const result = !!last || Object.keys(skills).length > 0;
    $('score').textContent = last ? 'Рентген счёта · ' + last.score + ' из 8' : 'Мой результат';
    $('latest').textContent = result ? 'Тем для повторения · ' +
      Object.values(skills).filter(s => ['gap','practicing'].includes(s.status)).length : 'Пока нет проверок';
    $('report').hidden = $('passport').hidden = !result;
    $('last').hidden = !last?.responses;
    document.querySelector('.summary').hidden = !result;
    for (const preset of document.querySelectorAll('[data-exam]')) preset.hidden = filter === 'school';
    let shown = 0;
    for (const topic of topics) {
      const states = topic.dataset.skills.split(' ').map(k => skills[k]?.status);
      const state = ['gap','practicing','mastered','checked'].find(v => states.includes(v));
      const badge = topic.querySelector('small');
      badge.textContent = L.statuses[state] || '';
      badge.dataset.state = state || '';
      const review = state === 'gap' || state === 'practicing';
      topic.hidden = filter === 'review' ? !review : filter !== 'all' && !topic.dataset.groups.split(' ').includes(filter);
      if (!topic.hidden) shown++;
    }
    $('empty').hidden = !!shown;
    const list = $('passport').querySelector('ul');
    list.replaceChildren();
    for (const [id, label] of Object.entries(L.labels)) {
      const skill = skills[id];
      if (!skill) continue;
      const row = document.createElement('li');
      const status = document.createElement('b');
      status.textContent = L.statuses[skill.status];
      status.dataset.state = skill.status;
      row.append(label + ' ', status);
      list.append(row);
    }
  }
  filters.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    filter = button.dataset.filter;
    for (const el of filters.children) el.setAttribute('aria-pressed', el === button);
    render();
  };
  const inline = $('inline');
  $('start').onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || L.lesson) return;
    event.preventDefault();
    inline.hidden = false;
    let frame = inline.querySelector('iframe');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = 'Рентген счёта';
      frame.src = $('start').href + '&embed=1';
      inline.append(frame);
    }
    inline.scrollIntoView({block:'start'});
    frame.focus({preventScroll:true});
  };
  $('fold').onclick = () => {
    inline.hidden = true;
    $('start').focus();
  };
  window.addEventListener('message', event => {
    const frame = inline.querySelector('iframe');
    if (!frame || event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type === 'likbez-height' && Number.isFinite(event.data.height)) {
      frame.style.height = Math.max(350, Math.min(4600, event.data.height)) + 'px';
    }
  });
  $('copy').onclick = () => {
    const summary = [...$('passport').querySelectorAll('li')].map(li => li.textContent);
    L.copy(['MathExam · Паспорт навыков', $('score').textContent, ...summary].join('\n'), $('notice'));
  };
  $('reset').onclick = () => {
    if (!confirm('Удалить результаты проверки и тренировок по счёту из этого браузера?')) return;
    if (!L.reset()) { $('notice').textContent = 'Браузер не разрешил удалить результаты.'; return; }
    inline.querySelector('iframe')?.remove();
    inline.hidden = true;
    $('notice').textContent = '';
    filters.firstElementChild.click();
    $('start').focus();
  };
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', render);
  render();
})();
