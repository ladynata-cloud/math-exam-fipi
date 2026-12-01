(async function () {
  'use strict';
  const grade = new URLSearchParams(location.search).get('grade');
  if (!['10', '11'].includes(grade)) return;
  const topics = document.getElementById('topics');
  const bookId = grade === '10' ? 34 : 13;
  const bookYear = grade === '10' ? 2011 : 2012;
  const title = 'Нелин и Лазарев · ' + grade + ' класс';
  document.title = title + ' | MathExam';
  document.getElementById('heading').textContent = title;
  const edition = document.getElementById('edition');
  edition.href = '../#book/source-' + bookId;
  edition.hidden = false;
  const subject = grade === '10' ? 'Функции, уравнения и тригонометрия.' : 'Производная и интеграл.';
  document.getElementById('intro').textContent = subject + ' Первое полугодие MathExam по изданию ' + bookYear + ' года. В каждом из первых 16 параграфов разбираем один приём и применяем его в авторской задаче.';
  function make(tag, text) {
    const node = document.createElement(tag);
    if (text) {
      // Display ordinary numeric fractions as typeset fractions. Inputs also accept a/b.
      for (const piece of text.split(/(\d+\/\d+)/u)) {
        if (!/^\d+\/\d+$/.test(piece)) { node.append(piece); continue; }
        const [numerator, denominator] = piece.split('/');
        const math = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'math');
        const frac = document.createElementNS(math.namespaceURI, 'mfrac');
        for (const value of [numerator, denominator]) {
          const n = document.createElementNS(math.namespaceURI, 'mn'); n.textContent = value; frac.append(n);
        }
        math.append(frac); node.append(math);
      }
    }
    return node;
  }
  function questionForm(question, id) {
    const form = make('form');
    const label = make('label', question.prompt);
    const input = make('input');
    input.id = id; input.required = true; input.maxLength = 70; input.autocomplete = 'off';
    label.htmlFor = id;
    const button = make('button', 'Проверить');
    const row = make('div'); row.className = 'actions'; row.append(input,button);
    const hint = make('details'); hint.className = 'hint';
    hint.append(make('summary','Подсказка'),make('p',question.hint));
    const feedback = make('p'); feedback.className = 'feedback'; feedback.setAttribute('role','status');
    form.append(label,row,hint,feedback);
    const key = 'mathexam.nelin.v1.' + grade + '.' + id;
    function showCorrect() {
      feedback.replaceChildren(make('span','Верно. ' + (question.solution || 'Переходи к самостоятельной задаче.')));
      input.setAttribute('aria-invalid','false');
    }
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null && PetersonMath.equal(saved,question.answer)) { input.value=saved; showCorrect(); }
    } catch { /* Interactive checks also work with browser storage disabled. */ }
    input.addEventListener('input', () => { feedback.textContent=''; input.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!PetersonMath.equal(input.value,question.answer)) {
        feedback.replaceChildren(make('span', PetersonMath.parse(input.value) ? question.hint : 'Запиши число, десятичную дробь или дробь в виде a/b.'));
        input.setAttribute('aria-invalid','true');
        return;
      }
      showCorrect();
      try { localStorage.setItem(key,input.value.trim()); } catch { /* Device storage is optional. */ }
    });
    return form;
  }
  function render(lessons) {
    topics.replaceChildren();
    for (const lesson of lessons) {
      const unit = make('details'); unit.id='unit-'+lesson.section;
      unit.append(make('summary','§ '+lesson.section+' · '+lesson.title));
      const ref = make('p','Учебник '+bookYear+' года · с. '+lesson.page); ref.className='ref';
      unit.append(ref, make('h2','Разобранный пример'), make('p',lesson.example));
      lesson.questions.forEach((q,i) => {
        const step=make('section'); step.append(make('h2',i?'Самостоятельно':'Первый шаг'),questionForm(q,unit.id+'-'+i));unit.append(step);
      });
      topics.append(unit);
    }
    function reveal() {
      const target=document.getElementById(location.hash.slice(1));
      if (target?.tagName==='DETAILS' && topics.contains(target)) { target.open=true; target.scrollIntoView(); }
    }
    reveal(); window.addEventListener('hashchange',reveal);
    const general = make('a','Другие темы '+grade+' класса');general.href='../#course/'+grade;topics.append(general);
  }
  async function load() {
    topics.textContent='Загружаем темы…';
    try {
      const response=await fetch('grade-'+grade+'.json');
      if (!response.ok) throw Error('Course unavailable');
      render(await response.json());
    } catch {
      const retry=make('button','Попробовать ещё раз');retry.addEventListener('click',load,{once:true});
      topics.replaceChildren(make('p','Не удалось загрузить темы.'),retry);
    }
  }
  await load();
})();
