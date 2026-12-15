/* Author's desk. Reuse the same exercise and checks in the downloaded page.
   The author edits a text node, never program code. No third-party scripts. */
(() => {
  'use strict';
  function practice(root) {
    const exercises = [
      ['12,46',125], ['12,44',124], ['12,45',125], ['9,95',100]
    ];
    const get = id => root.querySelector('#hint-' + id);
    const input = get('value'), output = get('result'), help = get('preview');
    const next = get('next');
    let index = 0;

    function show(open) {
      help.hidden = !open;
      get('show').setAttribute('aria-expanded', String(open));
      get('show').textContent = open ? 'Скрыть подсказку' : 'Подсказка';
    }

    function check(event) {
      event.preventDefault();
      const raw = input.value.trim();
      const digits = /^(\d{1,12})(?:[,.](\d{1,10}))?$/.exec(raw);
      if (!digits) {
        output.textContent = raw ? 'Запиши число. Дробную часть можно отделить запятой.' : 'Запиши свой ответ.';
        next.hidden = true;
        return;
      }
      const [given, tenths] = exercises[index];
      const tail = digits[2] || '';
      const correct = BigInt(digits[1] + tail) * 10n === BigInt(tenths) * 10n ** BigInt(tail.length);
      next.hidden = !correct;
      if (correct) {
        output.textContent = 'Верно. До десятых получается ' + Math.floor(tenths / 10) + ',' + tenths % 10 + '.';
        next.textContent = index + 1 === exercises.length ? 'Ещё раз с начала' : 'Следующий пример →';
      } else if (digits[1] + ',' + tail === given) {
        output.textContent = 'Ты записал исходное число. Сколько цифр нужно оставить после запятой?';
      } else if (index === 3 && /^9[,.](?:9|10)$/.test(raw)) {
        output.textContent = 'К девяти десятым прибавляется ещё одна десятая. Сколько целых в десяти десятых?';
      } else if (index === 2 && /^12[,.]4$/.test(raw)) {
        output.textContent = 'В разряде сотых ровно 5. Что делают с цифрой десятых в этом случае?';
      } else {
        output.textContent = 'Пока не совпало. Проверь, как цифра сотых влияет на десятые.';
      }
    }
    root.querySelector('form').addEventListener('submit', check);
    get('show').addEventListener('click', () => show(help.hidden));
    input.addEventListener('input', () => { output.textContent = ''; next.hidden = true; });
    next.addEventListener('click', () => {
      if (next.hidden) return;
      index = (index + 1) % exercises.length;
      get('number').textContent = exercises[index][0];
      input.value = '';
      output.textContent = '';
      show(false);
      next.hidden = true;
      input.focus();
    });
    show(!help.hidden);
  }

  const lab = document.querySelector('#hint-lab');
  if (!lab) return;
  const card = lab.querySelector('.hint-pupil');
  const source = card.cloneNode(true);
  const byId = id => document.getElementById('hint-' + id);
  const field = byId('text');
  const initial = field.value;
  function revise() {
    const value = field.value.trim();
    byId('preview').textContent = value || 'Введите вопрос в мастерской.';
    const reveals = /(?:^|[^\d])(?:12[,.][45]0*|10[,.]0+)(?:[^\d]|$)/.test(value);
    byId('note').textContent = !value ? 'Напишите вопрос для ученика.' :
      reveals ? 'В тексте есть ответ к одному из примеров. Попробуйте заменить его вопросом.' : '';
    byId('save').disabled = !value || reveals;
  }
  field.addEventListener('input', revise);
  byId('default').addEventListener('click', () => { field.value = initial; revise(); field.focus(); });
  byId('save').addEventListener('click', () => {
    revise();
    if (byId('save').disabled) return;
    const exercise = source.cloneNode(true);
    exercise.querySelector('#hint-value').removeAttribute('value');
    exercise.querySelector('.hint-label').textContent = 'Округление · 4 примера';
    const tip = exercise.querySelector('#hint-preview');
    tip.textContent = field.value.trim();
    tip.hidden = true;
    const lesson = '<!doctype html><html lang="ru"><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Округление до десятых · MathExam</title><style>' +
      'body{color:#14373b;background:#f8f8f3;margin:0;font:18px/1.5 system-ui,sans-serif}' +
      'main{max-width:32rem;margin:5vh auto;padding:1.2rem;background:white;overflow-wrap:anywhere}' +
      'h1{font:700 1.8rem/1.2 Georgia,serif}label{display:block;margin:1rem 0}' +
      'input,button{font:inherit;padding:.5rem;border:1px solid #2f6761;border-radius:.5rem;max-width:100%;box-sizing:border-box}' +
      'input{width:8rem}button{background:#00685b;color:white;cursor:pointer}' +
      ':focus-visible{outline:3px solid #a94e20;outline-offset:2px}.hint-input{display:flex;flex-wrap:wrap;gap:.5rem}' +
      '#hint-preview{padding:1rem;background:#edf6f0}#hint-next{margin-top:1rem}' +
      '</style><body><main><h1>Округление до десятых</h1>' + exercise.outerHTML +
      '<p><small>На основе мастерской MathExam · mathexam.space</small></p></main>' +
      '<script>(' + practice.toString() + ')(document);<\/script></body></html>';
    const url = URL.createObjectURL(new Blob([lesson], {type:'text/html;charset=utf-8'}));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'okruglenie-mathexam.html';
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    byId('note').textContent = 'Файл подготовлен. Откройте его и проверьте неверный, пустой и верный ответы.';
  });
  practice(card);
  revise();
  lab.hidden = false;
  document.querySelector('.author-start a[href="#hint-lab"]').hidden = false;
  if (location.hash === '#hint-lab') lab.scrollIntoView({block:'start'});
})();
