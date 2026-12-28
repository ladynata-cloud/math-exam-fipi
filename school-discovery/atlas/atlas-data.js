// Atlas captions and course entry points. Goals, order and prerequisite edges come from SchoolJourney.
(function (root, build) {
  if (typeof module === 'object' && module.exports) module.exports = build;
  else root.MathExamAtlas = build(root.MathExamSchoolJourney, root.LearningPreparation, root.EgeBazaSkillMaps, root.ProfileSkillMapData);
})(globalThis, function (graph, preparation, baseMaps, profileMaps) {
  'use strict';
  const regions = {
    foundations: ['Первые шаги в счёте', 'Состав числа и действия', '10'],
    school: ['Школьная математика', 'Дроби, отношения и планиметрия', '½'],
    algebra: ['Школьная алгебра', 'Уравнения и графики', 'x'],
    geometry: ['Геометрия и сечения', 'От плоскости к пространству', '△'],
    oge: ['ОГЭ', 'Числа, модели, доказательства', '9'],
    base: ['ЕГЭ · база', 'Вычисления и задачи из жизни', '%'],
    profile: ['ЕГЭ · профиль', 'Функции, геометрия, анализ', 'f′']
  };
  const groupKeys = {'Числа':'numbers','Дроби и отношения':'fractions','Алгебра':'algebra','Геометрия':'geometry','Старшие темы':'advanced'};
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
    if (area === 'school') return path.filter(n => n.group === 'Дроби и отношения' || n.id === 'geometry');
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
    // With an older cached graph keep a working public lesson during rollout.
    if (graph.lessonRoute) return graph.lessonRoute(area, id, preparation, baseMaps, profileMaps);
    const href = graph.publicHref(graph.resource(id, preparation) || node.extra[0]);
    return {href, action:node.title};
  }
  return {graph, regions, nodes, groups, areaFor, route, labs, foundationLessons};
});
