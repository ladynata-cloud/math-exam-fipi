// Shared by the Alimov and Nikolsky books. A task URL never contains a draft or score.
(function (root) {
  'use strict';
  const M = root.PetersonMath;
  const byId = id => document.getElementById(id);
  const linkTo = (lesson, i) => '#lesson/' + lesson.id + '/' + i;

  function entryError(value, target) {
    const s = value.trim();
    const zeroDenominator=v=>/\/\s*[+−-]?0+(?:[,.]0+)?\s*$/.test(v);
    const denominatorMessage='Знаменатель не может быть нулём. Проверь дробь. Попытка не потрачена.';
    if (target.kind === 'set') {
      if (s === '{}') return '';
      const list = s.replace(/^\{([^{}]*)\}$/, '$1');
      if (list.split(';').some(zeroDenominator)) return denominatorMessage;
      if (/[{}]/.test(list) || list.split(';').some(v=>!v.trim())) {
        return 'Проверь скобки и разделители. Между двумя значениями нужна одна точка с запятой. Попытка не потрачена.';
      }
    }
    if ((!target.kind || target.kind === 'number') && !M.parse(s)) {
      if (zeroDenominator(s)) return denominatorMessage;
      return 'Запись пока не распознана. Введи одно число без единиц измерения, например 0,75 или 3/4. Попытка не потрачена.';
    }
    return '';
  }

  // Respond to an observed answer, without assigning the learner a diagnosis.
  function feedback(value, t, check) {
    const is = n => M.equal(value,n);
    const id = t.id || '';
    if (t.mistake && check(value, {kind:t.kind, answer:t.mistake.value})) return t.mistake.hint;
    if (id==='p70-transfer' && is('0.37')) return 'В этой задаче изменились и число бросков, и число попаданий. Сначала вычти промахи из 80.';
    if (id==='p70-transfer' && is(28)) return 'Это число попаданий. Раздели его на число всех бросков.';
    if (/^p70-a/.test(id) && is(37 * Number(id.slice(-1)))) return 'Это число появлений события. Какую часть всех испытаний составляют эти появления?';
    if (/^p15-book-[3-8]$/.test(id) && is(2**Number(t.answer))) return 'Ты указал число под знаком логарифма. Найди показатель степени двойки, при котором получится это число.';
    if (id==='n10-8.4-2' || id==='n10-8.6-1') {
      if (check(value,{kind:'text',answer:'π/4'})) return 'У этого угла котангенс положителен. Отрази точку окружности относительно оси Oy и найди угол во второй четверти.';
      if (check(value,{kind:'text',answer:'-π/4'})) return 'Котангенс верный. Угол лежит вне промежутка (0; π). Прибавь один период котангенса.';
    }
    if (id==='n10-5.2-1' && is(6)) return 'Так получится, если сложить все три логарифма. Проверь знак перед последним логарифмом.';
    if (id==='n10-1.1-1' && is(4)) return 'Это разность расстояний до нуля. Отметь точки на прямой. Проходит ли путь между ними через ноль?';
    if (id==='n10-1.6-3' && is(42)) return 'Сравни пары Аня–Боря и Боря–Аня. Сколько раз посчитано каждое рукопожатие?';
    if (id==='n10-2.6-3' && is(3)) return 'Подставь это число в исходный знаменатель. Допустимо ли такое значение x?';
    if (id==='n10-5.1-1' && is(16)) return 'Деление 32 на 2 выполнено один раз. Теперь считай, сколько раз можно делить на два до получения единицы.';
    if (id==='n10-5.1-2' && is(3)) return 'Сравни куб тройки с данной дробью. Как получить из степени обратное число?';
    if (id==='n10-5.1-3' && is(3)) return 'Возведи 1/2 в предложенную степень. Если получилась дробь меньше единицы, проверь знак показателя.';
    if (id==='n10-12.1-2' && is('1/18')) return 'Пары (1, 4) и (4, 1) дают одну сумму. Различи первую и вторую кости и пересчитай пары.';
    if (id==='n10-12.2-3' && is('0.9')) return 'Получена сумма двух вероятностей. Сколько раз в ней учтено пересечение событий?';
    if (id==='n10-13.2-3' && is('9/25')) return 'Это произведение двух одинаковых вероятностей. После первого красного шара пересчитай состав мешка.';
    if (id==='n10-14.1-3' && is(10)) return 'Такова средняя выплата приза. Сколько на самом деле получит покупатель после оплаты билета?';
    if (/^p03-a/.test(id) && is(7*Number(id.slice(-1)))) return 'Это сумма трёх записанных членов. Многоточие означает, что остаётся хвост прогрессии. Найди отношение соседних членов.';
    if (/^p15-a/.test(id) && is(2**Number(t.answer))) return 'Введён аргумент логарифма. В какую степень нужно возвести 2, чтобы получить это число?';
    if (/^p19-a/.test(id) && is(t.steps[1].answer)) return 'Найдено значение выражения под логарифмом. Приравняй к нему всю скобку и вырази x.';
    if (/^p25-a/.test(id) && is(t.answer.slice(1))) return 'Модуль косинуса найден. Проверь знак абсциссы точки во второй четверти.';
    if (/^p29-a/.test(id) && is(t.steps[0].answer)) return 'Это произведение синуса и косинуса. Сколько таких произведений даёт формула синуса суммы двух равных углов?';
    if (/^p46-a/.test(id) && is(2*Number(t.steps[1].answer))) return 'Это производная квадрата по его аргументу. Как изменяется сама скобка при изменении x?';
    if (/^p50-a/.test(id) && is(t.steps[0].answer)) return 'Это абсцисса вершины. Подставь её в функцию, чтобы найти значение минимума.';
    if (id==='p58-book-3' && is(0)) return 'Таков интеграл с учётом знака. Для площади найди размеры каждой части отдельно, включая часть ниже оси.';
    if (id==='p59-book-3' && is(0)) return 'Тело вернулось в начальную точку. Разбей движение в момент смены знака скорости и сложи длины обоих участков.';
    if (/^p63-a/.test(id) && is(t.steps[0].answer)) return 'Сравни команду из Ани и Бори с командой из Бори и Ани. Сколько раз учтена каждая команда?';
    if (/^p68-a/.test(id) && is(t.steps[0].answer)) return 'Это сумма двух вероятностей. Какую часть двух событий ты учёл дважды?';
    if (id.endsWith('-transfer')) return 'Проверь первый ход. '+t.hint;
    if (t.kind==='set') {
      const values=value.replace(/[{}]/g,'').split(';');
      if (values.some((v,i)=>values.slice(0,i).some(u=>check(v,{kind:'set',answer:u})))) return 'В списке есть повторы. Выпиши каждое значение один раз и проверь полноту ответа.';
      if (values.length<t.answer.split(';').length && values.every(v=>t.answer.split(';').some(a=>check(v,{kind:'set',answer:a})))) {
        return 'Указанные значения подходят, но список неполный. Проверь другие случаи и границы из условия.';
      }
      if (id==='n10-2.6-1' && values.some(v=>M.equal(v,'2'))) return 'Проверь корни в исходной дроби. Для какого из них знаменатель обращается в ноль?';
      return 'Проверь каждое значение отдельно, затем убедись, что все случаи рассмотрены. В списке разделяй значения точкой с запятой.';
    }
    if (t.kind==='text') {
      const pair = /^([[(])([^;]+);([^;]+)([)\]])$/.exec(t.answer);
      const attempt = /^([[(])([^;]+);([^;]+)([)\]])$/.exec(value.trim());
      if (pair && attempt && (pair[1]!==attempt[1] || pair[4]!==attempt[4]) &&
          check(pair[1]+attempt[2]+';'+attempt[3]+pair[4],t)) return 'Числа верны. Проверь скобки. Для промежутка важна принадлежность каждого конца, для координат нужны круглые скобки.';
      return 'Сверь с условием и форматом под вопросом. Проверка выражений распознаёт только предусмотренные записи.';
    }
    if (t.kind==='choice') return 'Перечитай условие и проверь выбранный вариант по известным данным.';
    const i=t.steps?.findIndex(step=>step.kind==='number' && is(step.answer));
    if (i>=0) return 'Это число совпадает с результатом шага '+(i+1)+'. Проверь, какую величину нужно найти в итоге.';
    const a=M.parse(value), b=M.parse(t.answer);
    if (a&&b&&a.n===-b.n&&a.d===b.d) return 'Модуль числа верен. Проверь знак в исходном условии и в последнем действии.';
    if (a&&b&&a.n&&is({n:b.d,d:b.n})) return 'Получено обратное число. Проверь порядок деления или знак показателя степени.';
    return 'Пока не совпало. Проверь вычисления по условию или раскрой подсказку к задаче.';
  }

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function link(hash, text, cls) {
    const a = element('a', text, cls);
    a.href = hash;
    return a;
  }
  // Compare only exact conditions or explicitly reviewed training families.
  // An equal numerical result alone is not evidence that a question was repeated.
  const course = root.AlimovCourse || root.NikolskyCourse;
  const tasks = course?.lessons.flatMap(l => l.tasks) || [];
  function repeated(task, state) {
    return tasks.some(other => {
      if (other.id === task.id) return false;
      const sameGroup = task.practiceGroup && task.practiceGroup === other.practiceGroup;
      if (!sameGroup && other.prompt !== task.prompt) return false;
      const saved = state.tasks[other.id];
      return !!saved && (saved.correct || saved.assisted || saved.attempts > 0 || saved.step > 0);
    });
  }
  function freshIndex(lesson, state, index) {
    for (let offset=1; offset<lesson.tasks.length; offset++) {
      const i=(index+offset)%lesson.tasks.length;
      const t=lesson.tasks[i], s=state.tasks[t.id];
      if (s && (s.assisted || s.correct || s.step || s.attempts || s.value || s.note)) continue;
      if (!repeated(t,state)) return i;
    }
    return -1;
  }
  function practiceLink(active, state) {
    if (active.practice) return;
    const {task, lesson, index}=active;
    const s=state.tasks[task.id];
    const status=byId('problem').querySelector('.task-heading .tag');
    if (s.correct) {
      if (s.repeated) {
        status.textContent='Повторение';
        const message = task.practiceGroup
          ? 'В этой серии результат повторяется. Самостоятельная проверка в этой теме проводится на новых данных.'
          : 'Такое условие уже встречалось. Результат сохранён как повторение.';
        byId('problem').querySelector('.problem > .feedback strong').textContent='Верно. '+message;
      } else if (!s.independent && !s.assisted && s.attempts>1) status.textContent='После исправления';
      const mark=document.querySelector('.side-list .current .status');
      if (mark) mark.textContent='✓';
      const i=freshIndex(lesson,state,index);
      if (i>=0) {
        const next = link(linkTo(lesson,i),'Попробовать без подсказки · задача '+(i+1)+' →','button quiet');
        next.classList.add('independent-next');
        byId('problem').querySelector('.problem > .feedback').append(next);
      }
    } else if (s.assisted) status.textContent='С помощью';
  }

  // Keep a tab-local return point, separate from all saved answers, exports and the public URL.
  const rootKey='mathexam.senior.list.'+location.pathname;
  let previous=null;
  try { previous=JSON.parse(sessionStorage.getItem(rootKey)); } catch { /* Optional storage. */ }
  function remember(item) {
    previous=item;
    try { sessionStorage.setItem(rootKey,JSON.stringify(item)); } catch { /* Same-document navigation still works. */ }
  }
  function catalogue(main, findNumber, renderTopics) {
    const number=byId('exercise-number'), search=byId('topic-search'), level=byId('topic-level');
    const teacher=element('details',null,'panel section');
    teacher.append(element('summary','Учителю · как дать задачу на самостоятельную проверку'),
      element('p','Откройте тему. Внутри занятия под списком задач есть прямая ссылка на каждое условие. После совместного разбора дайте другую задачу и попросите объяснить первый переход.'),
      element('p','В «Моих результатах» отдельно видны ответы с первой попытки без помощи. Данные остаются в браузере ученика. Обоснование и выбор метода обсудите отдельно.'));
    byId('number-form').parentElement.after(teacher);
    main.addEventListener('click', function select(event) {
      const a=event.target.closest('a[href^="#lesson/"]');
      if (!a) return;
      remember({hash:a.hash, source:a.closest('#number-result')?'number':a.matches('.lesson-card')?'list':'start',
        number:number.value.slice(0,100), query:search?.value.slice(0,100), level:level?.value});
    }, {signal:catalogue.controller.signal});
    if (location.hash.startsWith('#chapter/') || !previous || !['number','list'].includes(previous.source)) return;
    if (previous.source==='number' && typeof previous.number==='string') {
      number.value=previous.number;
      findNumber(number.value);
    }
    if (search && previous.source==='list') {
      search.value=typeof previous.query==='string'?previous.query:'';
      level.value=['base','advanced'].includes(previous.level)?previous.level:'all';
      renderTopics();
    }
    if (location.hash==='#contents' || location.hash==='#home' || !location.hash) {
      const scope=previous.source==='number'?byId('number-result'):main;
      const a=Array.from(scope.querySelectorAll(previous.source==='number'?'a':'.lesson-card')).find(l=>l.hash===previous.hash);
      if (a && (location.hash==='#contents'||location.hash!== '#home' && performance.getEntriesByType?.('navigation')[0]?.type==='back_forward')) {
        requestAnimationFrame(()=>{ if(a.isConnected){ a.focus({preventScroll:true}); a.scrollIntoView({block:'center'}); }});
      }
    }
  }
  function mount(active, main, findNumber, renderTopics) {
    catalogue.controller?.abort();
    if (byId('number-form')) {
      catalogue.controller=new AbortController();
      catalogue(main,findNumber,renderTopics);
    }
    if (!active?.lesson) return;
    const {lesson,index}=active;
    const back=document.querySelector('.breadcrumb a');
    if (previous?.source==='number'||previous?.source==='list') {
      back.setAttribute('href','#contents');
      if (previous.source==='number') back.textContent='← К результатам поиска';
      else if (previous.query || previous.level && previous.level!=='all') back.textContent='← К выбранным темам';
    }
    const guide=element('details');
    guide.append(element('summary','Учителю · ссылки на задачи'),element('p','Скопируйте ссылку на условие. Ученик увидит свои записи, если уже работал с задачей в этом браузере.','small'));
    lesson.tasks.forEach((t,i)=>{
      const a=link(linkTo(lesson,i),(i+1)+'. '+t.title);
      if (i===index) a.setAttribute('aria-current','step');
      guide.append(a,element('br'));
    });
    main.querySelector('.side').append(guide);
  }
  root.SeniorPractice={repeated,entryError,feedback,practiceLink,mount};
})(window);
