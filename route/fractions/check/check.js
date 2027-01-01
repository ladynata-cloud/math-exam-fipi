(() => {
  'use strict';
  // Each pair shares the question. Switch only the sentence that changes the relationship.
  const stories = [
    {
      title: 'Кувшины',
      unit: 'л',
      a: '5/6',
      b: '2/9',
      start: 'В кувшине А было 5/6 л воды.',
      plus: 'Из кувшина Б в кувшин А перелили 2/9 л.',
      minus: 'Из кувшина А в кувшин Б перелили 2/9 л.',
      question: 'Сколько воды теперь в кувшине А?',
      explain: [
        'Вода поступила в А. К тому, что там было, прибавляем перелитую воду.',
        'Воду взяли из А. Из того, что там было, вычитаем перелитую воду.',
      ],
      oral: 'Покажи стрелкой, откуда и куда лили воду. Что на рисунке означает 5/6 л?',
    },
    {
      title: 'Рис',
      unit: 'кг',
      a: '1/3',
      b: '2/7',
      plus: 'Из банки А в банку Б пересыпали 2/7 кг риса.',
      minus: 'Из банки Б в банку А пересыпали 2/7 кг риса.',
      end: 'После этого в банке А оказалось 1/3 кг риса.',
      question: 'Сколько риса было в банке А сначала?',
      explain: [
        'Из А часть риса забрали. Чтобы узнать начальную массу, мысленно возвращаем эту порцию к остатку.',
        'В А добавили рис. Новая порция уже входит в 1/3 кг. Убираем её, чтобы узнать начальную массу.',
      ],
      oral: 'Когда в банке А была треть килограмма? Покажи, как вернуться к началу.',
    },
    {
      title: 'Шнуры',
      unit: 'м',
      a: '7/8',
      b: '1/6',
      start: 'У Ани шнур длиной 7/8 м, у Веры — 1/6 м.',
      plus: 'У Лены шнур такой же длины, как у Ани и Веры вместе.',
      minus: 'У Ани шнур такой же длины, как у Лены и Веры вместе.',
      question: 'Какой длины шнур у Лены?',
      explain: [
        'Шнур Лены равен по длине двум другим, сложенным конец к концу. Складываем обе длины.',
        'Шнур Ани равен по длине шнурам Лены и Веры вместе. Из 7/8 м убираем длину шнура Веры.',
      ],
      oral: 'Чей шнур можно заменить двумя другими, положенными встык? Где на рисунке длина Лены?',
    },
    {
      title: 'Сок',
      unit: 'л',
      a: '3/4',
      b: '2/5',
      start: 'В красной бутылке 3/4 л сока, в белой — 2/5 л.',
      plus: 'В красной и белой бутылках вместе столько же сока, сколько в синей.',
      minus: 'В синей и белой бутылках вместе столько же сока, сколько в красной.',
      question: 'Сколько сока в синей бутылке?',
      explain: [
        'Объём в синей бутылке равен сумме двух известных объёмов.',
        'Красная бутылка содержит столько, сколько синяя и белая вместе. Из 3/4 л вычитаем объём в белой бутылке.',
      ],
      oral: 'У какой бутылки объём сока равен сумме двух остальных? Как это проверить ответом?',
    },
    {
      title: 'Чай',
      unit: 'кг',
      a: '3/7',
      b: '1/4',
      start: 'В зелёном пакете 3/7 кг чая.',
      plus: 'В зелёном пакете на 1/4 кг меньше чая, чем в белом.',
      minus: 'В белом пакете на 1/4 кг меньше чая, чем в зелёном.',
      question: 'Сколько чая в белом пакете?',
      explain: [
        'Чая меньше в зелёном пакете. Белый содержит на 1/4 кг больше, поэтому к 3/7 кг прибавляем разницу.',
        'Чая меньше в белом пакете. Чтобы найти его массу, из массы чая в зелёном пакете вычитаем разницу.',
      ],
      oral: 'Где чая больше? Что обозначает 1/4 кг на рисунке из двух полосок?',
    },
    {
      title: 'Прогулка',
      unit: 'км',
      a: '2/5',
      b: '1/6',
      start: 'В субботу Миша прошёл 2/5 км.',
      plus: 'В воскресенье он прошёл на 1/6 км больше, чем в субботу.',
      minus: 'В субботу он прошёл на 1/6 км больше, чем в воскресенье.',
      question: 'Сколько километров Миша прошёл в воскресенье?',
      explain: [
        'Воскресный путь длиннее субботнего. Прибавляем к субботнему пути разницу.',
        'Субботний путь длиннее. Если от субботнего пути убрать разницу, получится воскресный.',
      ],
      oral: 'В какой день путь длиннее? В каком месте на схеме окажется разница путей?',
    },
    {
      title: 'Три пакета',
      a: '3/8',
      b: '1/6',
      unit: 'кг',
      start: 'Во втором пакете на 3/8 кг риса больше, чем в первом.',
      plus: 'В третьем пакете на 1/6 кг риса больше, чем во втором.',
      minus: 'Во втором пакете на 1/6 кг риса больше, чем в третьем.',
      question: 'На сколько килограммов риса в третьем пакете больше, чем в первом?',
      explain: [
        'От первого пакета ко второму прибавляется 3/8 кг, от второго к третьему ещё 1/6 кг. Разница равна сумме двух прибавок.',
        'Во втором пакете риса больше всего. От первого ко второму прибавляется 3/8 кг, от второго к третьему убавляется 1/6 кг. Разница равна 3/8 кг без 1/6 кг.',
      ],
      oral: 'Начерти три полоски от одной линии. Где на рисунке обе известные разницы и где та, которую нужно найти?',
    },
  ];
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  function makePair(s) {
    const [a, b] = s.a.split('/').map(Number);
    const [c, d] = s.b.split('/').map(Number);
    const common = (b / gcd(b, d)) * d;
    const left = a * (common / b),
      right = c * (common / d);
    return [s.plus, s.minus].map((middle, op) => {
      const sign = op ? '−' : '+';
      const count = op ? left - right : left + right;
      const k = gcd(count, common);
      const n = count / k,
        d = common / k;
      const reduced = k === 1 ? '' : ' = ' + n + '/' + d;
      return {
        title: s.title,
        unit: s.unit,
        story: [s.start, middle, s.end].filter(Boolean).join(' '),
        middle,
        question: s.question,
        n,
        d,
        oral: s.oral,
        why: s.explain[op],
        formula: `${s.a} ${sign} ${s.b} = ${left}/${common} ${sign} ${right}/${common} = ${count}/${common}${reduced} ${s.unit}`,
      };
    });
  }
  const bank = stories.map(makePair);
  const $ = (id) => document.getElementById(id);

  const rand = (n) => Math.floor(Math.random() * n);
  function shuffle(arr) {
    for (let j = arr.length - 1; j > 0; j--) {
      let k = rand(j + 1);
      [arr[k], arr[j]] = [arr[j], arr[k]];
    }
    return arr;
  }
  const patterns = Array.from({ length: 64 }, (_, i) =>
    Array.from({ length: 6 }, (_, j) => (i >> j) & 1),
  ).filter((p) => [2, 3, 4].includes(p.reduce((a, b) => a + b, 0)));
  if (typeof module === 'object' && module.exports) {
    module.exports = { bank, patterns, assess, generate };
    return;
  }
  const app = $('app');
  $('help').onclick = () => $('info').showModal();
  document.addEventListener('DOMContentLoaded', () => {
    const host = $('maxexam-public-assistant'),
      slot = document.querySelector('header [data-school-navigator]');
    if (!slot || !host?.shadowRoot || slot.contains(host)) return;
    const style = document.createElement('style');
    style.textContent =
      '.launcher{position:static;display:flex;min-height:44px;width:44px;height:44px;padding:6px;justify-content:center;border-radius:50%;box-shadow:none}.launcher-label{display:none}';
    host.setAttribute('data-oge-inline', '');
    host.shadowRoot.append(style);
    slot.append(host);
  });
  const pictures = [
    '<path d="M18 13h19l-3 7 7 16q6 17-12 17H18Q4 52 10 36l10-16Z" fill="#c7e9e5"/><path d="M36 24Q55 20 46 36l-4 3M12 34q12-4 27 0"/><path d="M58 19h19l-4 6 6 12q5 15-10 15H58q-13 0-7-13l9-14Z" fill="#ffdb93"/><path d="M77 28q15-4 10 7l-6 6M55 36q11-4 23 0"/>',
    '<rect x="9" y="17" width="31" height="37" rx="8" fill="#d1ece4"/><rect x="13" y="10" width="23" height="7" rx="2" fill="#edaa75"/><rect x="49" y="24" width="33" height="30" rx="7" fill="#f9e4b7"/><rect x="53" y="17" width="25" height="7" rx="2" fill="#edaa75"/><path d="m17 33 3 3m9-4 2-3m-8 12-2 3m8-4 3 2m25-3 3-2m6 8-3 2m10-12-2 3"/>',
    '<path d="M4 37Q3 18 17 17q13 0 11 17Q26 56 16 53q-12-4-3-18t20-8q18 9 27-3t20 0q9 13-4 22T49 39Q38 23 50 13q10-8 16 0t-3 19-23 18" stroke="#27766c" stroke-width="6"/><path d="M4 37Q3 18 17 17q13 0 11 17Q26 56 16 53q-12-4-3-18t20-8q18 9 27-3t20 0q9 13-4 22T49 39Q38 23 50 13q10-8 16 0t-3 19-23 18" stroke="#e5f5da" stroke-dasharray="2 5"/>',
    '<path d="M14 14h12v9l6 9v21H8V32l6-9Z" fill="#f8bd99"/><path d="M40 6h12v15l6 7v25H34V28l6-7Z" fill="white"/><path d="M66 14h12v9l6 9v21H60V32l6-9Z" fill="#aad8ec"/><path d="M14 19h12m14-8h12m14 8h12M8 35h24m2-5h24m2 5h24"/>',
    '<path d="M10 11h34l-3 9 4 34H8l4-34Z" fill="#b0ded0"/><path d="M10 17h33m6-1h31m-28 3-4 34h35l-5-34Z" fill="#fff7e4"/><path d="M50 12h28M16 42q0-14 17-14 0 14-17 14l9-8m33 10q0-14 17-14 0 14-17 14l8-8"/>',
    '<path d="M13 43Q8 33 22 32T45 40q14 9 27-3T52 23q-28-1-17-12" stroke="#ce7951" stroke-dasharray="4 5"/><path d="M18 51Q0 34 7 26q10-11 19 0 8 10-8 25Z" fill="#f5c58e"/><circle cx="17" cy="32" r="4" fill="white"/><path d="M64 34V7l18 7-18 7" fill="#c3ebe3"/>',
    '<path d="M7 19h22v34H7zM35 19h22v34H35zM63 19h22v34H63z" fill="#ffe0b0"/><path d="M7 25h22m6 0h22m6 0h22M18 35v9m25-9v9m6-9v9m19-9v9m6-9v9m6-9v9"/>',
  ];
  const svg = (i) =>
    '<svg viewBox="0 0 92 65" fill="none" stroke="#164e50" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
    pictures[i] +
    '</svg>';
  function safe(t) {
    return String(t)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }
  function labels(text) {
    return text.replace(/(кувшин[ае]?|банк[аеиу]) ([АБ])(?=[ .,?!]|$)/gu, '$1 $2');
  }
  function math(t) {
    return labels(safe(t)).replace(
      /(\d+)\/(\d+)(?: (кг|км|м|л)(?![а-яё]))?/gu,
      (_, n, d, u) =>
        '<span class="amount"><span class="fraction" role="img" aria-label="Дробь ' +
        n +
        ' на ' +
        d +
        '"><span>' +
        n +
        '</span><span>' +
        d +
        '</span></span>' +
        (u ? ' ' + u : '') +
        '</span>',
    );
  }
  let tasks, idx, answers;
  function generate() {
    const mask = patterns[rand(patterns.length)];
    const group = shuffle(mask.map((op, j) => ({ op, j, p: bank[j][op] })));
    const op = rand(2);
    group.push({ op, j: 6, p: bank[6][op] });
    return group;
  }
  const storageKey = 'mathexam.fractions.check.v1';
  let phase = 'questions';
  function restoreSession() {
    try {
      const s = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      if (!s || s.v !== 1 || !Array.isArray(s.items) || s.items.length !== 7 ||
          !s.items.every((x,i)=>Array.isArray(x)&&x.length===2&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<=6&&[0,1].includes(x[1])&&(i===6?x[0]===6:x[0]<6)) ||
          new Set(s.items.map(x=>x[0])).size!==7 || ![2,3,4].includes(s.items.slice(0,6).reduce((sum,x)=>sum+x[1],0)) ||
          !Number.isInteger(s.idx)||s.idx<0||s.idx>6||!['questions','results'].includes(s.phase)||
          (s.phase==='results'&&s.idx!==6)||!Array.isArray(s.answers)||s.answers.length!==7 ||
          !s.answers.every(a=>a&&[null,0,1].includes(a.op)&&typeof a.n==='string'&&a.n.length<=64&&typeof a.d==='string'&&a.d.length<=64&&typeof a.skip==='boolean')) return false;
      tasks=s.items.map(([j,op])=>({j,op,p:bank[j][op]}));
      idx=s.idx;phase=s.phase;
      // Free-text notes deliberately stay in the page and are not persisted.
      answers=s.answers.map(({op,n,d,skip})=>({op,n,d,skip,note:''}));
      return true;
    } catch { return false; }
  }
  function persist() {
    try {
      const numeric=s=>/^[\d\s+−-]{0,64}$/.test(s)?s:'';
      const safeAnswers=answers.map(({op,n,d,skip})=>({op,n:numeric(n),d:numeric(d),skip}));
      sessionStorage.setItem(storageKey,JSON.stringify({v:1,items:tasks.map(({j,op})=>[j,op]),idx,answers:safeAnswers,phase}));
    } catch {
      if (footer) footer.textContent='Хранилище браузера недоступно. При обновлении страницы проверка начнётся заново.';
    }
  }
  function restart() {
    phase = 'questions';
    tasks = generate();
    idx = 0;
    answers = tasks.map(() => ({ op: null, n: '', d: '', note: '', skip: false }));
    $('title').textContent = 'Сложить или вычесть?';
    persist(); show(false);
  }
  function focusTitle() {
    let el = $('current');
    el.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function show(focus = true) {
    const { j, p } = tasks[idx],
      a = answers[idx],
      last = idx === 6;
    app.innerHTML = `<div class="meter"><span>${last ? 'Задача на сравнение' : 'Задача ' + (idx + 1) + ' из 6'}</span><div aria-hidden="true" class="segments">${tasks
      .slice(0, 6)
      .map(
        (_, k) =>
          '<i class="' +
          (k === idx ? 'now' : k < idx ? (answers[k].skip ? 'pass' : 'past') : '') +
          '"></i>',
      )
      .join('')}</div></div>
 <form id="step" novalidate autocomplete="off">
 <div class="work"><section><div class="iconTitle">${svg(j)}<h2 tabindex="-1" id="current">${p.title}</h2></div>
 <p class="story">${math(p.story)}</p><p class="ask story">${labels(p.question)}</p>
 <details class="details ym-hide-content" ${a.note ? 'open' : ''}><summary>Объяснить свой выбор</summary>
 <p class="muted">Покажи ход мысли здесь или на бумаге. Объяснение можно обсудить с учителем.</p>
 <textarea class="ym-disable-keys" rows="2" id="why" aria-label="Моё объяснение" placeholder="Я выбрал это действие, потому что…" maxlength="500">${safe(a.note)}</textarea></details>
 </section>
 <div class="paper"><fieldset><legend>Каким действием с двумя известными числами получишь ответ?</legend>
 <div class="options">${['Сложить', 'Вычесть'].map((word, v) => `<label><input type="radio" id="op${v}" name="sign" value="${v}" ${a.op === v ? 'checked' : ''}><b aria-hidden="true">${v ? '−' : '+'}</b>${word}</label>`).join('')}</div>
 </fieldset><fieldset><legend>Ответ</legend>
 <div class="answer"><div class="fracbox">
 <input class="ym-disable-keys ym-hide-content" type="text" inputmode="numeric" id="num" placeholder="?" spellcheck="false" aria-label="Числитель" value="${safe(a.n)}">
 <input class="ym-disable-keys ym-hide-content" type="text" inputmode="numeric" id="den" placeholder="?" spellcheck="false" aria-label="Знаменатель" value="${safe(a.d)}">
 </div><span class="unit">${p.unit}</span><p class="tips">Дробь можно не сокращать.</p></div></fieldset>
 <p id="error" role="alert" class="invalid"></p>
 </div></div>
 <div class="submit">${idx ? '<button type="button" id="back">Назад</button>' : '<span class="muted">Разбор в конце</span>'}
 <button type="button" data-skip id="skip">Пропустить</button>
 <button class="go" id="save" type="submit">${last ? 'К разбору' : 'Дальше'}<span aria-hidden="true">→</span></button></div>
 </form>`;
    const form = $('step'),
      num = $('num'),
      den = $('den');
    const store = () => {
      const selected = form.querySelector(':checked');
      a.op = selected ? Number(selected.value) : null;
      a.n = num.value.trim();
      a.d = den.value.trim();
      a.note = $('why').value;
    };
    function clear() {
      $('error').textContent = '';
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    }
    function error(el, text) {
      el.setAttribute('aria-invalid', 'true');
      el.focus();
      $('error').textContent = text;
    }
    num.addEventListener('input', () => {
      const m = num.value.match(/^\s*(\d{1,6})\s*[\/⁄]\s*(\d{0,6})\s*$/);
      if (m) {
        num.value = m[1];
        den.value = m[2];
        den.focus();
      }
    });
    form.addEventListener('input', () => { clear(); store(); persist(); });
    if (idx)
      $('back').onclick = () => {
        store();
        idx--;
        persist(); show();
      };
    const advance = () => {
      if (last) results();
      else {
        idx++;
        persist(); show();
      }
    };
    $('skip').onclick = () => {
      store();
      a.skip = true;
      advance();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      store();
      clear();
      if (a.op === null) return error($('op0'), 'Выбери действие или пропусти задачу.');
      if (!validPart(a.n)) return error(num, 'В числителе нужно целое число от 0 до 999999.');
      if (!validPart(a.d)) return error(den, 'В знаменателе нужно целое число от 1 до 999999.');
      if (!Number(a.d)) return error(den, 'Знаменатель не может быть нулём.');
      a.skip = false;
      advance();
    };
    if (focus) focusTitle();
  }
  function validPart(value) {
    return /^\d{1,6}$/.test(value);
  }
  function assess(t, a) {
    if (a.skip) return { state: 'Пропуск', sign: false, ok: false };
    if (![0, 1].includes(a.op) || !validPart(a.n) || !validPart(a.d) || !Number(a.d))
      return { state: 'Проверь запись', sign: false, ok: false };
    const sign = t.op === a.op,
      number = Number(a.n) * t.p.d === Number(a.d) * t.p.n;
    return {
      state: sign
        ? number
          ? 'Действие и ответ верны'
          : 'Проверь вычисление'
        : number
          ? 'Число совпало, проверь действие'
          : 'Проверь действие и ответ',
      sign,
      ok: sign && number,
    };
  }
  function contrast(t) {
    const other = bank[t.j][1 - t.op];
    const [before, after] = other.story.split(other.middle);
    return `<details class="twist noPrint">
   <summary>Что изменится, если переставить слова?</summary>
   <p>Прежняя фраза — «${math(t.p.middle.slice(0, -1))}».</p>
   <p class="revised">${math(before)}<strong>${math(other.middle)}</strong>${math(after)} ${labels(other.question)}</p>
   <p>Каким действием найдёшь ответ теперь?</p>
   <div class="response"><div role="group" aria-label="Как найти ответ теперь?">
   <button type="button" data-choose="0" aria-pressed="false">Сложить</button>
   <button type="button" data-choose="1" aria-pressed="false">Вычесть</button>
   </div><p class="try" role="status"></p></div></details>`;
  }
  function bindComparisons() {
    app.querySelectorAll('.twist').forEach((panel, k) => {
      const { j, op } = tasks[k],
        other = bank[j][1 - op];
      const choices = panel.querySelectorAll('[data-choose]');
      for (const button of choices)
        button.onclick = () => {
          choices.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
          panel.querySelector('.try').innerHTML =
            Number(button.dataset.choose) !== op
              ? 'Верно. ' + math(other.why) + ' ' + math(other.formula)
              : 'Этот знак подходил к прежнему условию. Сравни две фразы. ' + math(other.oral);
          panel.querySelector('.response').scrollIntoView({ block: 'nearest' });
        };
    });
  }
  function results() {
    phase='results'; persist();
    const review = tasks.map((t, k) => assess(t, answers[k]));
    const six = review.slice(0, 6);
    const counts = [
      ['Верный знак', six.filter((x) => x.sign).length + ' из 6'],
      ['Знак и ответ верны', six.filter((x) => x.ok).length + ' из 6'],
      ['Пропущено', answers.slice(0, 6).filter((a) => a.skip).length],
    ];
    const blocks = tasks.map((t, k) => {
      const a = answers[k],
        r = review[k],
        p = t.p;
      return `<details class="review" ${!r.ok || k === 6 ? 'open' : ''}><summary>${k < 6 ? k + 1 + '. ' : ''}${p.title}<span>${r.state}</span></summary>
   <p>${math(p.story)} ${labels(p.question)}</p>
   ${a.skip ? '' : `<p class="ym-hide-content">Твой выбор — ${a.op ? 'вычесть' : 'сложить'}. Твой ответ — ${math(a.n + '/' + a.d + ' ' + p.unit)}.</p>`}
   ${a.note.trim() ? '<p class="note ym-hide-content">' + safe(a.note) + '</p>' : ''}
   ${!a.skip && !r.sign ? '<p>Если ты записал равенство с окошком, покажи его учителю. Знак в нём может отличаться от действия, которым находят неизвестное.</p>' : ''}
   <p>${math(p.why)}</p><p class="equation">${math(p.formula)}</p>
   <p><strong>Обсудите вместе.</strong> ${math(p.oral)}</p>${contrast(t)}</details>`;
    });
    $('title').textContent = 'Разбор решений';
    app.innerHTML = `<div class="results"><h2 id="current" tabindex="-1" style="margin-bottom:16px">Шесть задач</h2>
 <div class="summaryGrid">${counts.map(([label, num]) => '<div class="score">' + label + '<b>' + num + '</b></div>').join('')}</div>
 <p class="next">Открой задачу и сравни решения. Здесь проверены только знак и дробь. Сокращение дроби и объяснение способа проверяются отдельно с учителем.</p>
 ${blocks.slice(0, 6).join('')}
 <h3 class="next">Отдельная задача на сравнение</h3>${blocks[6]}
 <div class="submit"><button id="print" class="outline">Распечатать разбор</button><button class="go" id="again">Новый набор</button></div>
 <p class="muted noPrint" style="margin-top:12px">При печати будут видны твои записи. Новый набор заменит текущий разбор.</p></div>`;
    bindComparisons();
    $('again').onclick = () => {
      if (confirm('Начать новый набор? Этот разбор и записи будут закрыты.')) {
        restart();
        window.scrollTo(0, 0);
        focusTitle();
      }
    };
    $('print').onclick = () => window.print();
    focusTitle();
  }
  let closedBeforePrint = [];
  window.addEventListener('beforeprint', () => {
    closedBeforePrint = [...document.querySelectorAll('details.review:not([open])')];
    closedBeforePrint.forEach((e) => (e.open = true));
  });
  window.addEventListener('afterprint', () => {
    closedBeforePrint.forEach((e) => (e.open = false));
    closedBeforePrint = [];
  });
  const footer=document.querySelector('footer span');
  if (footer) footer.textContent='Порядок задач и числовые ответы сохраняются при обновлении этой вкладки. Объяснения остаются только на открытой странице.';
  if (restoreSession()) { if (phase==='results') results(); else show(false); }
  else restart();
})();
