/* Optional, in-place practice launcher. The exam and book routes work without it. */
(function () {
  'use strict';
  const api = window.MathExamScene;
  const entry = document.querySelector('[data-mx-exam]');
  if (!entry || !api || typeof HTMLDialogElement === 'undefined') return;
  const classes = {
    oge: ['ОГЭ', 'scale', 'rhombus'],
    base: ['ЕГЭ база', 'fraction', 'scale'],
    profile: ['ЕГЭ профиль', 'denominator', 'param', 'witness']
  };
  const topics = {
    scale: ['Не понимаю шкалу графика', 'Посмотрим, сколько стоит одно деление.'],
    rhombus: ['Не знаю, как опровергнуть утверждение', 'Подвигаем вершину и проверим, что изменилось.'],
    fraction: ['Застреваю на дроби перед иксом', 'Проверим, на каком шаге остановилось решение.'],
    denominator: ['Теряю корни в уравнении', 'Проверим, что меняет знаменатель.'],
    param: ['Не понимаю, где меняется число корней', 'Сделаем прогноз и проверим его графиком.'],
    witness: ['Не знаю, с чего начать доказательство', 'Проверим, можно ли подобрать контрпример.']
  };
  const number = {oge:['11','19'], base:['17','7'], profile:['13','18','19']};
  const linkFor = (exam,n) => {
    if (exam === 'oge') return '/oge/skills/?topic=n' + n;
    if (exam === 'base') return '/ege-baza/index.html#task?pos=' + n;
    return '/ege-profil/' + (n <= 12 || +n === 16 ? 'start' : 'part-two') + '/index.html#fipi/2027/' + n;
  };
  const url = path => (location.protocol === 'file:' || entry.dataset.mxPreview ? 'https://mathexam.space' : '') + path;
  const el = (tag, cls, label) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (label) n.textContent = label;
    return n;
  };
  const btn = (cls, label, action) => {
    const b = el('button', cls, label);
    b.type = 'button'; b.addEventListener('click', action);
    return b;
  };
  const exam = () => entry.dataset.mxExam;
  if (!Object.hasOwn(classes, exam())) return;
  const options = () => classes[exam()].slice(1);
  const prefix = 'mx-stuck-recent-v1-';
  const memory = {};
  const last = () => {
    try { return memory[exam()] || localStorage.getItem(prefix + exam()); }
    catch (_) { return memory[exam()]; }
  };
  const dialog = el('dialog','mx-lesson');
  const head = el('div','mx-lesson-head');
  const body = el('div','mx-lesson-body');
  const title = el('h2','mx-lesson-title');
  title.id = 'mx-lesson-title'; title.tabIndex = -1;
  const label = el('span','mx-lesson-label');
  const close = btn('mx-lesson-close','Закрыть',()=>dialog.close());
  const back = btn('mx-lesson-back','← Другой вопрос',menu);
  head.append(label,back,close);
  dialog.setAttribute('aria-labelledby',title.id);
  dialog.append(head,title,body);
  document.body.append(dialog);
  function focusTitle() {
    if (!dialog.open) dialog.showModal();
    title.focus({preventScroll:true}); dialog.scrollTop = 0;
  }
  function open(id) {
    if (!options().includes(id)) return;
    const n = number[exam()][options().indexOf(id)];
    memory[exam()] = id;
    try { localStorage.setItem(prefix+exam(), id); } catch (_) {}
    back.hidden = false; label.hidden = true;
    title.textContent = topics[id][0];
    const scene = el('div','mx-scene-root');
    const footer = el('div','mx-scene-footer');
    const link = el('a',null,classes[exam()][0]+' · К заданию №'+n+' →');
    link.href = url(linkFor(exam(),n));
    footer.append(link);
    body.replaceChildren(scene,footer);
    api.mount(scene,id);
    focusTitle();
  }
  function menu() {
    label.textContent = classes[exam()][0];
    back.hidden = true; label.hidden = false;
    title.textContent = 'Где я застрял?';
    body.replaceChildren();
    for (const id of options()) {
      const n = number[exam()][options().indexOf(id)];
      const b = btn('mx-topic',null,()=>open(id));
      const state = api.status(id);
      const cap = state.due ? 'Пора повторить' : state.complete ? 'К записям' : state.started ? 'Продолжить' : 'Попробовать';
      b.append(el('span','mx-topic-tag','№'+n+'  ·  '+cap),el('strong',null,topics[id][0]),el('span',null,topics[id][1]));
      body.append(b);
    }
    body.append(el('p','mx-lesson-note','Короткая тренировка. Результат не влияет на зачёт.'));
    focusTitle();
  }
  function update() {
    const id = last();
    const show = entry.querySelector('.mx-help-open') || btn('mx-help-open','Где я застрял?',menu);
    show.setAttribute('aria-haspopup','dialog');
    entry.replaceChildren(show);
    if (options().includes(id)) {
      const state = api.status(id);
      const verb = state.due ? 'Повторить' : state.complete ? 'К записям' : 'Продолжить';
      const n = number[exam()][options().indexOf(id)];
      const resume = btn('mx-help-resume',verb+' · №'+n,()=>open(id));
      resume.title = topics[id][0]; resume.setAttribute('aria-haspopup','dialog');
      entry.append(resume);
    }
  }
  dialog.addEventListener('close',()=>{ body.replaceChildren(); update(); if (!entry.contains(document.activeElement)) entry.firstElementChild.focus({preventScroll:true}); });
  entry.addEventListener('mx-exam-change', update);
  window.addEventListener('pageshow',update);
  update();
  if (entry.hasAttribute('data-mx-preview')) {
    window.MathExamPilot = {linkFor, open, menu};
  }
})();
