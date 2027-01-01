// Hosted lessons only. Read the current lesson on each press, including after
// hash navigation. The offline packages keep their original self-contained UI.
(() => {
  'use strict';
  if (window.MathExamClassroom?.active && location.pathname.startsWith('/ege-profil/masterskaya/')) {
    import('./studio-classroom.js');
    return;
  }
  if (!window.MathExamClassroom?.projector || window.MathExamProjection) return;
  const path = location.pathname;
  const name = path.split('/').pop().replace(/\.html$/,'');
  const plain = fragment => {
    for (const fraction of fragment.querySelectorAll('.frac')) {
      if (fraction.children.length === 2) {
        fraction.textContent = Array.from(fraction.children,c => c.textContent).join('/');
      }
    }
    return fragment.textContent.trim();
  };
  const read = selector => {
    const source = document.querySelector(selector);
    return source ? plain(source.cloneNode(true)) : '';
  };
  const clean = value => {
    if (!value && value !== 0) return '';
    if (Array.isArray(value)) return value.map(clean).join(' ');
    if (/<(?:b|br|em|i|strong|span|p|small|sup|sub)\b/i.test(value)) {
      const template = document.createElement('template');
      template.innerHTML = value;
      return plain(template.content);
    }
    return String(value).trim();
  };
  const first = value => Array.isArray(value) ? value[0] : value;

  // Each page already owns its data and checker. Only use fixed hints and
  // solutions, never the student's draft, teacher's log or submitted answer.
  const lessons = {
    'first-move': () => [task.hints[0],task.key],
    profile13: () => [t.tips[0],all(t).map(n => angle(n,t.d)).join(', ')],
    profile14: () => [task.foot,task.calc],
    profile17: () => {
      const [a,b,c,m] = task.n;
      const side = Math.sqrt(task.u**2 + task.u*task.v + task.v**2);
      return [hints()[0], m+a+' = '+m+b+' + '+m+c+' = '+(task.u+task.v)+'. '+m+c+' = '+task.v+', '+b+c+' = '+side+'.'];
    },
    oge25: () => [hints()[0],'HM = ' + t.ans[0] + '. Наименьшая длина пути равна ' + t.ans[1] + '.'],
    base21: () => [task.hints[0],task.solution],
    rescue: () => ['Как записать условие задачи через координаты векторов?',t.key],
    strategies: () => [t.hints[0],t.proof],
    help: () => activeError ? [activeError.ask,activeError.ok] : [active?.smaller,active?.cue],
    'transfer-pairs': () => [
      'Какое ограничение условия нужно проверить отдельно?',
      read('.key:not([hidden]) p')
    ],
    'area-symmetry': () => ['Какие треугольники имеют общую высоту или общее основание?',read('#solution')],
    similarity: () => ['По каким углам можно доказать подобие и в каком порядке соответствуют вершины?',read('#solution')],
    'backward-model': () => [first(step().hint),step().key],
    construction: () => [first(lesson.hint),lesson.proof],
    'coordinates-vectors': () => [first(task.hint),task.key],
    examples: () => [first(task.hint),task.key],
    remainders: () => [first(task.hint),task.key],
    'ideas-models': () => ['Как изменится задача, если сократить число объектов?',read('#key')],
    'ideas-patterns': () => [t.hints[0],t.key],
    'ideas-proof': () => [t.hints[0],t.key],
    parameters: () => ['В какой точке может измениться число различных корней?',read('#solution')],
    'sign-changes': () => ['Где выражение равно нулю и где не определено?',read('#solution')],
    'profile-diagnosis': () => ['Какие величины понадобятся именно для ответа на вопрос?', [task().work,task().ans]],
    recurrence: () => [first(task.hint),task.explain],
    'square-bounds': () => [first(task.hint),task.explain],
    substitution: () => [first(task.hint),task.explain],
    'profile16-repayment-plans': () => [tasks[state.index].hints[0],tasks[state.index].worked],
    'profile18-critical-levels': () => ['Что происходит на граничном уровне? Не исключён ли один из корней?',T().proof],
    'profile18-preimages': () => [
      'Сколько различных прообразов у положительного, нулевого и отрицательного значения?',
      active === 'demo' ? 'По строкам получаем 0, 2, 4, 3, 2.' : active === 'guided' ? 'Значения параметра — 0 и 3.' : 'Отрезок [0; 3].'
    ],
    'base21-bounded-search': () => {
      const entry = cases[i];
      if (!entry) return [];
      const result = best(entry);
      return [hints(entry)[0],result.x + ' по ' + entry.s + ' и ' + result.y + ' по ' + entry.b + '. Всего ' + result.n + '.'];
    },
    'oge25-parallel': () => {
      const entry = tasks[index];
      return ['Как получить треугольник со стороной, равной разности оснований?',entry && (entry.den === 1 ? entry.num : entry.num + '/' + entry.den)];
    },
    'profile-two-draws': () => ['Изменился ли состав после первого выбора?', c && lens().num + '/' + lens().den],
    'profile-fraction-bridge': () => ['Какую часть целого обозначает каждая дробь?', 'Сведи дроби к общему знаменателю и сверь числители.']
  };

  function tutor() {
    const code = document.querySelector('#builder').hidden ? state.route[0] : document.querySelector('#gap').value;
    const current = moduleById.get(code);
    if (!current) return {};
    const checks = {
      trig: ['Откуда могут появиться две серии углов?', 'На отрезке подходят π/8, π/4, 5π/8, 9π/8 и 5π/4.'],
      space: ['Как получить два перпендикуляра к AC?', 'Высота к AC равна 12. Тангенс равен 9/12 = 3/4.'],
      plane: ['Какие дуги стягивают стороны треугольника?', 'По теореме Птолемея AM = BM + CM = 8. По теореме косинусов BC = 7.'],
      vector: ['Что известно о скалярном произведении?', '4 · 2 − 2(t − 1) = 0, откуда t = 5.'],
      gate: ['Как заменить ломаную прямым отрезком?', 'HM = 8. Кратчайшая длина равна 25.'],
      digits: ['Какую роль играют десятки при вычитании?', '763 − 367 = 396, 7 + 6 + 3 = 16 и 6 = 2 · 3.'],
      reverse: ['С какого действия начать при движении от результата?', '(57/3 − 5)/2 = 7.'],
      mod: ['Какой остаток не меняется при обоих ходах?', 'Число 8 даёт остаток 2 при делении на 3. У числа 16 остаток 1, поэтому оно недостижимо.'],
      gap: ['Сколько мест допустимо в каждой паре соседних кресел?', 'Максимум 5. Занять можно все нечётные места.'],
      firstmove: ['Возможна ли потеря корней при делении?', 'Подходят 0, π/3, π, 5π/3, 2π.'],
      inequality: ['Что происходит с выражением при нулевом показателе?', 'Подходят u = 1 и u = 2.'],
      parameter: ['Где два симметричных корня могут совпасть?', 'Только при a = 1 получаем один корень x = 0.'],
      number: ['Как меняется остаток при делении на 4?', 'Например, 1 → 5 → 13 и 1 → 9 → 13. Достижим только остаток 1.'],
      finance: ['Какой остаток нужен для процентов второго года?', '217 − 214 = 3 тыс. рублей.']
    };
    const [question,answer] = checks[code] || [];
    return {title:'Первый ход · '+current.title.split(' · ')[0],question,answer,
      url:location.pathname+'#v=1&route='+code};
  }

  window.MathExamProjection = () => {
    if (name === 'tutor') return tutor();
    let pair;
    if (path.includes('/profile19-coins/')) {
      pair = [cases[ix].hints[0], 'Сверь чётность числа тёмных фишек в каждой группе позиций, связанных разрешёнными ходами. Для достижимой цели покажи последовательность ходов.'];
    } else pair = lessons[name]?.();
    if (!pair) return {};
    return {
      title: read('.sheet:not([hidden]) h2') || document.title.split(/ [|·—] /)[0],
      question: clean(pair[0]), answer: clean(pair[1])
    };
  };
})();
