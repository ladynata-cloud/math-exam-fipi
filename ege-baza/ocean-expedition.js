(function () {
  'use strict';

  // The chart coordinates match the panoramic illustration (1440 × 687).
  const width = 1040;
  const height = 496;
  const detailZoom = 3.35;
  const atlas = 'ocean-atlas.webp?v=20261217-map';
  const regions = [
    {
      name: 'Поверхность океана', color: '#ffe6a9', label: [188, 26], plate: 'surface', places: [
        {
          name: 'Плавучая база', x: 126, y: 85, view: [90, 18],
          scene: 'Утреннее солнце освещает причал. Загрузи припасы, пока лодка у поверхности.',
          answer: 9,
          prompt: 'На лодку нужно погрузить 65 порций. В одной герметичной упаковке 8 порций. Сколько целых упаковок нужно взять?',
          hint: 'Сравни 8 × 8 с числом нужных порций.',
          explanation: 'В восьми упаковках 64 порции. Чтобы порций хватило, нужна девятая упаковка.'
        },
        {
          name: 'Мерный буй', x: 219, y: 78,
          scene: 'От базы тянется цепочка буёв. На первом проверяют единицы измерения перед спуском.',
          answer: 2400,
          prompt: 'От базы до последнего буя 2,4 км. Сколько это метров?',
          hint: 'В одном километре 1000 метров.',
          explanation: '2,4 × 1000 = 2400 м.'
        },
        {
          name: 'Журнал погружений', x: 320, y: 57,
          scene: 'На борту открыт журнал пробного спуска. В нём отмечена глубина в разные минуты.',
          answer: 19,
          prompt: 'На сколько метров глубина в 10:20 была больше, чем в 10:10?',
          table: [['Время', 'Глубина, м'], ['10:00', 12], ['10:10', 24], ['10:20', 43]],
          hint: 'Найди глубины в нужных строках и вычти меньшую из большей.',
          explanation: 'По журналу в 10:20 глубина была 43 м, а в 10:10 — 24 м. Разность 43 − 24 = 19 м.'
        }
      ]
    },
    {
      name: 'Коралловый риф', color: '#ffc5aa', label: [91, 133], plate: 'reef', places: [
        {
          name: 'Черепаший грот', x: 257, y: 163,
          scene: 'Черепаха проплывает над розовым рифом. Камера спускается вслед за ней к входу в грот.',
          answer: 10,
          prompt: 'Глубину камеры в метрах вычисляют по формуле d = 0,4t + 2, где t — время в секундах. На какой глубине камера через 20 секунд?',
          hint: 'Подставь 20 вместо t. Сначала выполни умножение.',
          explanation: '0,4 × 20 + 2 = 8 + 2 = 10 м.'
        },
        {
          name: 'Коралловый сад', x: 167, y: 199,
          scene: 'Между кораллами расчищают места для камеры. Рыбы уже собираются у нескольких из них.',
          answer: 3,
          prompt: 'Для съёмки наугад выбирают одну из 20 точек. Все точки равновероятны. Сейчас 7 точек подходят для наблюдения. Сколько из оставшихся точек нужно сделать подходящими, чтобы вероятность выбрать подходящую точку стала равна 1/2?',
          hint: 'Чтобы вероятность была равна 1/2, подходить должна половина всех точек.',
          explanation: 'Половина от 20 — это 10. Из них 7 уже подходят, остаётся 10 − 7 = 3 точки.'
        },
        {
          name: 'Развилка рифа', x: 76, y: 217,
          scene: 'У края рифа расходятся три тропы. Для каждой известны время и цена экскурсии.',
          answer: 22,
          prompt: 'Экскурсия должна длиться не меньше 30 минут. Сколько жетонов стоит самый дешёвый подходящий маршрут?',
          table: [['Маршрут', 'Время, мин', 'Цена, жетоны'], ['Короткий', 25, 18], ['Дальний', 35, 24], ['По гребню', 30, 22]],
          hint: 'Сначала исключи маршруты короче 30 минут. Затем сравни цены оставшихся.',
          explanation: 'Подходят дальний маршрут за 24 жетона и маршрут по гребню за 22. Дешевле маршрут за 22 жетона.'
        }
      ]
    },
    {
      name: 'Водоворот', color: '#97edff', label: [490, 40], plate: 'vortex', places: [
        {
          name: 'Граница течений', x: 402, y: 124,
          scene: 'Вода закручивается над лодкой. Глубиномер записывает, с какой скоростью идёт спуск.',
          answer: 8,
          prompt: 'На прямолинейном участке графика глубина за 4 минуты увеличилась с 36 до 68 м. На сколько метров в минуту увеличивалась глубина?',
          hint: 'Раздели изменение глубины на время.',
          explanation: 'Глубина увеличилась на 68 − 36 = 32 м за 4 минуты. За минуту она увеличивалась на 32 : 4 = 8 м.'
        },
        {
          name: 'Светящийся косяк', x: 495, y: 133,
          scene: 'У кромки водоворота мелькают прозрачные рыбы. В журнале есть одна надёжная примета.',
          answer: 2,
          prompt: 'Все прозрачные рыбы в этом косяке светятся. Какой вывод обязательно верен? Введи номер.',
          choices: ['Все светящиеся рыбы прозрачные.', 'Если рыба не светится, она непрозрачная.', 'Ни одна светящаяся рыба не бывает прозрачной.'],
          hint: 'Представь прозрачную рыбу. Может ли она не светиться?',
          explanation: 'Любая прозрачная рыба светится. Поэтому рыба, которая не светится, не может быть прозрачной. Верен вывод №2.'
        },
        {
          name: 'Песчаная терраса', x: 540, y: 200,
          scene: 'Под быстрым течением лежит ровная терраса. На плане её очертания нанесены на сетку.',
          answer: 20,
          prompt: 'Сторона клетки равна 1 м. Найди площадь закрашенного участка в квадратных метрах.',
          grid: ['111100', '111100', '111111', '111111'],
          gridLabel: 'Сетка 6 на 4 клетки. Закрашены все клетки, кроме квадрата 2 на 2 в правом верхнем углу.',
          hint: 'Посчитай площадь всего прямоугольника и вычти площадь вырезанного угла.',
          explanation: 'В прямоугольнике 6 × 4 = 24 клетки. В вырезе 2 × 2 = 4 клетки. Площадь участка 24 − 4 = 20 м².'
        }
      ]
    },
    {
      name: 'Затонувшие корабли', color: '#ffd696', label: [215, 285], plate: 'wreck', places: [
        {
          name: 'Карта фрегата', x: 228, y: 238,
          scene: 'Из песка выступает накренившийся фрегат. В архиве экспедиции сохранился его план.',
          answer: 36,
          prompt: 'На плане масштаба 1:200 длина корпуса корабля 18 см. Какова длина корабля в метрах?',
          hint: 'Один сантиметр на плане соответствует 200 см в действительности.',
          explanation: 'Длина корабля 18 × 200 = 3600 см, то есть 36 м.'
        },
        {
          name: 'Грузовой трюм', x: 126, y: 322,
          scene: 'За иллюминатором виден старый прямоугольный ящик. Водолазы измерили его изнутри.',
          answer: 120,
          prompt: 'Внутренние размеры прямоугольного ящика 60 см, 40 см и 50 см. Какова его вместимость в литрах?',
          hint: 'Умножь три размера. В одном литре 1000 см³.',
          explanation: '60 × 40 × 50 = 120 000 см³, или 120 л.'
        },
        {
          name: 'Мачта фрегата', x: 282, y: 371,
          scene: 'Сохранившуюся вертикальную мачту хотят закрепить тросом от палубы.',
          answer: 13,
          prompt: 'Трос соединяет точку на горизонтальной палубе с точкой на вертикальной мачте в 12 м над палубой. На палубе от основания мачты до крепления троса 5 м. Какова длина троса в метрах?',
          hint: 'Трос — гипотенуза прямоугольного треугольника с катетами 5 м и 12 м.',
          explanation: 'По теореме Пифагора длина троса равна √(5² + 12²) = √169 = 13 м.'
        }
      ]
    },
    {
      name: 'Атлантида', color: '#a3f3cd', label: [725, 181], plate: 'atlantis', places: [
        {
          name: 'Купол Атлантиды', x: 594, y: 170,
          scene: 'Над колоннами поднимаются два купола. Их радиусы подсказывают, как сравнить объёмы.',
          answer: 8,
          prompt: 'Два купола имеют форму полушарий. Радиус большего в два раза больше радиуса меньшего. Во сколько раз больше объём большего купола?',
          hint: 'Объём подобных тел меняется в куб коэффициента подобия.',
          explanation: 'Радиус увеличили в 2 раза. Объём увеличился в 2³ = 8 раз.'
        },
        {
          name: 'Зал мерных чаш', x: 663, y: 247,
          scene: 'За каменной аркой стоят мерные чаши. В одной из них осталось немного воды.',
          answer: 0.55,
          prompt: 'В чаше было 3/4 л воды. Из неё вылили 1/5 л. Сколько литров осталось? Запиши ответ десятичной дробью.',
          hint: 'Приведи дроби 3/4 и 1/5 к знаменателю 20.',
          explanation: '3/4 − 1/5 = 15/20 − 4/20 = 11/20 = 0,55 л.'
        },
        {
          name: 'Мозаика Атлантиды', x: 749, y: 232,
          scene: 'Перед светящимися воротами из-под ила проступает узор. Видна только часть плиток.',
          answer: 70,
          prompt: 'После чистки видно 60% мозаики Атлантиды. Это 42 плитки. Сколько плиток во всей мозаике?',
          hint: 'Запиши 60% десятичной дробью. Раздели число видимых плиток на эту дробь.',
          explanation: 'Если 0,6 от числа плиток равно 42, то всего плиток 42 : 0,6 = 70.'
        }
      ]
    },
    {
      name: 'Логово чудовищ', color: '#e6cbff', label: [888, 65], plate: 'cavern', places: [
        {
          name: 'След морского змея', x: 860, y: 137, view: [816, 139],
          scene: 'В дальней пещере мелькнул морской змей. На камне осталась светящаяся надпись.',
          answer: 16,
          prompt: 'На камне выбито выражение √64 + 2³. Найди его значение.',
          hint: 'Сначала найди квадратный корень из 64 и куб двойки.',
          explanation: '√64 = 8 и 2³ = 8. Значит, сумма равна 16.'
        },
        {
          name: 'Камера эха', x: 978, y: 166,
          scene: 'Среди фиолетовых медуз звук отражается от стен грота. По эху можно узнать время.',
          answer: 7,
          prompt: 'У логова чудовищ лодка поймала эхо. Компьютер записал уравнение 3x + 8 = 29, где x — время прихода эха в секундах. Через сколько секунд пришло эхо?',
          hint: 'Вычти 8 из обеих частей уравнения, затем раздели обе части на 3.',
          explanation: 'Из 3x + 8 = 29 получаем 3x = 21 и x = 7.'
        },
        {
          name: 'Подводный разлом', x: 940, y: 251,
          scene: 'Лодка подходит к выходу из пещеры. Метки на скале отсчитывают от уровня лодки.',
          answer: -2,
          prompt: 'Для прохода подходит метка x, удовлетворяющая условию −5 < x ≤ 1. Какая из четырёх меток подходит: −5, −2, 2 или 5?',
          hint: 'Подходящее число должно быть строго больше −5 и не больше 1.',
          explanation: '−5 исключаем из-за строгого неравенства. 2 и 5 больше 1. Подходит −2.'
        }
      ]
    },
    {
      name: 'Марианская впадина', color: '#baf4b4', label: [883, 291], plate: 'trench', places: [
        {
          name: 'Зонд у кромки', x: 800, y: 325,
          scene: 'На краю впадины экспедиция переходит в батискаф. Для запуска зонда нужен код.',
          answer: 3,
          prompt: 'Код зонда — трёхзначное число 4□2, которое делится на 9. Какую цифру нужно вписать вместо квадрата?',
          hint: 'Чтобы число делилось на 9, сумма его цифр должна делиться на 9.',
          explanation: 'У известных цифр сумма 4 + 2 = 6. Не хватает цифры 3, чтобы получить сумму 9.'
        },
        {
          name: 'Спуск батискафа', x: 690, y: 386, view: [942, 375],
          scene: 'В темноте мерцает сигнал зонда. Он поднимается навстречу спускающемуся батискафу.',
          answer: 12,
          prompt: 'Батискаф с глубины 6000 м спускается на 30 м/мин, а зонд с глубины 6600 м поднимается на 20 м/мин. Через сколько минут они окажутся на одной глубине?',
          hint: 'На сколько метров уменьшается разность глубин за одну минуту?',
          explanation: 'Между батискафом и зондом 600 м по вертикали. Разность глубин уменьшается на 30 + 20 = 50 м в минуту, поэтому они окажутся на одной глубине через 600 : 50 = 12 минут.'
        },
        {
          name: 'Сад чёрных курильщиков', x: 875, y: 445,
          scene: 'У дна поднимаются струи горячей воды. На каменной гряде прокладывают ряд фонарей.',
          answer: 15,
          prompt: 'В первом ряду 8 фонарей, между соседними фонарями 6 м. Во втором ряду такой же длины фонари будут через 3 м. Сколько фонарей во втором ряду, если они стоят на обоих концах?',
          hint: 'Между восемью фонарями семь промежутков. Найди длину ряда, затем посчитай новые промежутки.',
          explanation: 'Длина ряда 7 × 6 = 42 м. Во втором ряду 42 : 3 = 14 промежутков и на один фонарь больше — 15.'
        }
      ]
    }
  ];

  const waypoints = regions.flatMap((region, index) => region.places.map(place => ({
    ...place, region, deep: index === regions.length - 1
  }))).map((point, index) => ({ ...point, index }));
  const escape = value => String(value).replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));
  const coordinates = (x, y) => '--x:' + x / width * 100 + '%;--y:' + y / height * 100 + '%';
  const markerStyle = place => coordinates(place.x, place.y) + ';--ocean-accent:' + place.region.color;
  const detailCenter = place => place.view || [place.x, place.y];
  // Each plate has three equal panoramas. Show the middle 10/11 of a row
  // so fractional pixel rounding cannot bleed the adjacent shot into view.
  const detailStyle = place => coordinates(...detailCenter(place)) +
    ';--ocean-accent:' + place.region.color +
    ';--ocean-plate:url(/ege-baza/dive/' + place.region.plate + '.webp)' +
    ';--ocean-row:' + [2.174, 50, 97.826][place.index % 3] + '%';

  let selected = 0;
  let motionChoice;

  function markup(tasks) {
    if (tasks.length !== waypoints.length || tasks.some((task, index) => task.pos !== index + 1)) return '';
    const place = waypoints[selected];
    return `<section class="ocean-expedition" aria-labelledby="ocean-expedition-title" style="--ocean-detail-size:${detailZoom * 100}%">
      <div class="ocean-expedition-header">
        <div><h2 id="ocean-expedition-title">Подводная экспедиция</h2><p>Выбери точку погружения и открой один из 21 номеров ЕГЭ.</p></div>
        <button class="ocean-expedition-motion" type="button" hidden>
          <span class="ocean-expedition-motion-label">Пауза анимации</span>
          <span class="ocean-expedition-motion-icon" aria-hidden="true"></span>
        </button>
      </div>
      <div class="ocean-expedition-chart">
        <div class="ocean-expedition-world">
          <img class="ocean-expedition-atlas" src="${atlas}" width="1440" height="687" alt="" decoding="async">
          <canvas aria-hidden="true"></canvas>
          <div class="ocean-expedition-regions" aria-hidden="true">
            ${regions.map(region => `<span style="${coordinates(...region.label)};--ocean-accent:${region.color}"
              data-current="${region === place.region}">${region.name}</span>`).join('')}
          </div>
          <div class="ocean-expedition-pins" role="group" aria-label="Точки погружения №1–21">
            ${waypoints.map((point, index) => `<button type="button" class="ocean-expedition-pin"
              style="${markerStyle(point)}" data-ocean-point="${index}" aria-pressed="${index === selected}"
              tabindex="${index === selected ? 0 : -1}" aria-label="№${index + 1} · ${point.name} · ${escape(tasks[index].title)}">
              <span aria-hidden="true">${index + 1}</span>
            </button>`).join('')}
          </div>
          <span class="ocean-expedition-mobile-pin" aria-hidden="true" style="${markerStyle(place)}">${selected + 1}</span>
        </div>
      </div>
      <div class="ocean-expedition-controls">
        <button type="button" class="ocean-expedition-zoom">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="6.2"/><path d="M13 13L18 18M6 8.5H11"/><path class="ocean-zoom-plus" d="M8.5 6V11"/>
          </svg>
          <span>Приблизить</span>
        </button>
        <label class="ocean-expedition-select">Точка погружения
          <select>
            ${regions.map(region => `<optgroup label="${region.name}">
              ${waypoints.filter(point => point.region === region).map(({ index, name }) => `<option value="${index}"
                ${index === selected ? 'selected' : ''}>№${index + 1} · ${name}</option>`).join('')}
            </optgroup>`).join('')}
          </select>
        </label>
        <div class="ocean-expedition-step" role="group" aria-label="По порядку">
          <button type="button" data-ocean-step="-1" aria-label="Предыдущая точка">←</button>
          <button type="button" data-ocean-step="1" aria-label="Следующая точка">→</button>
        </div>
      </div>
      <div class="ocean-expedition-info">
        <div class="ocean-expedition-scene" aria-hidden="true" style="${detailStyle(place)}"><canvas></canvas></div>
        <div class="ocean-expedition-info-copy">${waypointMarkup(tasks, selected)}</div>
      </div>
      <span class="ocean-expedition-announcement" role="status"></span>
    </section>`;
  }

  function missionVisual(place) {
    if (place.table) {
      const [head, ...rows] = place.table;
      return `<table class="ocean-expedition-table"><thead><tr>${head.map(cell => `<th scope="col">${cell}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    if (place.choices) {
      return `<ol class="ocean-expedition-choices">${place.choices.map(choice => `<li>${choice}</li>`).join('')}</ol>`;
    }
    if (place.grid) {
      return `<div class="ocean-expedition-grid" role="img" aria-label="${place.gridLabel}">
        ${[...place.grid.join('')].map(cell => `<span data-filled="${cell}" aria-hidden="true"></span>`).join('')}
      </div>`;
    }
    return '';
  }

  function waypointMarkup(tasks, index) {
    const place = waypoints[index];
    const task = tasks[index];
    const progress = Number.isInteger(task.independent)
      ? `<p class="ocean-expedition-progress">Самостоятельно решено тем: ${task.independent} из ${task.total}</p>`
      : '';
    return `<div class="ocean-expedition-station" style="--ocean-accent:${place.region.color}">
      <p class="ocean-expedition-region">${place.region.name} <span aria-hidden="true">·</span> <span class="ocean-expedition-craft">${place.deep ? 'Батискаф' : 'Подводная лодка'}</span></p>
      <h3>${place.name}</h3><p class="ocean-expedition-description">${place.scene}</p>
      <a class="ocean-expedition-task" href="${escape(task.href)}" aria-label="Открыть задание №${task.pos} · ${escape(task.title)}">
        <span class="ocean-expedition-task-number">№${task.pos}</span><span>${escape(task.title)}</span><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13L13 3M4 3H13V12"/></svg>
      </a>
      ${progress}
    </div>
    <details class="ocean-expedition-mission">
      <summary>Задача экспедиции <span>№${task.pos}</span></summary>
      <p id="ocean-expedition-mission-prompt">${place.prompt}</p>
      ${missionVisual(place)}
      <form data-ocean-mission>
        <label>Ответ <input name="answer" inputmode="${place.answer < 0 ? 'text' : 'decimal'}" autocomplete="off" aria-describedby="ocean-expedition-mission-prompt"></label>
        <button type="submit">Проверить</button>
      </form>
      <p role="status" data-ocean-mission-feedback></p>
    </details>`;
  }

  function mount(main, tasks) {
    const section = main.querySelector('.ocean-expedition');
    if (!section) return () => {};
    const chart = section.querySelector('.ocean-expedition-chart');
    const canvas = chart.querySelector('canvas');
    const image = chart.querySelector('img');
    const zoom = section.querySelector('.ocean-expedition-zoom');
    const world = chart.querySelector('.ocean-expedition-world');
    const context = craft && typeof CanvasRenderingContext2D === 'function' ? canvas.getContext('2d') : null;
    const pins = [...section.querySelectorAll('[data-ocean-point]')];
    const regionLabels = [...section.querySelectorAll('.ocean-expedition-regions span')];
    const mobilePin = section.querySelector('.ocean-expedition-mobile-pin');
    const info = section.querySelector('.ocean-expedition-info');
    const detail = info.querySelector('.ocean-expedition-scene');
    const detailCanvas = detail.querySelector('canvas');
    const copy = info.querySelector('.ocean-expedition-info-copy');
    const drawEnvironment = context && globalThis.EgeBazaOceanMotion?.create(image, width, height);
    const detailContext = context && detailCanvas.getContext('2d');
    const announcement = section.querySelector('.ocean-expedition-announcement');
    const motion = section.querySelector('.ocean-expedition-motion');
    const motionLabel = motion.querySelector('.ocean-expedition-motion-label');
    const selector = section.querySelector('select');
    const previous = section.querySelector('[data-ocean-step="-1"]');
    const next = section.querySelector('[data-ocean-step="1"]');
    const preference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    const paused = () => motionChoice ?? preference?.matches ?? false;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let chartWidth = canvas.clientWidth;
    let position = craftPosition(waypoints[selected], chartWidth);
    let origin = position;
    let destination = position;
    let departed = 0;
    let duration = 0;
    let animation = 0;
    let lastTime = 0;
    let time = 0;
    let chartVisible = true;
    let detailVisible = Boolean(detailContext);

    function updateMotionControl(isPaused) {
      const state = String(isPaused);
      if (motion.dataset.paused === state) return;
      motion.dataset.paused = state;
      world.dataset.paused = state;
      motionLabel.textContent = isPaused ? 'Включить анимацию' : 'Пауза анимации';
      motion.title = motionLabel.textContent;
    }

    function paint(now, refresh = false) {
      animation = 0;
      const showChart = context && canvas.width && canvas.height && (chartVisible || refresh);
      const showDetail = detailContext && detailCanvas.width && detailCanvas.height && (detailVisible || refresh);
      if (!showChart && !showDetail) return;
      const dt = lastTime ? Math.min(40, now - lastTime) : 0;
      // Cap idle motion on high-refresh screens. Selection travel stays smooth.
      if (!refresh && dt < (duration ? 14 : 30)) {
        animation = requestAnimationFrame(paint);
        return;
      }
      lastTime = now;
      const playing = !paused();
      updateMotionControl(!playing);
      if (playing) time += dt / 1000;
      const point = waypoints[selected];
      if (duration) {
        const progress = playing ? Math.min(1, (time - departed) / duration) : 1;
        const ease = progress * progress * (3 - 2 * progress);
        position = origin.map((v, i) => v + (destination[i] - v) * ease);
        if (progress === 1) duration = 0;
      }
      if (showChart) {
        context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
        context.clearRect(0, 0, width, height);
        drawEnvironment?.(time, position, context);
        drawRoute(context, time, position, point);
      }
      if (showDetail) paintDetail(detailContext, detailCanvas, time, point);
      if (playing && (chartVisible || detailVisible) && !document.hidden) animation = requestAnimationFrame(paint);
    }

    function refreshMotion() {
      if (!context) return;
      cancelAnimationFrame(animation);
      lastTime = 0;
      paint(performance.now(), true);
    }

    function resize() {
      if (chartWidth !== canvas.clientWidth) {
        chartWidth = canvas.clientWidth;
        position = destination = craftPosition(waypoints[selected], chartWidth);
        duration = 0;
      }
      const scale = Math.min(devicePixelRatio || 1, 2);
      for (const surface of detailContext ? [canvas, detailCanvas] : [canvas]) {
        const w = Math.round(surface.clientWidth * scale);
        const h = Math.round(surface.clientHeight * scale);
        if (w !== surface.width || h !== surface.height) {
          surface.width = w;
          surface.height = h;
        }
      }
      refreshMotion();
    }

    function updateControls() {
      const place = waypoints[selected];
      for (const [index, pin] of pins.entries()) {
        pin.setAttribute('aria-pressed', String(index === selected));
        pin.tabIndex = index === selected ? 0 : -1;
      }
      for (const [index, label] of regionLabels.entries()) label.dataset.current = String(regions[index] === place.region);
      // Center the magnified view between the destination and its mooring.
      const [x, y] = craftPosition(place);
      world.style.cssText = coordinates((x + place.x) / 2, (y + place.y) / 2);
      mobilePin.style.cssText = markerStyle(place);
      mobilePin.textContent = selected + 1;
      selector.value = selected;
      previous.setAttribute('aria-disabled', String(selected === 0));
      next.setAttribute('aria-disabled', String(selected === waypoints.length - 1));
    }

    function choose(index) {
      if (index === selected || !waypoints[index]) return;
      selected = index;
      origin = position;
      destination = craftPosition(waypoints[selected], chartWidth);
      departed = time;
      duration = .45 + Math.hypot(destination[0] - origin[0], destination[1] - origin[1]) / 1150;
      updateControls();
      detail.style.cssText = detailStyle(waypoints[selected]);
      copy.innerHTML = waypointMarkup(tasks, selected);
      announcement.textContent = '№' + tasks[index].pos + ' · ' + waypoints[index].name + ' · ' + tasks[index].title;
      refreshMotion();
    }

    for (const pin of pins) pin.addEventListener('click', () => choose(Number(pin.dataset.oceanPoint)), options);
    const keys = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
    section.querySelector('.ocean-expedition-pins').addEventListener('keydown', event => {
      let index;
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = waypoints.length - 1;
      else if (Object.hasOwn(keys, event.key)) index = selected + keys[event.key];
      else return;
      event.preventDefault();
      if (!waypoints[index]) return;
      choose(index);
      pins[index].focus();
    }, options);
    for (const step of [previous, next]) step.addEventListener('click', () => choose(selected + Number(step.dataset.oceanStep)), options);
    zoom.addEventListener('click', () => {
      const close = section.dataset.close !== 'true';
      section.dataset.close = String(close);
      zoom.querySelector('span').textContent = close ? 'Вся карта' : 'Приблизить';
      if (context) resize();
    }, options);
    selector.addEventListener('change', () => choose(Number(selector.value)), options);
    info.addEventListener('submit', event => {
      if (!event.target.matches('[data-ocean-mission]')) return;
      event.preventDefault();
      const { answer, hint, explanation } = waypoints[selected];
      const raw = event.target.elements.answer.value.trim().replace(/^−/, '-').replace(',', '.');
      const feedback = info.querySelector('[data-ocean-mission-feedback]');
      const valid = /^[+-]?\d+(?:\.\d+)?$/.test(raw);
      const correct = valid && Number(raw) === answer;
      feedback.dataset.result = correct ? 'correct' : 'retry';
      feedback.textContent = correct ? 'Верно. ' + explanation : valid ? hint : 'Введи число в поле «Ответ».';
    }, options);
    motion.addEventListener('click', () => { motionChoice = !paused(); refreshMotion(); }, options);
    preference?.addEventListener?.('change', () => { motionChoice = undefined; refreshMotion(); }, options);
    document.addEventListener('visibilitychange', refreshMotion, options);
    updateControls();

    const sizeObserver = context && typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    const viewObserver = context && typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.target === chart) chartVisible = entry.isIntersecting;
          else detailVisible = entry.isIntersecting;
        }
        refreshMotion();
      })
      : null;
    if (context) {
      motion.hidden = false;
      for (const surface of detailContext ? [chart, detail] : [chart]) {
        sizeObserver?.observe(surface);
        viewObserver?.observe(surface);
      }
      if (!sizeObserver) window.addEventListener('resize', resize, options);
      image.addEventListener('load', refreshMotion, { ...options, once: true });
      resize();
    }
    return () => {
      listeners.abort();
      sizeObserver?.disconnect();
      viewObserver?.disconnect();
      if (animation) cancelAnimationFrame(animation);
    };
  }

  function light(ctx, x, y, radius, color, intensity) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(.34, color + '72');
    glow.addColorStop(1, color + '00');
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * intensity;
    ellipse(ctx, x, y, radius, radius, glow);
    ctx.globalAlpha = alpha;
  }

  function bubble(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#c1fffaad';
    ctx.lineWidth = .8;
    ctx.stroke();
    ellipse(ctx, x - r * .35, y - r * .45, r * .32, r * .23, '#f6ffff');
    ctx.restore();
  }

  // Positions within the art, before the 110% crop. One set of light sources
  // per shot, from the base's sunrise to the lights along the thermal vents.
  const lights = [
    [[473, 68], [67, 61]], [[137, 48], [240, 91]], [[54, 38], [387, 206]],
    [[374, 91]], [[340, 72]], [[257, 85]],
    [[240, 119]], [[157, 97], [251, 120]], [[125, 209]],
    [[106, 105], [79, 119]], [[284, 131]], [[310, 145]],
    [[303, 56], [340, 148]], [[183, 156], [364, 162]], [[263, 97], [259, 180]],
    [[92, 179], [364, 107]], [[143, 58], [402, 83], [187, 142]], [[476, 72], [179, 183]],
    [[174, 52], [182, 122]], [[253, 90], [253, 189]], [[51, 134], [119, 163], [159, 184]]
  ];

  function surfaceDetail(ctx, t, shot) {
    if (shot === 2) return;
    for (let i = 0; i < 34; i++) {
      const phase = (t * .53 + i * .31) % 1;
      const x = (i * 137 + 12 * phase) % 512;
      const y = 166 + i * 47 % 85 + 2 * Math.sin(t * 2 + i);
      const size = Math.sin(phase * Math.PI);
      ctx.globalAlpha = size * .84;
      ellipse(ctx, x, y, (2 + i % 9) * size, .95, '#fffad9');
    }
    ctx.globalAlpha = 1;
    if (shot === 1) {
      light(ctx, 137, 48, 55, '#ff9f33', .83 * Math.pow(Math.cos(t * 1.6), 8));
      return;
    }
    // A changing angle of attack, with a longer glide than upstroke.
    for (let i = 0; i < 3; i++) {
      const u = (t / 26 + i * .045) % 1;
      const x = u * 610 - 38;
      const y = 49 - 24 * Math.sin(u * 3.14) + 8 * Math.sin(i * 5 + u * 10);
      const tip = 4 * Math.sin(t * 5 + i * 4) ** 3;
      ctx.beginPath();
      ctx.moveTo(x - 11, y + tip);
      ctx.quadraticCurveTo(x - 4, y - 4, x, y + 1);
      ctx.quadraticCurveTo(x + 4, y - 4, x + 11, y + tip);
      ctx.lineWidth = 1.45;
      ctx.strokeStyle = '#122c46';
      ctx.stroke();
    }
  }

  function currentDetail(ctx, t, shot) {
    if (shot === 6) {
      ctx.save();
      ctx.translate(240, 118);
      ctx.scale(1, .53);
      ctx.rotate(-.36);
      for (let i = 0; i < 24; i++) {
        const u = (i / 24 + t / 5) % 1;
        const a = i * 2.4 - 9 * u;
        ctx.beginPath();
        for (let n = 0; n <= 16; n++) {
          const angle = a + n * .045;
          const r = 20 + 212 * (1 - u) + n * .85;
          ctx.lineTo(r * Math.cos(angle), r * Math.sin(angle));
        }
        ctx.strokeStyle = '#deffff';
        ctx.globalAlpha = .45 * Math.sin(Math.PI * u);
        ctx.lineWidth = 1 + i % 3;
        ctx.stroke();
      }
      ctx.restore();
    } else if (shot === 16 || shot === 18 || shot === 19) {
      // Sound spreads from the echo chamber, then from the probe.
      const [x, y] = lights[shot].at(-1);
      for (let i = 0; i < 3; i++) {
        const k = (t / 3.2 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(x, y, 14 + 120 * k, 0, Math.PI * 2);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#b5e9fc';
        ctx.globalAlpha = .61 * (1 - k);
        ctx.stroke();
      }
    } else if (shot === 20) {
      for (let i = 0; i < 30; i++) {
        const u = (t * .25 + i * .13) % 1;
        const x = (i % 2 ? 375 : 216) + Math.sin(t + i + 6 * u) * u * 45;
        light(ctx, x, 140 - u * 166, 9 + u * 36, '#8afff5', .23 * Math.sin(Math.PI * u));
      }
    } else if (shot === 3 || shot === 4 || shot === 5 || shot === 7 || shot === 11 || shot === 12) {
      // Small fish swim in loose formation across the foreground.
      const center = 740 * ((t / 18 + shot * .369) % 1) - 110;
      for (let i = 0; i < 7; i++) {
        const x = center - 23 * (i % 4) + 6 * Math.sin(t + i);
        const y = 171 + i * 13 % 47 + 16 * Math.sin(i * .67 + t * .62);
        const flick = Math.sin(i + t * 10);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(.14 * Math.cos(i * .67 + t * .62));
        ctx.scale(.55 + (i % 3) * .21, .7 + i % 2 * .3);
        ctx.fillStyle = '#054362';
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-14, -4 + 2 * flick);
        ctx.lineTo(-14, 4 - 2 * flick);
        ctx.fill();
        ellipse(ctx, 0, 0, 9, 3.6, '#054362');
        ellipse(ctx, 1, -.9, 8.2, 2.5, shot === 7 ? '#98eaf7' : '#ffc35f');
        ellipse(ctx, 5, -.8, 1, 1, '#02253c');
        ctx.restore();
      }
    }
  }

  function paintDetail(ctx, surface, time, point) {
    ctx.save();
    ctx.setTransform(surface.width / 512, 0, 0, surface.height / 256, 0, 0);
    ctx.clearRect(0, 0, 512, 256);
    ctx.translate(-25.6, -12.8);
    ctx.scale(1.1, 1.1);
    const shot = point.index;
    if (shot < 3) surfaceDetail(ctx, time, shot);
    else currentDetail(ctx, time, shot);
    const color = shot < 3 || shot >= 18 ? '#ffcf73' : shot === 16 ? '#ffb8fa' : '#9efbf8';
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 1;
    for (const [x, y] of lights[shot]) {
      const shine = .5 + .5 * Math.sin(time * 2.4 + x);
      light(ctx, x, y, 26 + 33 * shine, color, .19 + .53 * shine);
    }
    if (shot >= 2) {
      for (let i = 0; i < 50; i++) {
        const k = (i * .139 + time * (.032 + .01 * (i % 5))) % 1;
        const x = (i * 191 + shot * 51) % 512 + 9 * Math.sin(i + k * 9);
        const y = 260 * (1 - k);
        const alpha = Math.sin(Math.PI * k);
        if (i % 5 === 0 && shot !== 2 && shot !== 13) {
          bubble(ctx, x, y, 1.5 + i % 3, alpha);
        } else {
          ctx.globalAlpha = alpha * (.46 + .38 * Math.sin(time * 2 + i));
          ellipse(ctx, x, y, .75 + i % 3 * .35, 1.1, '#e2ffff');
        }
      }
    }
    ctx.restore();
  }

  // Moorings leave the flag, place name and subject of the illustration clear.
  // The last three include a separate descent point for the bathyscaphe.
  const moorings = [
    [181, 117], [296, 106], [394, 69], [326, 169], [93, 177], [55, 270],
    [380, 182], [467, 182], [462, 228], [305, 212], [63, 366], [361, 386],
    [570, 110], [589, 266], [810, 196], [845, 209], [920, 215], [860, 250],
    [566, 292, 734, 326], [555, 309, 627, 399], [642, 326, 807, 435]
  ];
  function craftPosition(point, pixels = width) {
    const [x, y, bathX = x, bathY = y] = moorings[point.index];
    const position = [x, y, Number(point.deep), bathX, bathY];
    if (pixels > 0 && pixels < 500) {
      // The mobile pin is in CSS pixels, while the craft scales with the map.
      const dx = bathX - point.x, dy = bathY - point.y;
      const radius = 14 * width / pixels + (point.deep ? 25 : 40);
      const gap = Math.max(0, radius / Math.hypot(dx, dy) - 1);
      const index = point.deep ? 3 : 0;
      position[index] = Math.max(52, Math.min(width - 52, bathX + dx * gap));
      position[index + 1] = Math.max(35, Math.min(height - 27, bathY + dy * gap));
    }
    return position;
  }

  const path = shape => new Path2D(shape);
  const craft = typeof Path2D === 'function' ? {
    hull: path('M-43 -3 Q-39 -13 -21 -17 C-5 -21 24 -22 36 -12 C48 -3 44 13 29 17 Q-2 25 -29 15 Q-39 12 -43 6Z'),
    keel: path('M-40 7 Q-18 14 17 11 Q39 10 42 1 Q42 18 20 19 Q-30 23 -40 7Z'),
    beam: path('M39 -2 L168 -15 L158 58 L39 7Z'),
    tail: path('M-36 -4 L-51 -20 L-58 -20 L-54 0 L-56 15 L-49 15 L-36 8Z'),
    cabin: path('M-18 -15 L-15 -25 Q-15 -28 -10 -28 H4 Q9 -28 11 -17Z'),
    runner: path('M-12 16 L-15 22 L17 22 L14 16'),
    highlight: path('M-33 -10 Q-10 -21 20 -15 Q-12 -14 -33 -10Z')
  } : null;

  function fill(ctx, color, shape, outline) {
    ctx.fillStyle = color;
    ctx.fill(shape);
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.7;
      ctx.stroke(shape);
    }
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function metal(ctx, top, bottom, colors) {
    const paint = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    return paint;
  }

  const brass = ['#fffddc', '#ffd25b', '#ffae14', '#c7780a', '#713c1d'];
  const steel = ['#d4fff7', '#85afbc', '#244359', '#102334', '#82a8ad'];

  function glass(ctx, x, y, radius) {
    ellipse(ctx, x, y, radius + 3.6, radius + 3.6, '#442627');
    ellipse(ctx, x, y, radius + 2.4, radius + 2.4, metal(ctx, y - radius, y + radius, steel));
    const dome = ctx.createRadialGradient(x - radius * .29, y - radius * .4, 0, x, y, radius);
    dome.addColorStop(0, '#bafcff');
    dome.addColorStop(.28, '#31c4df');
    dome.addColorStop(.74, '#043657');
    dome.addColorStop(1, '#0a1c37');
    ellipse(ctx, x, y, radius, radius, dome);
    ellipse(ctx, x - .28 * radius, y - .49 * radius, radius * .34, radius * .15, '#e9ffff');
    ellipse(ctx, x + .47 * radius, y + .34 * radius, radius * .14, radius * .14, '#66cdda');
  }

  function lamp(ctx, t, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-40, -3);
    const beam = ctx.createLinearGradient(40, 2, 161, 12);
    beam.addColorStop(0, '#ffffbdc9');
    beam.addColorStop(.4, '#fff7a852');
    beam.addColorStop(1, '#ffffa500');
    fill(ctx, beam, craft.beam);
    ellipse(ctx, 40, 3, 5.5, 6, '#6c4617');
    ellipse(ctx, 42, 3, 3, 4.5, '#fffedd');
    light(ctx, 44, 3, 19 + 2 * Math.sin(t * 3), '#fff390', .87);
    ctx.restore();
  }

  function vessel(ctx, position, time, point) {
    const [x, baseY, deployment, anchorX, anchorY] = position;
    const y = baseY + 2.6 * Math.sin(time * 1.7);
    const facing = point.x < moorings[point.index][0] ? -1 : 1;
    const swing = Math.sin(time * 1.38);
    const bathX = anchorX + 4 * swing * deployment;
    const bathY = y + 11 + (anchorY - baseY) * deployment;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (deployment > .01) {
      ctx.beginPath();
      ctx.moveTo(x, y + 9);
      ctx.quadraticCurveTo(x + swing * 14, bathY + 8, bathX, bathY);
      ctx.strokeStyle = '#0a2345';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#d5e0d0';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.save();
      ctx.translate(bathX, bathY);
      ctx.scale(.96 * deployment, .96 * deployment);
      ctx.rotate(.07 * swing);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffdf85';
      ctx.stroke(craft.runner);
      ellipse(ctx, 0, 0, 22, 20, '#142a46');
      ellipse(ctx, 0, 0, 20, 18, metal(ctx, -18, 18, brass));
      glass(ctx, 2, -1, 11.3);
      lamp(ctx, time, 15, 11, .42 + swing * .09);
      ctx.restore();
    }
    ctx.translate(x, y);
    ctx.scale(facing * .79, .79);
    ctx.rotate(.046 * swing);
    for (let i = 0; i < 11; i++) {
      const u = (time * .57 + i / 11) % 1;
      bubble(ctx, -60 - u * 51, 1 - u * u * 52 + 4 * Math.sin(12 * u + i), 1.7 + i % 4, 1 - u);
    }
    const edge = '#312935';
    fill(ctx, metal(ctx, -20, 15, steel), craft.tail, edge);
    const blade = Math.sin(time * 10);
    ellipse(ctx, -59, 0, 3.5, 3 + 11 * Math.abs(blade), metal(ctx, -12, 12, brass));
    ellipse(ctx, -57, 0, 6, 4, '#c7e6df');
    ctx.beginPath();
    ctx.moveTo(-8, -21);
    ctx.lineTo(-8, -37);
    ctx.lineTo(0, -37);
    ctx.lineWidth = 6;
    ctx.strokeStyle = edge;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#dbf6f4';
    ctx.stroke();
    fill(ctx, metal(ctx, -28, -16, brass), craft.cabin, edge);
    ellipse(ctx, -2, -22, 8, 2, '#123951');
    fill(ctx, metal(ctx, -19, 20, brass), craft.hull, edge);
    fill(ctx, metal(ctx, 5, 20, steel), craft.keel);
    fill(ctx, '#fffddc', craft.highlight);
    for (let i = -30; i <= 24; i += 6) ellipse(ctx, i, 9, 1, 1, '#7f4413');
    glass(ctx, -21, 0, 4.8);
    glass(ctx, -5, -1, 5.2);
    glass(ctx, 21, -1, 13.8);
    lamp(ctx, time, 40, 5, .04 * swing);
    ctx.restore();
  }

  const route = craft && new Path2D();
  if (route) {
    route.moveTo(waypoints[0].x, waypoints[0].y);
    for (const point of waypoints.slice(1)) {
      const start = waypoints[point.index - 1];
      const bow = point.index % 2 ? .06 : -.06;
      route.quadraticCurveTo((start.x + point.x) / 2 + (start.y - point.y) * bow,
        (start.y + point.y) / 2 + (point.x - start.x) * bow, point.x, point.y);
    }
  }

  function drawRoute(ctx, time, position, point) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#04192e94';
    ctx.lineWidth = 5.4;
    ctx.stroke(route);
    ctx.setLineDash([3, 8]);
    ctx.strokeStyle = '#e3ffffd6';
    ctx.lineWidth = 2;
    ctx.stroke(route);
    ctx.restore();
    for (const waypoint of waypoints) {
      ellipse(ctx, waypoint.x, waypoint.y, 6, 6, '#04192ed1');
      ellipse(ctx, waypoint.x, waypoint.y, 3.9, 3.9, waypoint.region.color);
    }
    const pulse = .5 - .5 * Math.cos(time * 2.5);
    light(ctx, point.x, point.y, 48 + pulse * 21, point.region.color, .65);
    ctx.save();
    ctx.strokeStyle = point.region.color;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = .85 - pulse * .62;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 24 + pulse * 10, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    vessel(ctx, position, time, point);
  }

  globalThis.EgeBazaOceanExpedition = Object.freeze({ markup, mount });
})();
