// One self-contained player for both the editor's preview and the student's HTML.
(() => {
  'use strict';

  function parseNumber(value) {
    if (typeof value !== 'string' || value.length > 128) return null;
    const s = value.trim().replace(/−/g, '-').replace(',', '.');
    const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
    if (fraction) {
      const d = BigInt(fraction[2]);
      return d === 0n ? null : { n: BigInt(fraction[1]), d };
    }
    if (!/^[+-]?(?:\d+|\d*\.\d+)$/.test(s)) return null;
    const [whole, digits = ''] = s.split('.');
    return { n: BigInt(whole + digits), d: 10n ** BigInt(digits.length) };
  }

  function equal(a, b) {
    const x = parseNumber(a), y = parseNumber(b);
    return !!(x && y && x.n * y.d === y.n * x.d);
  }

  function play() {
    const byId = id => document.getElementById(id);
    const { title, tasks } = JSON.parse(byId('math-exam-project').textContent);
    document.title = byId('title').textContent = title;
    const answer = byId('answer'), message = byId('message'), next = byId('next');
    let index = 0, independent = 0, hints = 0, missed;

    function startTask() {
      const task = tasks[index];
      missed = false;
      byId('step').textContent = 'Задание ' + (index + 1) + ' из ' + tasks.length;
      byId('progress').value = index / tasks.length;
      byId('question').textContent = task.question;
      answer.value = '';
      byId('hint').hidden = !task.hint;
      byId('hintText').hidden = true;
      byId('hintText').textContent = '';
      byId('result').hidden = next.hidden = true;
      byId('form').hidden = byId('question').hidden = false;
      message.textContent = '';
      byId('model').replaceChildren();
    }

    // Two rows start at the same point and have the same length.
    // Only draw proper fractions that can be represented in tenths.
    function compareParts(value) {
      const { n, d } = parseNumber(value);
      const tenths = n * 10n / d;
      if (tenths <= 0n || tenths >= 10n || tenths * d !== n * 10n) return;
      const parts = tenths === 5n ? 2 : tenths % 2n === 0n ? 5 : 10;
      if (parts === 10) return;
      for (const count of [parts, 10]) {
        const row = document.createElement('div');
        row.textContent = Number(tenths) * count / 10 + '/' + count;
        const strip = document.createElement('span');
        strip.style.setProperty('--part', (100 / count) + '%');
        strip.style.setProperty('--fill', (10 * Number(tenths)) + '%');
        row.append(strip);
        byId('model').append(row);
      }
    }

    byId('hint').onclick = () => {
      byId('hintText').textContent = tasks[index].hint;
      byId('hintText').hidden = false;
      byId('hint').hidden = true;
      answer.focus();
    };
    for (const key of document.querySelectorAll('[data-key]')) {
      key.onclick = () => {
        const token = key.dataset.key;
        if (token === '-') {
          const signed = /^[−+-]/.test(answer.value);
          answer.setRangeText(/^[−-]/.test(answer.value) ? '' : '−', 0, signed ? 1 : 0, 'preserve');
          if (answer.selectionStart === 0 && answer.value.startsWith('−')) answer.setSelectionRange(1, 1);
        } else {
          answer.setRangeText(token, answer.selectionStart, answer.selectionEnd, 'end');
        }
        answer.focus();
      };
    }

    // A sandboxed preview may run scripts but must never submit a form.
    answer.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        byId('check').click();
      }
    };
    byId('check').onclick = () => {
      const task = tasks[index], value = answer.value.trim();
      if (!parseNumber(value)) {
        if (value) missed = true;
        message.textContent = 'Введите число или дробь через /. На ноль делить нельзя.';
      } else if (!equal(value, task.answer)) {
        missed = true;
        message.textContent = (equal(value, task.wrong) && task.feedback) ||
          'Пока не сходится. Подставьте свой ответ в условие и проверьте вычисления.';
      } else {
        if (!byId('hintText').hidden) hints++;
        else if (!missed) independent++;
        byId('progress').value = (index + 1) / tasks.length;
        byId('form').hidden = true;
        message.textContent = '';
        const key = task.answer.trim();
        byId('correct').textContent = 'Верно! ' + value + (value === key ? '' : ' = ' + key);
        byId('explanation').textContent = task.explanation || '';
        compareParts(value);
        next.textContent = index + 1 === tasks.length ? 'Показать итог' : 'Дальше';
        byId('result').hidden = next.hidden = false;
        next.focus();
        return;
      }
      answer.focus();
      answer.select();
    };

    next.onclick = () => {
      if (++index < tasks.length) {
        startTask();
        byId('question').focus();
      } else {
        byId('step').textContent = 'Тренировка завершена';
        byId('question').hidden = next.hidden = true;
        byId('model').replaceChildren();
        byId('correct').textContent = 'Решено заданий: ' + tasks.length;
        byId('explanation').textContent = 'С первой попытки без подсказки: ' + independent +
          '\nПосле исправления без подсказки: ' + (tasks.length - independent - hints) +
          '\nС подсказкой: ' + hints;
        byId('again').hidden = false;
        byId('again').focus();
      }
    };
    byId('again').onclick = () => {
      index = independent = hints = 0;
      byId('again').hidden = true;
      startTask();
      byId('question').focus();
    };
    startTask();
  }

  function html(project) {
    const data = JSON.stringify(project).replace(/</g, '\\u003c');
    return `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Тренажёр</title>
<style>
*{box-sizing:border-box}
body{margin:0;background-color:#f8f8f3;background-image:linear-gradient(#00685b0c 1px,transparent 1px),linear-gradient(90deg,#00685b0c 1px,transparent 1px);background-size:20px 20px;color:#12343c;font:16px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}
main{width:min(92%,590px);margin:clamp(12px,5vw,64px) auto}
h1{font:700 clamp(19px,4.4vw,26px)/1.2 Georgia,serif;margin:0 0 15px}
article{border:1px solid #cddfd9;background:white;border-radius:16px;padding:clamp(11px,4.2vw,30px);box-shadow:0 6px 18px #12343c09}
#step{color:#00685b;text-transform:uppercase;letter-spacing:.08em;font-size:12px;font-weight:750}
progress{width:100%;height:6px;display:block;margin-top:7px;border:none;border-radius:6px;overflow:hidden;background:#e6f2ec;accent-color:#00685b}
progress::-webkit-progress-bar{background:#e6f2ec}
progress::-webkit-progress-value{background:#00685b}
h2{font:700 clamp(21px,5.6vw,30px)/1.3 Georgia,serif;white-space:pre-line;margin:18px 0}
label{font-size:14px;font-weight:650}
input,button{border:1px solid #adc9c0;border-radius:10px;font:inherit;color:inherit;min-height:44px}
input{width:100%;font-size:20px;padding:8px 12px;margin-top:5px}
input::placeholder{color:#5c7074;font-size:16px}
:focus-visible{outline:3px solid #b96720;outline-offset:2px}
button{font-weight:650;cursor:pointer;padding:6px 10px;background:white}
button:hover{background:#e6f2ec}
.keys{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:8px 0 12px}
[data-key]{width:44px;font-size:19px}
#hint{margin-left:auto;border-color:transparent;font-size:14px;color:#00685b;padding:6px 4px;text-decoration:underline;text-underline-offset:3px}
.primary{width:100%;background:#00685b;border-color:#00685b;color:white}
.primary:hover{background:#124941}
#message:not(:empty),#hintText,#result{padding:12px;margin:12px 0;border-radius:10px;white-space:pre-line}
#message{color:#843617;background:#fff2e9}
#hintText{background:#f6f5ec}
#result{background:#e6f2ec}
#correct{color:#00685b;font-size:18px}
#explanation:not(:empty){margin-top:7px}
#model div{display:grid;grid-template-columns:48px 1fr;align-items:center;font-variant-numeric:tabular-nums;margin-top:8px}
#model span{height:20px;border:1px solid #00685b;background:repeating-linear-gradient(to right,transparent 0 calc(var(--part) - 1px),#00685b calc(var(--part) - 1px) var(--part)),linear-gradient(to right,#56baa5 var(--fill),white var(--fill))}
@media(max-width:300px){[data-key]{width:40px}#hint{padding-inline:1px}}
</style>
<main>
<h1 id="title"></h1>
<article>
<div id="step"></div><progress id="progress" aria-labelledby="step"></progress>
<h2 id="question" tabindex="-1"></h2>
<div id="form">
<label for="answer">Ваш ответ</label>
<input id="answer" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="Число или дробь" aria-describedby="message hintText">
<div class="keys">
<button type="button" data-key="-" aria-label="Сменить знак">−</button>
<button type="button" data-key="/" aria-label="Черта дроби">/</button>
<button type="button" data-key="," aria-label="Запятая">,</button>
<button type="button" id="hint">Подсказка</button>
</div>
<div id="hintText" hidden></div>
<div id="message" role="status"></div>
<button class="primary" id="check" type="submit">Проверить</button>
</div>
<div id="result" role="status" hidden><strong id="correct"></strong><div id="model"></div><div id="explanation"></div></div>
<button class="primary" id="next" hidden></button>
<button class="primary" id="again" hidden>Ещё раз</button>
</article>
</main>
<script type="application/json" id="math-exam-project">${data}</script>
<script>
'use strict';
${parseNumber}
${equal}
(${play})();
</script>
</html>`;
  }

  window.MathExamPlayer = { html, parseNumber, equal };
})();
