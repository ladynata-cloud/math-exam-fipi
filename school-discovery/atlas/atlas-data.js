// Atlas captions and course entry points. Goals, order and prerequisite edges come from SchoolJourney.
(function (root, build) {
  if (typeof module === 'object' && module.exports) module.exports = build;
  else root.MathExamAtlas = build(root.MathExamSchoolJourney, root.LearningPreparation, root.EgeBazaSkillMaps, root.ProfileSkillMapData);
})(globalThis, function (graph, preparation, baseMaps, profileMaps) {
  'use strict';
  const regions = {
    foundations: ['Первые шаги в счёте', 'Состав числа и действия', '10'],
    school: ['Дроби и отношения', 'Базовая математика, 5–6 классы', '½'],
    algebra: ['Школьная алгебра', 'Уравнения и графики', 'x'],
    geometry: ['Геометрия и сечения', 'От плоскости к пространству', '△'],
    oge: ['ОГЭ', 'Числа, модели, доказательства', '9'],
    base: ['ЕГЭ · база', 'Вычисления и задачи из жизни', '%'],
    profile: ['ЕГЭ · профиль', 'Функции, геометрия, анализ', 'f′']
  };
  const groupKeys = {'Числа':'numbers','Дроби и отношения':'fractions','Алгебра':'algebra','Геометрия':'geometry','Старшие темы':'advanced'};
  const actions = {
    place:'Разобрать число по разрядам', add:'Попробовать вычитание с переходом через разряд',
    multiply:'Проверить табличное умножение', division:'Записать ноль в частном',
    divisibility:'Применить признаки делимости', 'fraction-meaning':'Найти часть целого',
    fractions:'Привести дроби к общему знаменателю', decimals:'Сложить десятичные дроби',
    signed:'Сложить числа с разными знаками', ratio:'Составить пропорцию',
    percent:'Найти процент от числа', expression:'Разобрать структуру выражения',
    linear:'Решить линейное уравнение', modeling:'Составить уравнение по условию',
    function:'Изменить коэффициент и сравнить графики', quadratic:'Решить неполное квадратное уравнение',
    geometry:'Определить, какие точки лежат на прямой', proof:'Собрать доказательство',
    probability:'Найти вероятность события', trig:'Решить тригонометрическое уравнение',
    stereo:'Найти точки на одной грани', analysis:'Прочитать график производной'
  };
  const routes = {
    quadratic:'/school/makarychev8/#lesson/p20', geometry:'/geometry-course/textbook/#atanasyan-7-9-main-1-part-1',
    trig:'/ege-profil/trainers/trigonometry.html?topic=equations&skills=1',
    stereo:'/stereo-course/sections/#starter-01'
  };
  const baseLessons = {linear:'equations-linear',percent:'percent',probability:'probability'};
  const profileLessons = {
    trig:['trigonometry-equations',routes.trig],
    analysis:['derivative-graph','/ege-profil/trainers/derivative-t8.html?skills=1']
  };
  const labs = {divisibility:'witness', signed:'witness', proof:'witness', function:'growth', quadratic:'growth', modeling:'growth'};
  // The course owns these lesson IDs. A specific atlas choice is kept when the existing course opens.
  const foundationLessons = {
    place: [['place-value','Определить разряд цифры после запятой']],
    decimals: [['decimal-ops','Сложить десятичные числа']],
    'fraction-meaning': [['fraction-meaning','Найти числитель равной дроби']],
    fractions: [['fraction-add','Сложить доли одной полоски']],
    ratio: [['ratio','Разделить в заданном отношении'],['proportion','Решить задачу на пропорцию']]
  };
  function nodes(area) {
    const goal = graph.goal(area);
    if (!goal) return [];
    const path = goal.path.map(graph.find);
    if (area === 'foundations') return path.filter(n => n.group === 'Числа');
    if (area === 'school') return path.filter(n => n.group === 'Дроби и отношения');
    return path;
  }
  function groups(area) {
    const included = nodes(area);
    return [...new Set(included.map(n => n.group))].map(name => ({
      id:groupKeys[name], name:area === 'geometry' && groupKeys[name] === 'advanced' ? 'Стереометрия и сечения' : name,
      nodes:included.filter(n => n.group === name)
    }));
  }
  function areaFor(area, id) {
    if (nodes(area).some(n => n.id === id)) return area;
    return graph.goals.find(g => nodes(g.id).some(n => n.id === id))?.id;
  }
  function route(area, id) {
    const node = graph.find(id);
    if (!node) return null;
    let href = routes[id] || graph.resource(id, preparation) || node.extra[0];
    let action = actions[id];
    if (area === 'algebra' && id === 'linear') href = node.extra[0];
    if (area === 'base' && baseLessons[id]) {
      const lesson = baseMaps.forLesson(baseLessons[id]);
      if (lesson) { href = lesson.href; action = lesson.title; }
    }
    if (area === 'profile' && profileLessons[id]) {
      const [key, target] = profileLessons[id];
      if (profileMaps.trainers[key]) href = target;
    }
    if (area === 'oge' && ['linear','fractions'].includes(id)) {
      href = '/oge/skills/?topic=' + (id === 'linear' ? 'n9' : 'n6');
      action = id === 'linear' ? 'Попробовать уравнение из задания №9' : 'Попробовать вычисление из задания №6';
    }
    return {href:graph.publicHref(href), action};
  }
  return {graph, regions, nodes, groups, areaFor, route, labs, foundationLessons};
});
