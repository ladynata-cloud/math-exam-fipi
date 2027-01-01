/* The printable packs remain usable independently. The pupil view
   and the downloadable exercise run the very same two-question lesson. */
(() => {
  'use strict';
  const pupilPage=document.getElementById('class-exercise');
  const specialView=[...new URLSearchParams(location.search).keys()].some(k=>!/^utm_[a-z_]+$/i.test(k));
  if(!pupilPage && (specialView || window.top!==window || !/^https?:$/.test(location.protocol) || document.querySelector('.md-desk')))return;
  const sets=document.querySelector('#materialy > .container > h2');
  const hero=document.querySelector('.workshop-school .hero');
  if(!pupilPage && (!sets||!hero||!window.HTMLDialogElement?.prototype.showModal))return;
  const topics=[
  {
    "name": "Проценты",
    "key": "procenty",
    "num": 4,
    "activity": "Скидка и новая цена",
    "target": "За что заплатит школьник?",
    "slip": "Билет стоил 900 ₽. Ученик нашёл скидку 16 % и решил, что за билет нужно заплатить 144 ₽.",
    "say": "Что показали твои вычисления? Нарисуй полоску и покажи, какую часть цены заплатит покупатель.",
    "listen": "Если 144 ₽ — скидка, попросите подписать оставшуюся часть цены. Если ученик считает 144 ₽ платой за билет, спросите, какую часть 900 ₽ нужно заплатить при скидке 16 %. Сверьте две суммы. Вместе они должны дать 900 ₽.",
    "related": "Закрасить скидку на сетке из 100 клеток",
    "url": "/topics/procenty/",
    "instruct": "В каждой задаче укажи, что составляет 100 %. Запиши вычисления и единицы.",
    "fresh": "На следующем уроке предложите обратную задачу. Альбом после скидки 10% стоит 270 ₽. Сколько он стоил до скидки?",
    "verify": "270 ₽ — это 90%. Исходная цена 300 ₽. Попросите проверить скидку в рублях.",
    "problems": [
      {
        "title": "Сколько нужно заплатить?",
        "q": "Рюкзак стоил 600 ₽. В магазине сделали скидку 20%. Сколько рублей теперь стоит рюкзак?",
        "a": "480",
        "suffix": "₽",
        "hint": "Возьми 600 ₽ за 100%. Если 20% убрали, сколько процентов осталось оплатить?",
        "clue": "Найди пятую часть от 600 ₽ и вычти её из цены рюкзака.",
        "traps": {
          "80": "80% — верная доля цены. Сколько это рублей от 600?",
          "120": "120 ₽ — это сумма скидки. Как из прежней цены получить новую?",
          "580": "20 — это проценты, а не рубли. Найди 20% от 600 ₽."
        },
        "explain": "Скидка 120 ₽. Из 600 ₽ вычитаем 120 ₽ и платим 480 ₽.",
        "marks": [
          5,
          1
        ],
        "review": "Прикинь, сколько останется заплатить за рюкзак при скидке в одну пятую цены. Сравни с твоим ответом."
      },
      {
        "title": "Проверь себя на другой покупке",
        "q": "Билет стоил 360 ₽. Для школьника цену снизили на 25%. Сколько рублей он заплатит?",
        "a": "270",
        "suffix": "₽",
        "hint": "25% — это четверть цены. Сколько четвертей нужно оплатить?",
        "clue": "Раздели 360 ₽ на четыре равные части. Одну вычти из 360 ₽.",
        "traps": {
          "75": "Осталось 75% цены. Переведи эту долю в рубли.",
          "90": "90 ₽ — это четверть стоимости. За сколько четвертей надо заплатить?"
        },
        "explain": "Скидка равна 90 ₽. Стоимость билета после скидки — 270 ₽.",
        "marks": [
          4,
          1
        ],
        "review": "За билет нужно заплатить три четверти стоимости. Покажи эти три части."
      }
    ],
    "revise": "Вместо билета за 360 рублей предложи новую цену после скидки 10% от 450 рублей. Верный ответ 405, типичная ошибка 45. Раздели полоску на десять равных частей и заштрихуй одну.",
    "variants": ["А", "Б", "В", "Г"],
    "slug": "procenty",
    "title": "Проценты и целое",
    "grade": "6–9 классы",
    "minutes": "20–25 минут"
  },
  {
    "name": "Дроби",
    "key": "drobi",
    "num": 5,
    "activity": "Сложение дробей",
    "target": "Одинаковы ли части?",
    "slip": "Ученик сложил числители и знаменатели и получил 1/3 + 1/4 = 2/7.",
    "say": "Что больше, треть или четверть? Мы к трети добавили четверть. Может ли результат стать меньше трети?",
    "listen": "Если ученик видит противоречие, предложите разделить одинаковые полоски на двенадцатые. Попросите показать, сколько их в каждой доле.",
    "related": "Сложить доли на лентах",
    "url": "/foundations/fraction-studio.html#ribbon-play",
    "instruct": "Покажи на полоске, как получились равные части, и запиши вычисления.",
    "fresh": "На следующем уроке спросите, сколько ленты осталось, если от целого отрезали 1/4 и ещё 1/6 целого.",
    "verify": "Израсходовано 5/12 ленты. Осталось 7/12. Спросите, зачем понадобилось вычитание.",
    "problems": [
      {
        "title": "Сколько ленты использовали?",
        "q": "Для аппликации взяли 1/2 ленты, затем ещё 1/5 всей ленты. Какую долю всей ленты взяли?",
        "a": "7/10",
        "suffix": "",
        "hint": "Раздели одну ленту на десять равных частей. Сколько десятых в половине? А в пятой части?",
        "clue": "Вырази каждую долю в десятых. Сложи число таких частей и оставь их размер прежним.",
        "traps": {
          "2/7": "Получилось меньше половины. К половине ленты добавили ещё кусок. Как можно разделить обе доли на одинаковые части?",
          "3/10": "Это остаток. Вопрос о том, сколько взяли."
        },
        "explain": "Половина равна 5/10, пятая часть равна 2/10. Всего 7/10 ленты.",
        "marks": [
          10,
          5,
          2
        ],
        "review": "Сравни результат с половиной и целой лентой. Между какими долями должна быть сумма?"
      },
      {
        "title": "Ещё две доли",
        "q": "Сначала закрасили 1/3 листа, затем ещё 1/6 всего листа. Какая часть листа закрашена?",
        "a": "1/2",
        "suffix": "",
        "hint": "Раздели лист на шесть равных частей. Сколько таких частей составляют треть листа?",
        "clue": "Вырази треть в шестых и добавь одну шестую. Сколько шестых в результате?",
        "traps": {
          "2/9": "Сумма оказалась меньше трети. Считай части одного размера."
        },
        "explain": "Одна треть — две шестых. Получилось 3/6, то есть 1/2.",
        "marks": [
          6,
          2,
          1
        ],
        "review": "Покажи на полоске треть листа. Сколько шестых нужно добавить?"
      }
    ],
    "revise": "Дай сложить 1/3 и 1/9 одного целого. Верный ответ 4/9. На ленте покажи девятые. Если ученик написал 2/12, попроси сравнить сумму с третью.",
    "variants": ["А", "Б"],
    "slug": "obyknovennye-drobi",
    "title": "Дроби без путаницы",
    "grade": "5–6 классы",
    "minutes": "20–25 минут"
  },
  {
    "name": "Вычисления",
    "key": "delenie",
    "num": 8,
    "activity": "Ноль в частном",
    "target": "Куда исчезли десятки?",
    "slip": "В тетради написано 816 : 8 = 12.",
    "say": "Хватит ли ответа 12, если даже 800 : 8 даёт сотню? Покажи, как делишь десятки.",
    "listen": "Попросите проверить 12 умножением на 8. Затем уточните, какую цифру ученик запишет в разряде десятков, когда одного десятка на восемь групп не хватает.",
    "related": "Разобрать ноль в частном по шагам",
    "url": "/trainers/long-division-stepwise.html#zero",
    "instruct": "Запиши промежуточные действия. Проверь деление умножением.",
    "fresh": "На следующем уроке предложите разделить 1 224 карандаша поровну на 6 классов.",
    "verify": "По 204 карандаша. Проверка 204 · 6 = 1 224. Спросите, почему разряд десятков пустым не оставляют.",
    "problems": [
      {
        "title": "Сколько в каждой коробке?",
        "q": "624 карточки разложили поровну в 6 коробок. Сколько карточек в каждой коробке?",
        "a": "104",
        "suffix": "шт.",
        "hint": "Сначала раздели 600 на 6. Сколько сотен получится в каждой коробке?",
        "clue": "В остатке 24. Целого десятка на каждую коробку не хватает. Что поставить в разряд десятков перед делением единиц?",
        "traps": {
          "14": "14 · 6 = 84. В каждой коробке уже есть сотня. Какая цифра должна стоять между сотнями и единицами?",
          "100": "600 карточек ты распределил. Раздели ещё 24 между шестью коробками."
        },
        "explain": "624 = 600 + 24. В каждой коробке 100 + 4 = 104 карточки. Проверка 104 · 6 = 624.",
        "review": "Умножь свой ответ на 6. Получится ли ровно 624 карточки?"
      },
      {
        "title": "Проверь себя умножением",
        "q": "В библиотеке 735 книг расставили поровну на 7 полок. Сколько книг на каждой полке?",
        "a": "105",
        "suffix": "книг",
        "hint": "Сколько книг на каждой полке, если сначала расставить 700 книг?",
        "clue": "После 700 книг осталось 35. Хватит ли их на целый десяток для каждой полки?",
        "traps": {
          "15": "Произведение 15 и 7 меньше 700. Как сохранить разряды в частном?"
        },
        "explain": "735 = 700 + 35, поэтому 735 : 7 = 105. Проверка 105 · 7 = 735.",
        "review": "Умножь свой ответ на 7 и сравни с 735."
      }
    ],
    "revise": "Предложи разделить 848 на 8. Верный ответ 106. Если ученик написал 16, попроси проверить умножением и найти пропущенный разряд.",
    "variants": ["А", "Б"],
    "slug": "diagnostika-vychisleniy",
    "title": "Диагностика вычислений",
    "grade": "5–7 классы",
    "minutes": "15–20 минут"
  },
  {
    "name": "Уравнения",
    "key": "uravneniya",
    "num": 4,
    "activity": "Неизвестное в обеих частях",
    "target": "Что изменилось в каждой части?",
    "slip": "Из 4x − 7 = 2x + 9 ученик получил 6x − 7 = 9.",
    "say": "Какое одно действие можно сделать с обеими частями, чтобы справа исчезло 2x?",
    "listen": "Если ученик просто переносит слагаемые, предложите записать вычитание 2x слева и справа. Попросите подставить найденное число в исходное уравнение.",
    "related": "Уравнения с неизвестным с обеих сторон",
    "url": "/equations/#both",
    "instruct": "Покажи преобразования уравнения. Подставь найденный корень в исходную запись.",
    "fresh": "На следующем уроке предложите решить уравнение, в котором больше иксов справа. Подойдёт 2x + 11 = 5x − 4.",
    "verify": "При x = 5 обе части равны 21. Попросите показать первое действие с обеими частями.",
    "problems": [
      {
        "title": "Какое число подходит?",
        "q": "Реши уравнение 5x − 6 = 2x + 9. Запиши значение x.",
        "a": "5",
        "suffix": "",
        "hint": "Вычти 2x из обеих частей. Сколько иксов останется слева?",
        "clue": "После вычитания получим 3x − 6 = 9. Как убрать −6, сохранив равенство?",
        "traps": {
          "1": "При x = 1 слева −1, справа 11. Чтобы убрать −6, что нужно прибавить к обеим частям?",
          "15": "15 — значение 3x. Как найти один x?"
        },
        "explain": "3x − 6 = 9, откуда 3x = 15 и x = 5. При подстановке обе части равны 19.",
        "review": "Подставь число вместо x и сравни 5x − 6 с 2x + 9."
      },
      {
        "title": "Теперь другое уравнение",
        "q": "Реши 7x − 5 = 3x + 23. Запиши значение x.",
        "a": "7",
        "suffix": "",
        "hint": "Как убрать 3x справа? Выполни то же действие слева.",
        "clue": "Получилось 4x − 5 = 23. Прибавь 5 к обеим частям. Как найти x?",
        "traps": {
          "28": "28 — значение 4x. Вопрос о значении x."
        },
        "explain": "4x − 5 = 23, затем 4x = 28 и x = 7. При подстановке получаем 44 с обеих сторон.",
        "review": "Подставь число вместо x и сравни 7x − 5 с 3x + 23."
      }
    ],
    "revise": "Предложи уравнение 6x − 2 = 3x + 10. Верный ответ 4. Если ученик написал 12, предложи проверить, чему равно 3x.",
    "variants": ["А", "Б"],
    "slug": "lineynye-uravneniya",
    "title": "Линейные уравнения по шагам",
    "grade": "6–7 классы",
    "minutes": "20–25 минут"
  },
  {
    "name": "Треугольники",
    "key": "treugolniki",
    "num": 4,
    "activity": "Угол между сторонами",
    "target": "Где должен быть равный угол?",
    "slip": "Из AB = DE, AC = DF и ∠ABC = ∠DEF ученик сразу заключил, что треугольники равны по первому признаку.",
    "say": "В какой точке соединяются AB и AC? А в какой точке находится вершина угла ABC?",
    "listen": "Попросите назвать общий конец двух данных сторон в каждом треугольнике. Углы при B и E не лежат между данными сторонами. Для первого признака нужны равные углы при A и D.",
    "related": "Совместить треугольники · задание 4",
    "url": "/geometry-course/trainers/ch2-p1-t2-overlay-sas.html",
    "instruct": "Запиши равенства с обоснованиями. Отметь на рисунке вершину угла между выбранными сторонами.",
    "fresh": "На следующем уроке дайте AB = KL и BC = LM. Какие равные углы позволят применить первый признак к треугольникам ABC и KLM?",
    "verify": "∠ABC и ∠KLM. Попросите назвать обе стороны каждого угла. Доказательство ученик записывает отдельно.",
    "problems": [
      {
        "title": "Найди общую вершину",
        "q": "В треугольнике KLM отметили стороны KL и LM. При какой вершине находится угол между ними?",
        "a": "L",
        "suffix": "",
        "letters": "KLM",
        "hint": "Проследи пальцем стороны KL и LM. Какая буква встречается в обеих записях?",
        "clue": "В названии угла KLM вершина стоит в середине. Выбери одну букву.",
        "traps": {
          "K": "Вершина K лежит на KL. Есть ли K в названии второй стороны LM?",
          "M": "У M заканчивается LM. Какая вершина лежит ещё и на KL?"
        },
        "explain": "Общий конец KL и LM — точка L. Значит, нужен угол при L."
      },
      {
        "title": "Стороны записаны по-другому",
        "q": "В треугольнике ABC известны стороны AC и AB. При какой вершине расположен угол между ними?",
        "a": "A",
        "suffix": "",
        "letters": "ABC",
        "hint": "Найди общую вершину у AC и AB. Важно, на каких сторонах она лежит.",
        "clue": "Угол образован лучами вдоль AC и AB. С какой точки начинаются оба луча?",
        "traps": {
          "B": "На AB есть точка B. Проверь, встречается ли она в записи AC.",
          "C": "На AC есть точка C. Лежит ли она на стороне AB?"
        },
        "explain": "Стороны AC и AB встречаются в точке A. Угол между ними можно записать как ∠CAB."
      }
    ],
    "revise": "Во втором треугольнике ABC отметь стороны AB и BC. Нужно выбрать общую вершину B. Обнови рисунок и вопросы к нему. Угол между сторонами не отмечай заранее.",
    "variants": ["А", "Б"],
    "slug": "ravenstvo-treugolnikov",
    "title": "Учимся доказывать равенство треугольников",
    "grade": "7 класс",
    "minutes": "30–35 минут"
  }
];
  const card="<div class=\"minute-school\">\n  <div class=\"minute-top\" data-pupil=\"stage\"></div>\n  <h2 tabindex=\"-1\" data-pupil=\"title\"></h2>\n  <p data-pupil=\"text\"></p>\n  <div data-pupil=\"model\" hidden></div>\n  <div data-pupil=\"number\">\n    <label><span data-pupil=\"label\">Ответ</span>\n      <span class=\"minute-answer\"><input data-pupil=\"value\" type=\"text\" maxlength=\"20\" autocomplete=\"off\" enterkeyhint=\"done\"><b data-pupil=\"unit\"></b></span>\n    </label>\n  </div>\n  <div data-pupil=\"group\" role=\"group\" aria-label=\"Выбери вершину\" hidden></div>\n  <div class=\"minute-buttons\">\n    <button type=\"button\" data-pupil=\"check\">Проверить</button>\n    <button type=\"button\" data-pupil=\"help\">Подсказка</button>\n  </div>\n  <p data-pupil=\"clue\" role=\"status\" hidden></p>\n  <p data-pupil=\"message\" role=\"status\"></p>\n  <p data-pupil=\"summary\" hidden></p>\n  <button type=\"button\" data-pupil=\"next\" hidden></button>\n</div>";
  const cardCSS=".minute-school,.minute-school *{box-sizing:border-box}\n.minute-school{font:1.15rem/1.5 system-ui,sans-serif;color:#16353e;background:white;max-width:38rem;min-width:0;margin:auto;overflow-wrap:anywhere}\n.minute-school [hidden]{display:none!important}\n.minute-school .minute-top{font:700 .93rem/1.5 system-ui,sans-serif;color:#06645b}\n.minute-school h2[data-pupil]{margin:8px 0 12px;color:#12373e;font:700 clamp(1.5rem,4.2vw,2rem)/1.17 Georgia,serif}\n.minute-school p[data-pupil]{margin:10px 0;font:inherit;color:inherit}\n.minute-school :is(button,input){min-height:48px;max-width:100%;border-radius:10px;border:1px solid #00665a;padding:9px 14px;font:inherit;line-height:1.25;background:#fff;color:#15363e}\n.minute-school button{cursor:pointer;font-weight:650;background:#00665a;color:#fff}\n.minute-school :is(button,input):focus-visible{outline:3px solid #995014;outline-offset:3px}\n.minute-school [data-pupil=\"help\"],.minute-school [data-pupil=\"group\"] button{background:#edf6f3;color:#005f55}\n.minute-school button[aria-pressed=\"true\"]{background:#173c45;color:white;box-shadow:inset 0 0 0 3px white,0 0 0 2px #12373e}\n.minute-school [data-pupil=\"group\"] button{min-width:52px}\n.minute-school button:hover{box-shadow:inset 0 0 0 2px #92cec1}\n.minute-school [data-pupil=\"label\"]{display:block;font-size:1rem;font-weight:600;margin-top:18px}\n.minute-school .minute-buttons,.minute-school .minute-answer,.minute-school [data-pupil=\"group\"]{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px}\n.minute-school .minute-answer{margin-top:4px}\n.minute-school input{width:10rem;min-width:0;font-variant-numeric:tabular-nums}\n.minute-school [data-pupil=\"message\"]:empty{display:none}\n.minute-school p[data-pupil=\"clue\"],.minute-school p[data-pupil=\"summary\"],.minute-school p[data-pupil=\"message\"]{padding:12px 16px;background:#fff1d9;color:#683808;border-radius:10px;margin-top:16px}\n.minute-school p[data-pupil=\"clue\"],.minute-school p[data-pupil=\"message\"].is-solved{background:#e6f4eb;color:#114d41}\n.minute-school p[data-pupil=\"summary\"]{background:#eef2fb;color:#14314a}\n.minute-school [data-pupil=\"model\"]{padding-block:5px}\n.minute-school [data-pupil=\"model\"] p{font-size:1rem;margin:0}\n.minute-school [data-pupil=\"model\"] svg{display:block;width:min(100%,300px);height:auto;margin:auto}\n.minute-school .minute-strip{display:grid;gap:3px;height:38px;margin:8px 0}\n.minute-school .minute-strip span{border:1px solid #3d6e74;border-radius:4px}\n.minute-school .minute-strip .part-b{background:#9edace}\n.minute-school .minute-strip .part-a{background:repeating-linear-gradient(135deg,#085e58 0 6px,#82c5af 6px 9px)}\n@media(max-width:399px){.minute-school button{font-size:1rem;padding:9px 11px}}";
  const layout="<div class=\"md-entry\">\n  <a href=\"#teacher-start\">← К началу</a>\n  <a class=\"md-code-link\" href=\"#materialy-webcoding\">В мастерскую →</a>\n</div>\n<h2 id=\"md-title\">Выберите тему</h2>\n<p class=\"md-intro\"><a href=\"/pedagogam/raboty/#search\">Контрольные по учебникам · PDF и Word</a> &nbsp; <a href=\"#teacher-sets\">5 готовых комплектов с ответами</a></p>\n<div class=\"md-topics\" role=\"group\" aria-label=\"Выберите тему\"></div>\n<div class=\"md-work\">\n  <div class=\"md-left\">\n    <div class=\"md-actions\" role=\"group\" aria-label=\"Что сделать на уроке\">\n      <button type=\"button\" data-mode=\"sheet\">Печать и PDF</button>\n      <button type=\"button\" data-mode=\"error\">Разобрать ошибку</button>\n      <button type=\"button\" data-mode=\"class\">Ссылка и QR</button>\n    </div>\n    <div id=\"md-output\">\n      <div class=\"md-caption\" data-md=\"context\"></div>\n      <div data-panel=\"error\">\n        <h3 data-md=\"target\"></h3>\n        <p class=\"md-example\" data-md=\"slip\"></p>\n        <p class=\"md-caption\">Спросите ученика</p>\n        <p class=\"md-ask\" data-md=\"say\"></p>\n        <details><summary>Что можно услышать в ответ</summary><p data-md=\"listen\"></p></details>\n        <details><summary>Как проверить на следующем уроке</summary><p data-md=\"fresh\"></p><p data-md=\"verify\"></p></details>\n        <a class=\"md-next\" data-md=\"related\"></a>\n      </div>\n      <div data-panel=\"sheet\" hidden>\n        <h3 data-md=\"name\"></h3>\n        <div role=\"group\" aria-label=\"Вариант задания\" class=\"md-versions\">\n        </div>\n        <label class=\"md-caption\" for=\"md-letter\">Сообщение ученику</label>\n        <textarea id=\"md-letter\" rows=\"6\" readonly></textarea>\n        <div class=\"md-press\">\n          <button class=\"md-primary\" type=\"button\" data-md=\"copy\">Скопировать задание</button>\n          <a data-md=\"pdf\">Открыть PDF</a>\n        </div>\n        <p role=\"status\" data-md=\"note\"></p>\n        <p class=\"md-small\">В PDF все варианты без ответов. Ученик увидит номер страницы в сообщении. Сайт ничего не отправляет.</p>\n        <details><summary>Учителю для проверки</summary>\n          <p>Ответы доступны по отдельной ссылке. Страницу комплекта и архив с ключами оставьте у себя.</p>\n          <a data-md=\"answers\">Открыть ответы PDF</a>\n        </details>\n      </div>\n      <div data-panel=\"class\" hidden>\n        <h3 data-md=\"activity\"></h3>\n        <p>Предложите решить первую задачу. Попросите объяснить шаг, который вызвал сомнение. Затем откройте вторую задачу для самостоятельной проверки.</p>\n        <button class=\"md-primary\" type=\"button\" data-md=\"board\">Показать только задание</button>\n        <p class=\"md-small\">На экране будут условие и поле ответа. Нажмите «К материалам», чтобы вернуться к подготовке урока.</p>\n        <a href=\"#shared-board\" class=\"md-next\">Открыть доску для совместного занятия →</a>\n      </div>\n    </div>\n  </div>\n  <div class=\"md-studio\" id=\"materialy-webcoding\">\n    <p class=\"md-tag\"><span aria-hidden=\"true\">&lt;/&gt;</span> Педагогический веб-кодинг</p>\n    <h3>Сделайте свой тренажёр</h3>\n    <p>В примере две задачи. Измените подсказку к первой и проверьте её в роли ученика. Код писать не придётся.</p>\n    <label class=\"md-pick\">Тема тренажёра <select data-md=\"choose\"></select></label>\n    <strong data-md=\"label\"></strong>\n    <p class=\"md-question\" data-md=\"question\"></p>\n    <label for=\"md-hint\">Ваша подсказка к первой задаче</label>\n    <textarea id=\"md-hint\" rows=\"3\" maxlength=\"350\" aria-describedby=\"md-private\" autocomplete=\"off\" spellcheck=\"true\" class=\"ym-disable-keys ym-hide-content\"></textarea>\n    <div class=\"md-under\"><small id=\"md-private\">Без личных данных. При переносе в конструктор текст сохранится в этом браузере.</small><button type=\"button\" data-md=\"reset\">Вернуть пример</button></div>\n    <div class=\"md-press\">\n      <button type=\"button\" class=\"md-primary\" data-md=\"try\">Проверить с подсказкой</button>\n      <button type=\"button\" class=\"md-download\" data-md=\"download\">Скачать HTML</button>\n    </div>\n    <p data-md=\"result\" role=\"status\"></p>\n    <p class=\"md-small\">Откройте файл в браузере. Тренажёр работает без интернета. Он предназначен для самопроверки. Ответы есть в коде файла.</p>\n    <details class=\"md-edit\">\n      <summary>Как изменить вторую задачу в DeepSeek</summary>\n      <p>Скачайте исходный код. Откройте новый чат в DeepSeek и приложите TXT. В файле есть ваша подсказка. Уберите личные данные перед передачей.</p>\n      <button type=\"button\" data-md=\"source\">Скачать исходник TXT</button>\n      <label for=\"md-prompt\">Запрос для выбранной темы</label>\n      <textarea id=\"md-prompt\" rows=\"5\" readonly></textarea>\n      <button type=\"button\" data-md=\"promptCopy\">Скопировать запрос</button>\n      <p data-md=\"promptNote\" role=\"status\"></p>\n      <p>Проверьте ответ сами, затем попробуйте пустой и неверный ввод. Сравните подсказку и рисунок с новым условием. Сохраните исходный файл.</p>\n      <a href=\"/pedagogam/deepseek/#c1\">Как проверить работу перед уроком →</a>\n    </details>\n    <strong>Курс педагогического веб-кодинга</strong>\n    <div class=\"md-more\">\n      <a href=\"/pedagogam/deepseek/#start-a\">Создать с нуля →</a>\n      <a href=\"/pedagogam/deepseek/#start-b\">Изменить образец →</a>\n    </div>\n  </div>\n</div>\n<nav class=\"md-more md-footer\" aria-label=\"Другие материалы\">\n  <a data-md=\"set\">Открыть комплект учителя</a>\n  <a href=\"#teacher-sets\">Все пять комплектов</a>\n  <a href=\"/pedagogam/raboty/#search\">Работы по учебникам</a>\n  <a href=\"/pedagogam/50-trenazherov/\">50 образцов для адаптации</a>\n</nav>";
  if(pupilPage){
    // A separate document, even for a broken link. Never mount the editor here.
    const params=new URLSearchParams(location.search);
    const startLinks=document.getElementById('class-start');
    if(!location.search){
      pupilPage.textContent='Открой ссылку или QR-код от учителя. Если готовишь урок, выбери тему и режим проверки.';
      document.querySelector('.class-privacy').hidden=true;
      startLinks.hidden=false;
      return;
    }
    startLinks.remove();
    const topic=topics.find(t=>t.key===params.get('set'));
    const hints=params.get('hints')??'1';
    if(!topic||params.getAll('set').length!==1||params.getAll('hints').length>1||!['0','1'].includes(hints)){
      pupilPage.textContent='Ссылка на задание неполная или неверная. Попроси учителя прислать её ещё раз.';
      return;
    }
    document.documentElement.dataset.viewMode='class';
    const endOnly=hints==='0';
    if(params.get('mode')==='projector'){
      // Keep the original two-question page completely local. The common
      // projector controls are only fetched for a deliberate classroom display.
      const styles=document.createElement('link');
      styles.rel='stylesheet';styles.href='/learning/classroom.css';
      const classroom=document.createElement('script');
      classroom.src='/learning/classroom.js';
      document.getElementById('class-topic').textContent=topic.name;
      document.getElementById('class-mode').textContent='Запишите первый ход к каждой задаче в тетради.';
      document.querySelector('.class-privacy').hidden=true;
      const pair=key=>topic.problems.map((p,i)=>(i+1)+'. '+p[key]).join('\n\n');
      pupilPage.textContent=pair('q');
      window.MathExamProjection={
        trap:pair('hint'),
        solution:pair('explain'),
        diary:topic.instruct+' Ответьте в тетради на вопрос «Что общего у решений этих двух задач?»'
      };
      document.head.append(styles,classroom);
      return;
    }
    const style=document.createElement('style');
    style.textContent=cardCSS;
    document.head.append(style);
    document.getElementById('class-topic').textContent=topic.name;
    document.title=topic.name+' · Два задания';
    document.getElementById('class-mode').textContent=endOnly?
      'Без подсказок. Сверишь оба ответа в конце.':'С подсказками. Проверяй каждую задачу по очереди.';
    pupilPage.innerHTML=card;
    practice(pupilPage,topic.problems,endOnly);
    return;
  }
  function practice(root, tasks, endOnly) {
    'use strict';
    const get = key => root.querySelector('[data-pupil="'+key+'"]');
    const check = get('check'), answer = get('value'), group = get('group');
    const message = get('message'), help = get('help'), clue = get('clue'), next = get('next');
    const stage = get('stage'), illustration = get('model'), attempts = [];
    let index = 0, hints = 0, repeated = false, mistake = false, solved = false;
    function read(raw, t) {
      if (t.letters) return raw ? {key:raw, ok:t.a===raw} : null;
      const fraction = /^([+-]?\d{1,7})\s*\/\s*(\d{1,7})$/.exec(raw);
      const number = /^([+-]?\d{1,7})(?:[,.](\d{1,7}))?$/.exec(raw);
      if (!number && !fraction || fraction && !Number(fraction[2])) return null;
      const n = fraction ? Number(fraction[1]) : Number(number[1]+(number[2]||''));
      const d = fraction ? Number(fraction[2]) : 10**(number[2]||'').length;
      const [top, bottom=1] = t.a.split('/').map(Number);
      // Compare by exact integers. All numerators and products are below 2^53.
      const key = Object.keys(t.traps).find(k=>{
        const [x,y=1]=k.split('/').map(Number);
        return n*y===d*x;
      });
      return {ok:n*bottom===top*d, key};
    }
    function draw(t) {
      illustration.replaceChildren();
      illustration.hidden = true;
      if (!t.marks && !t.letters) return;
      illustration.hidden = false;
      if (t.letters) {
        // Same scalene triangle, two different pairs of highlighted sides.
        // Every label is attached to its actual endpoint.
        const v=[[34,138],[97,28],[256,138]];
        const order = t.letters==='KLM' ? [0,1,2] : [2,0,1];
        const ns='http://www.w3.org/2000/svg';
        function svg(name,attrs) {
          const node=document.createElementNS(ns,name);
          for (const [k,val] of Object.entries(attrs)) node.setAttribute(k,val);
          return node;
        }
        const picture=svg('svg',{viewBox:'0 0 286 170',role:'img','aria-label':
          t.letters==='KLM'?'Выделены стороны KL и LM':'Выделены стороны AC и AB'});
        picture.append(svg('polygon',{points:v.join(' '),fill:'#edf5f2',stroke:'#576f73','stroke-width':2}));
        picture.append(svg('polyline',{points:order.map(i=>v[i]).join(' '),fill:'none',stroke:'#00655d','stroke-width':6,'stroke-linejoin':'round'}));
        [[12,157],[90,20],[261,157]].forEach(([x,y],i)=>{
          const label=svg('text',{x,y,fill:'#15343b','font-size':21,'font-weight':'bold'});
          label.textContent=t.letters[i];
          picture.append(label);
        });
        illustration.append(picture);
      } else {
        const [size,a,b]=t.marks;
        const row=document.createElement('div');
        row.className='minute-strip';
        row.style.gridTemplateColumns='repeat('+size+',1fr)';
        row.setAttribute('aria-hidden','true');
        for (let j=0;j<size;j++) {
          const part=document.createElement('span');
          part.className=j<a?'part-a':j<a+(b||0)?'part-b':'empty';
          row.append(part);
        }
        const caption=document.createElement('p');
        caption.textContent=b ? 'Целое разбито на '+size+' равных частей. Сначала выделено '+a+', затем ещё '+b+'.'
          : 'Вся полоска — прежняя цена. Штриховкой показана скидка. Каждая часть составляет '+100/size+'%.';
        illustration.append(row,caption);
      }
    }
    // The same parser, problems and geometry apply in both modes. In the
    // end-only mode store answers privately until the pupil submits the pair.
    const back=document.createElement('button');
    back.type='button';back.textContent='← К первой задаче';
    back.dataset.pupil='previous';
    const results=document.createElement('div');
    results.className='class-results';
    if(endOnly){
      help.remove();
      check.after(back);
      get('summary').after(results);
    }
    function start(focus) {
      const t=tasks[index];
      solved=false; mistake=false; hints=0;
      stage.textContent='Задание '+(index+1)+' из '+tasks.length;
      // Some practice titles suggest a method (e.g. checking by multiplication).
      get('title').textContent=endOnly?(t.letters?'Выбери ответ':'Запиши ответ'):t.title;
      get('text').textContent=t.q;
      answer.value=endOnly && attempts[index] ? attempts[index].raw : '';
      answer.disabled=false;
      get('unit').textContent=t.suffix;
      get('label').textContent=t.a.includes('/')?'Доля целого, например 2/5':t.suffix?'Ответ':'Значение x';
      answer.inputMode=t.a.includes('/')?'text':'decimal';
      group.replaceChildren();
      group.hidden=!t.letters;
      get('number').hidden=!!t.letters;
      if (t.letters) for (const letter of t.letters) {
        const choice=document.createElement('button');
        choice.type='button';choice.textContent=letter;
        choice.setAttribute('aria-pressed',String(letter===answer.value));
        choice.addEventListener('click',()=>{
          if(solved)return;
          for(const btn of group.children)btn.setAttribute('aria-pressed',String(choice===btn));
          answer.value=letter;
          message.textContent='';
        });
        group.append(choice);
      }
      check.hidden=false;help.hidden=false;next.hidden=true;clue.hidden=true;
      help.textContent='Подсказка';
      illustration.hidden=true;illustration.replaceChildren();
      message.textContent='';message.classList.remove('is-solved');
      get('summary').hidden=true;
      if (endOnly) {
        back.hidden=index===0;
        check.textContent=index===0?'Дальше →':'Сверить оба ответа';
        results.replaceChildren();
      }
      if (t.letters) draw(t);
      if (focus) get('title').focus();
    }
    function finish() {
      solved=true;
      const total=attempts.filter(a=>a.ok).length;
      stage.textContent=repeated?'Повтор тех же заданий':'Результат';
      get('title').textContent='Верных ответов — '+total+' из '+tasks.length;
      get('text').textContent='Объясни свой способ. Здесь проверены только ответы.';
      for (const el of [check, back, illustration, group, get('number')]) el.hidden=true;
      message.textContent='';
      for (const [i,t] of tasks.entries()){
        const {raw,ok}=attempts[i];
        const block=document.createElement('section');
        const label=document.createElement('strong');
        const question=document.createElement('p');
        const solution=document.createElement('p');
        label.textContent=(i+1)+'. Твой ответ — '+raw+(t.suffix?' '+t.suffix:'')+(ok?'. Верно.':'. Проверь решение.');
        question.textContent=t.q;
        solution.textContent=t.explain;
        block.append(question,label,solution);
        results.append(block);
      }
      next.hidden=false;
      next.textContent='Решить ещё раз';
      get('title').focus();
    }
    back.addEventListener('click',()=>{
      if(solved||index===0)return;
      attempts[index]={raw:answer.value};
      index--;
      start(true);
    });
    function submit() {
      if (solved) return;
      const t=tasks[index], raw=answer.value.trim(), result=read(raw,t);
      const first=group.hidden?answer:group.querySelector('button');
      message.classList.remove('is-solved');
      if (!result) {
        message.textContent=t.letters?'Сначала выбери вершину.':
          !raw?'Сначала запиши ответ.':/\/\s*0+$/.test(raw)?'На ноль делить нельзя. Проверь знаменатель.':
          t.a.includes('/')?'Запиши дробь через косую черту или десятичной дробью.':'Запиши только число без единиц.';
        first.focus();return;
      }
      if (endOnly) {
        attempts[index]={raw,ok:result.ok};
        if(index+1===tasks.length)finish();
        else {index++;start(true);}
        return;
      }
      if (!result.ok) {
        mistake=true;
        message.textContent=result.key?t.traps[result.key]:t.review||t.clue;
        draw(t); first.focus();return;
      }
      solved=true;answer.disabled=true;
      for (const btn of group.children)btn.disabled=true;
      attempts[index]=hints ? mistake?'после подсказки и исправления':'после подсказки'
        :mistake?'после исправления по отзыву'
        :repeated?'сразу при повторе':'с первой попытки без подсказки на экране';
      message.textContent='Верно. '+t.explain;
      message.classList.add('is-solved');
      help.hidden=true;clue.hidden=true;check.hidden=true;
      next.hidden=false; next.textContent=index+1<tasks.length?'Следующая задача →':'Решить ещё раз';
      if (index+1===tasks.length) {
        get('summary').hidden=false;
        get('summary').textContent=(repeated?'Повтор тех же заданий. ':'')+
          'Первое задание — '+attempts[0]+'. Второе — '+attempts[1]+
          '. Проверены только ответы. Объясни, почему твой способ работает.';
      }
      next.focus();
    }
    check.addEventListener('click',submit);
    answer.addEventListener('input',()=>{if(!solved)message.textContent=''});
    answer.addEventListener('keydown',e=>{
      if (e.key==='Enter' && !e.isComposing){ e.preventDefault();submit(); }
    });
    help.addEventListener('click',()=>{
      if(solved)return;
      const t=tasks[index];
      if (hints===2) {
        clue.hidden=!clue.hidden;
        if (t.marks) illustration.hidden=clue.hidden;
        help.textContent=clue.hidden?'Показать подсказки':'Скрыть подсказки';
        return;
      }
      hints++;
      clue.hidden=false;
      clue.textContent=hints===1?t.hint:t.hint+' '+t.clue;
      if (hints===2 || !t.marks) draw(t);
      help.textContent=hints===1?'Ещё один шаг':'Скрыть подсказки';
    });
    next.addEventListener('click',()=>{
      if(!solved)return;
      index=(index+1)%tasks.length;
      if(!index) {attempts.length=0; repeated=true;}
      start(true);
    });
    start(false);
  }
  function lessonFile(tasks) {
    // The teacher's question is text only, even when it includes the end of a
    // script element. Export only two pupil exercises. No external resources.
    const data=JSON.stringify(tasks).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    return '<!doctype html><html lang="ru"><head><meta charset="utf-8">'+
      '<meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<title>Два задания по математике · MathExam</title><style>'+
      'body{margin:0;padding:clamp(12px,4vw,40px);background:#f5f6ef}main{max-width:38rem;margin:auto;padding:clamp(14px,4vw,32px);background:white;border-radius:18px}footer{font:1rem/1.5 system-ui,sans-serif;color:#3b565c;margin:24px auto 0;max-width:38rem}'+
      cardCSS+'</style></head><body><main>'+card+'</main><footer>Два задания для самопроверки · MathExam<br>Здесь всё работает без интернета. Ответы учителю не отправляются.</footer>'+
      '<script>('+practice.toString()+')(document,'+data+');<\/script></body></html>';
  }
  const desk=document.createElement('section');
  desk.className='md-desk';
  desk.setAttribute('aria-labelledby','md-title');
  desk.innerHTML=layout;
  hero.id='teacher-start';
  const map=document.querySelector('.work-map');
  const author=document.createElement('div');
  author.className='md-feature';
  author.innerHTML='<div><span>Педагогический веб-кодинг</span><strong>Попробуйте редактор на пяти готовых темах</strong><p>Выберите тему, напишите подсказку и проверьте её в роли ученика. Готовый тренажёр можно скачать.</p></div><div><a href="#materialy-webcoding">Открыть редактор →</a><a href="#school-title">Перейти к курсу</a></div>';
  if(map){
    const school = document.getElementById('school-title');
    if (school) school.before(author);
    else map.after(author);
  }
  const mainTitle=hero.querySelector('#workshop-title');
  if(mainTitle)mainTitle.textContent='Как создать свой первый тренажёр';
  // Give the existing navigator a place of its own, clear of the editor.
  const assistant=document.getElementById('maxexam-public-assistant');
  const kicker=hero.querySelector('.work-label');
  if(kicker && assistant?.shadowRoot?.querySelector('.launcher[aria-expanded="false"]') && assistant.parentNode===document.body){
    const wrap=document.createElement('header');
    wrap.className='md-head';
    const style=document.createElement('style');
    style.textContent='@media screen{.launcher{position:static;width:auto;height:auto;min-height:44px;min-width:100px;gap:6px;border-radius:9px;padding:5px 10px;box-shadow:none;background:white;color:#00584f;border:1px solid #8bb5ac}.launcher:hover{background:#e2f5ec}.launcher-label{display:block;position:static;clip-path:none;width:auto;height:auto}.launcher-label strong{font-size:15px}.launcher-label>span,.launcher-mark{display:none}.panel{bottom:12px}}';
    assistant.shadowRoot.append(style);
    kicker.textContent='Для учителя';
    kicker.before(wrap);wrap.append(kicker,assistant);
  }
  const one = s => desk.querySelector(s);
  const issue=window.MathExamClassIssue?.mount(one('[data-panel="class"]'));
  const label = k => one('[data-md="'+k+'"]');
  const set = (k,v) => {label(k).textContent=v};
  let current = topics[0], option = 0;
  const edits = new Map();
  const hint=one('#md-hint');
  const letter=one('#md-letter');
  const transfer = document.createElement('button');
  transfer.type = 'button';
  transfer.textContent = 'Изменить обе задачи в конструкторе';
  transfer.addEventListener('click', () => {
    const source = exercise();
    if (!source) return;
    const tasks = source.map(({q,a,hint,explain,traps}) => {
      const [wrong,feedback] = Object.entries(traps)[0];
      return {question:q,answer:a,hint,explanation:explain,wrong,feedback};
    });
    try {
      sessionStorage.setItem('mathexam-from-lesson',JSON.stringify({title:current.name,tasks}));
      location.assign('/pedagogam/konstruktor/#from-lesson');
    } catch {
      set('result','Браузер не разрешил перенос. Скачайте текущую версию в HTML.');
    }
  });
  label('result').before(transfer);
  let copySerial=0;
  function pressed(selector, key, value) {
    desk.querySelectorAll(selector).forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[key]===value)));
  }
  function sheet(index) {
    option=index;
    copySerial++;
    const name = current.variants[index];
    const geometry=current.key==='treugolniki';
    const page = 1 + index * (geometry ? 2 : 1);
    const where = geometry?'страницы '+page+'–'+(page+1):'страница '+page;
    const pdf = '/pedagogam/materialy/'+current.slug+'/zadaniya.pdf#page='+page;
    label('pdf').href=pdf;
    label('answers').href='/pedagogam/materialy/'+current.slug+'/otvety.pdf';
    label('set').href='/pedagogam/materialy/'+current.slug+'/';
    pressed('[data-version]','version',String(index));
    const amount = current.key==='delenie'?'№ 1–8':current.key==='procenty'||current.key==='drobi'?'№ 1–5, задание 6 по желанию':'№ 1–6';
    letter.value='«'+current.title+'». Вариант '+name+', '+where+'. Выполни '+amount+'.\n'+current.instruct+'\nhttps://mathexam.space'+pdf;
    set('note','');
  }
  function select(topic) {
    current=topic;
    issue?.(topic);
    transfer.hidden = topic.key === 'treugolniki';
    label('choose').value=topic.key;
    const anchor=topic===topics[0]?'#materialy-webcoding':'#materialy-webcoding-'+topic.key;
    one('.md-code-link').href=anchor;
    author.querySelector('a').href=anchor;
    one('#md-prompt').value='Проверь, что в приложенном файле две задачи по теме «'+topic.name+'». Измени только вторую. '+topic.revise+' Обнови условие, проверку равных ответов, все сообщения об ошибках, обе подсказки и решение. Если есть рисунок, обнови его и подпись. Пустой ответ не засчитывай. Сохрани первую задачу, оформление и авторство MathExam. Верни весь HTML одним файлом для работы без интернета.';
    set('promptNote','');
    pressed('[data-topic]','topic',topic.key);
    for (const k of ['target','slip','say','listen','fresh','verify','activity']) set(k,topic[k]);
    set('related',topic.related+' →');
    label('related').href=topic.url;
    set('name',topic.title);
    set('question',topic.problems[0].q);
    set('label',topic.name+' · упражнение 1 из 2');
    hint.value=edits.get(topic.key)??topic.problems[0].hint;
    set('result','');
    const versions=one('.md-versions');
    versions.replaceChildren();
    current.variants.forEach((name,index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.dataset.version=String(index);
      button.textContent='Вариант '+name;
      button.addEventListener('click',()=>sheet(index));
      versions.append(button);
    });
    sheet(option<current.variants.length ? option : 0);
    for(const item of desk.querySelectorAll('details')) item.open=false;
    showContext();
  }
  function showContext() {
    const mode=one('[data-mode][aria-pressed="true"]')?.dataset.mode;
    set('context',current.grade+' · '+(mode==='error'?'вариант А, № '+current.num:
      mode==='sheet'?current.minutes:'два новых задания'));
  }
  function mode(next) {
    pressed('[data-mode]','mode',next);
    desk.querySelectorAll('[data-panel]').forEach(el=>{el.hidden=el.dataset.panel!==next});
    showContext();
  }
  function exercise() {
    const custom=hint.value.trim();
    if (!custom) {
      set('result','Напишите вопрос для ученика или верните пример.');
      hint.focus(); return null;
    }
    return [{...current.problems[0],hint:custom},current.problems[1]];
  }
  function preview(button, showHint) {
    const endOnly=!showHint && one('[name="class-hints"]:checked')?.value==='0';
    const tasks=showHint?exercise():current.problems;
    if (!tasks) return;
    const dialog=document.createElement('dialog');
    dialog.className='md-display ym-hide-content ym-disable-clickmap';
    dialog.setAttribute('aria-label','Задания для ученика');
    const back=document.createElement('button');
    back.type='button';back.className='md-back';back.textContent='← К материалам';
    const box=document.createElement('div');
    box.innerHTML=card;
    box.querySelector('input').classList.add('ym-disable-keys');
    dialog.append(back,box);
    document.body.append(dialog);
    practice(box,tasks,endOnly);
    if (showHint)box.querySelector('[data-pupil="help"]').click();
    back.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{
      dialog.remove();button.focus({preventScroll:true});
    },{once:true});
    dialog.showModal();
    if (showHint) box.querySelector('[data-pupil="clue"]').scrollIntoView({block:'nearest'});
  }
  function download(textOnly) {
    const tasks=exercise();
    if(!tasks)return;
    if(!window.URL?.createObjectURL) {
      set('result','В этом браузере скачивание недоступно. Упражнение можно показать на экране.');return;
    }
    const file=lessonFile(tasks);
    const url=URL.createObjectURL(new Blob([file],{type:textOnly?'text/plain;charset=utf-8':'text/html;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='mathexam-'+current.key+(textOnly?'.txt':'.html');
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    if(textOnly) {set('promptNote','В файле TXT тот же код, что и в HTML. Передайте его только после проверки.');return}
    set('result','Файл '+a.download+' подготовлен. Откройте его и попробуйте пустой, неверный и верный ответы перед уроком.');
  }
  function choose(topic,studio) {
    if(current!==topic)select(topic);
    const hash=studio?'#materialy-webcoding-'+topic.key:'#materialy-'+topic.key;
    try {history.replaceState(history.state,'',hash)} catch {}
  }
  function openTopic() {
    const found=topics.find(t=>location.hash==='#materialy-'+t.key);
    const studio=topics.find(t=>location.hash==='#materialy-webcoding-'+t.key);
    if(found||studio) select(found||studio);
    const target=found||location.hash==='#materialy'?desk:
      studio||location.hash==='#materialy-webcoding'?one('.md-studio'):
      location.hash==='#teacher-sets'?sets:
      location.hash==='#teacher-start'?hero:null;
    if (target)target.scrollIntoView({block:'start'});
  }
  for (const topic of topics) {
    const item=document.createElement('option');
    item.value=topic.key;item.textContent=topic.name;
    label('choose').append(item);
    const pick=document.createElement('button');
    pick.type='button';pick.id='materialy-'+topic.key;pick.dataset.topic=topic.key;
    pick.textContent=topic.name;
    pick.addEventListener('click',()=>choose(topic,false));
    one('.md-topics').append(pick);
  }
  desk.querySelectorAll('[data-mode]').forEach(el=>el.addEventListener('click',()=>mode(el.dataset.mode)));
  label('copy').addEventListener('click',async()=>{
    const serial=++copySerial;
    try {
      await navigator.clipboard.writeText(letter.value);
      if(serial===copySerial)set('note','Задание скопировано. Проверьте вариант перед отправкой.');
    } catch {
      if(serial!==copySerial)return;
      letter.focus();letter.select();
      set('note','Текст выделен. Скопируйте его вручную.');
    }
  });
  hint.addEventListener('input',()=>{edits.set(current.key,hint.value);set('result','')});
  label('reset').addEventListener('click',()=>{
    edits.delete(current.key);hint.value=current.problems[0].hint;set('result','Подсказка из примера восстановлена.');hint.focus();
  });
  for(const k of ['board','try']) {
    label(k).addEventListener('click',()=>preview(label(k),k==='try'));
  }
  label('choose').addEventListener('change',()=>{
    const topic=topics.find(t=>t.key===label('choose').value);
    if(topic)choose(topic,true);
  });
  label('promptCopy').addEventListener('click',async()=>{
    const selected=current;
    const field=one('#md-prompt');
    try {
      await navigator.clipboard.writeText(field.value);
      if(current===selected)set('promptNote','Запрос скопирован. Приложите ваш TXT с кодом к сообщению.');
    } catch {
      if(current!==selected)return;
      field.focus();field.select();set('promptNote','Текст выделен. Скопируйте его вручную.');
    }
  });
  label('download').addEventListener('click',()=>download(false));
  label('source').addEventListener('click',()=>download(true));
  mode('error');select(topics[0]);
  sets.id='teacher-sets';
  sets.before(desk);
  window.addEventListener('hashchange',openTopic);
  openTopic();
})();
