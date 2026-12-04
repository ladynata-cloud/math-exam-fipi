export const activities = {
  formula: { title: 'Соберите формулу', subject: 'Закономерности', route: '/topics/lineynye-uravneniya/', next: 'Потренироваться с уравнениями' },
  price: { title: 'Найдите ошибку в чеке', subject: 'Проценты', route: '/topics/procenty/', next: 'Разобрать задачи на проценты' },
  proof: { title: 'Где впервые сломалось доказательство?', subject: 'Геометрия · ОГЭ №25', route: '/trainers/oge-task25-geometry.html', next: 'Перейти к задачам №25' },
  counter: { title: 'Поймайте контрпример', subject: 'Делимость', route: '/foundations/', next: 'Перейти к математическим основам' }
};
export const palettes = { pine: 'Хвоя', plum: 'Слива', ink: 'Чернила' };
export const variants = { a: 'Набор А', b: 'Набор Б' };
export function choice(value, options, fallback) {
  return Object.hasOwn(options, value) ? value : fallback;
}
export function normalized(source) {
  return {
    kind: choice(source.kind, activities, 'formula'),
    variant: choice(source.variant, variants, 'a'),
    theme: choice(source.theme, palettes, 'pine'),
    title: (source.title || '').trim().slice(0, 80)
  };
}
