/* The homepage promises a direct percentage question. Other entries use the original bank. */
window.makePercentPartEntry = function () {
  'use strict';

  document.documentElement.classList.add('percent-part-entry');
  const courseLinks = document.querySelector('body > nav.oge-wayfinding');
  const footer = document.querySelector('.wrap > footer');
  if (courseLinks && footer) footer.before(courseLinks);
  const style = document.createElement('style');
  style.textContent = `
    .percent-part-entry body {display:flex;flex-direction:column}
    .percent-part-entry body > .wrap {order:-1;width:min(100%,760px)}
    .percent-part-entry .wrap:has(.part-intro-strip) header.card {padding:10px 14px}
    .percent-part-entry .wrap:has(.part-intro-strip) #doc-title {font-size:clamp(18px,4vw,24px);margin:0}
    .percent-part-entry .wrap:has(.part-intro-strip) .bs-navigation {margin-top:4px}
    .percent-part-entry #p-q:has(.part-intro-strip) .prompt {font-size:clamp(17px,3vw,21px);line-height:1.4}
    .part-intro-strip {max-width:28rem;margin:.75rem 0 0}
    .part-intro-strip figcaption {margin:0 0 .25rem;font-size:1rem}
    .part-intro-quarters {display:grid;grid-template-columns:repeat(4,1fr);gap:3px}
    .part-intro-quarters span {text-align:center;padding:.3rem 0;border:1px solid var(--accent);
      border-radius:4px;background:var(--accent-soft);color:var(--ink)}
    .part-intro-quarters span:first-child {background:#394398;color:white}
  `;
  document.head.append(style);
  return {
    type: 'input', skill: 'part', partIntro: true, answer: 20, unit: 'тетрадей',
    prompt: 'В коробке <b>80 тетрадей</b>. Из них <b>25%</b> в клетку. Сколько тетрадей в клетку?' +
      '<figure class="part-intro-strip"><figcaption>Вся полоска — 80 тетрадей</figcaption>' +
      '<div class="part-intro-quarters" role="img" aria-label="Четыре равные части, одна выделена. Каждая часть составляет 25 процентов.">' +
      '<span>25%</span>'.repeat(4) + '</div></figure>',
    traps: [
      {v: 25, msg: 'На выделенной части написано 25%. Сколько тетрадей приходится на одну из четырёх равных частей?'},
      {v: 60, msg: '60 тетрадей занимают три светлые части полоски. Сколько осталось в одной тёмной части?'},
      {v: 0.8, msg: 'Это количество тетрадей, которое соответствует 1%. Нужно взять 25 таких долей.'},
      {v: 80, msg: '80 тетрадей занимают всю полоску. В клетку — только одна из четырёх равных частей.'}
    ],
    hint1: 'Посчитай равные части полоски. Сколько тетрадей придётся на одну часть, если разложить все 80 поровну?',
    hint2: 'Одна четверть — это 80 : 4. В ответ запиши количество тетрадей.',
    solution: '25% — четверть коробки. Делим 80 тетрадей поровну на четыре части и получаем 20 тетрадей в каждой.'
  };
};
