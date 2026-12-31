// Two warm-ups per workshop. Each visual leads to the first decision in the full task.
function squares(count) {
  const sticks = 3 * count + 1;
  return {
    kind: 'formula',
    goal: 'Постройте ряд из спичек и найдите формулу для ряда любой длины.',
    prompt: 'В ряд положили ' + count + ' квадрата из спичек. У соседних квадратов одна общая сторона. Сколько спичек понадобилось?',
    model: 'squares', groups: count, answer: sticks, common: 4 * count,
    hint: 'У первого квадрата четыре спички. Каждый следующий добавляет верх, низ и правую сторону.',
    correction: 'Так получилось бы у раздельных квадратов. Найдите на рисунке стороны, общие для соседей.',
    success: 'Получилось ' + sticks + '. К первым четырём прибавили по три на каждый следующий квадрат.'
  };
}

function discount(price, parts) {
  const discount = price / parts;
  const percent = 100 / parts;
  const portions = parts === 4 ? 'четыре равные части' : 'пять равных частей';
  return {
    kind: 'price',
    goal: 'Узнайте, вернётся ли прежняя цена, если после скидки повысить её на тот же процент.',
    prompt: 'На ценнике ' + price + ' ₽, скидка ' + percent + '%. Сколько рублей снимут с цены?',
    model: 'parts', groups: parts, answer: discount, common: price - discount,
    hint: 'Вся полоска — ' + price + ' ₽. Её разделили на ' + portions + '. Со знаком «−» показана одна часть, которую снимают с цены.',
    correction: 'Это цена покупки после скидки. Сколько стоит одна отмеченная часть полоски?',
    success: 'Верно. Сняли ' + discount + ' ₽, потому что ' + price + ' : ' + parts + ' = ' + discount + '.'
  };
}

function remainder(total, groupSize) {
  const groups = Math.floor(total / groupSize);
  const rest = total % groupSize;
  return {
    kind: 'counter',
    goal: 'Найдите пару чисел, которая опровергает утверждение о делимости.',
    prompt: 'Разложите ' + total + ' фишек по ' + groupSize + ' в коробку. Сколько фишек останется вне полных коробок?',
    model: 'chips', groups, groupSize, rest, answer: rest, common: groups,
    hint: 'В трёх полных коробках по ' + groupSize + ' фишки. Вычтите число упакованных фишек из ' + total + '.',
    correction: 'Вы посчитали полные коробки. Сколько фишек осталось рядом с ними?',
    success: 'Верно. ' + total + ' = ' + groupSize + ' · ' + groups + ' + ' + rest + '. Остаток ' + rest + ' показывает, что нацело разделить нельзя.'
  };
}

const warmups = [squares(2), discount(600, 4), remainder(10, 3),
                 squares(3), discount(450, 5), remainder(14, 4)];

// Compare local calendar dates, including across daylight saving changes.
export function todayTask(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  const index = ((day % warmups.length) + warmups.length) % warmups.length;
  return {
    ...warmups[index], day, variant: index < 3 ? 'a' : 'b',
    dateLabel: date.toLocaleDateString('ru-RU', {day:'numeric', month:'long'})
  };
}

const key = 'mathExam.daily.warmup.v1';

export function dailyProgress(day, solved = false) {
  if (window.top !== window) return {label:''};
  const unavailable = {label:'В этом браузере серия недоступна. Можно решать без неё.'};
  try {
    let last;
    try { last = JSON.parse(localStorage.getItem(key)); } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    const valid = Number.isSafeInteger(last?.day) && last.day > 0 &&
      Number.isSafeInteger(last?.count) && last.count > 0 && last.count <= last.day;
    if (valid && last.day > day) return {label:'Проверьте дату на устройстве. Серия сохранена без изменений.'};
    const gap = valid ? day - last.day : Infinity;
    let count = gap <= 1 ? last.count : 0;
    if (solved && gap !== 0) {
      count++;
      localStorage.setItem(key, JSON.stringify({day, count}));
    }
    if (!count) return {label:'Решите разминку, чтобы начать серию.'};
    const unit = new Intl.PluralRules('ru').select(count);
    const length = count + ' ' + ({one:'день', few:'дня'}[unit] || 'дней');
    const done = gap === 0 || solved;
    return {done, length, label: done
      ? 'Разминка решена · ' + (count === 1 ? 'первый день серии' : length + ' подряд')
      : 'Ваша серия — ' + length + '. Продолжите её сегодня!'};
  } catch { return unavailable; }
}

// Refresh a restored tab and advance at the next local midnight.
export function watchToday(render) {
  let timer;
  function update() {
    const now = new Date();
    render(todayTask(now));
    clearTimeout(timer);
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(update, next - now + 50);
  }
  window.addEventListener('pageshow', update);
  window.addEventListener('storage', e => { if (!e.key || e.key === key) update(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  update();
}
