'use strict';

const numbers = document.getElementById('numbers');
const comparison = document.getElementById('comparison');
const signed = n => String(n).replace('-', '−');
for (const button of numbers.children) {
  button.addEventListener('click', () => {
    for (const other of numbers.children) other.setAttribute('aria-pressed', String(button === other));
    const x = Number(button.dataset.x);
    const left = (2 * x - 3) * (x + 5);
    const right = 2 * x * x - 15;
    const result = document.createElement('strong');
    result.textContent = 'Слева ' + signed(left) + ', справа ' + signed(right) + '. ';
    const reason = left === right
      ? 'Получилось совпадение. При нуле все слагаемые с x исчезнут. Проверь ещё одно число.'
      : 'Значения различаются. Одного такого примера достаточно, чтобы опровергнуть тождество. Найди в таблице два пропущенных произведения.';
    comparison.replaceChildren(result, reason);
  });
}
numbers.hidden = false;

function checkCoefficient(id, expected, hint) {
  const form = document.getElementById(id);
  const input = form.querySelector('input');
  const result = form.querySelector('[role=status]');
  input.addEventListener('input', () => { result.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answer = input.value.trim().replace('−', '-').replace(',', '.');
    if (!answer) {
      result.textContent = 'Сложи коэффициенты и введи полученное число.';
    } else if (!/^[+-]?\d+(?:\.\d+)?$/.test(answer)) {
      result.textContent = 'Нужно только число перед x. Букву x писать не нужно.';
    } else {
      const value = Number(answer);
      result.textContent = value === expected ? hint.correct : hint.mistakes[value] || hint.retry;
    }
  });
  form.hidden = false;
}

checkCoefficient('coefficient', 7, {
  correct: 'Верно. Сумма равна 7x. Именно этого слагаемого нет в записи из тетради.',
  mistakes: {
    0: 'Чтобы получить ноль, нужны противоположные числа. Сравни модули коэффициентов в двух выделенных клетках.',
    10: 'Ты получил коэффициент из верхней клетки. Прибавь к нему коэффициент из нижней клетки с его знаком.',
    '-3': 'Это коэффициент из нижней клетки. Прибавь к нему произведение 2 и 5 из верхней клетки.',
    13: 'Получилась сумма модулей. Какой знак стоит перед тройкой в нижней строке?',
    '-7': 'Проверь, у какого произведения модуль коэффициента больше. Его знак и будет у суммы.'
  },
  retry: 'Умножь 2 на 5 в верхней строке. Затем прибавь число со знаком из начала нижней строки.'
});
checkCoefficient('fresh', 0, {
  correct: 'Верно. Противоположные слагаемые дают ноль. Здесь равенство верно при любом x.',
  mistakes: {
    12: 'Это коэффициент произведения 3x и 4. Теперь учти произведение −4 и 3x.',
    '-12': 'Это коэффициент произведения −4 и 3x. Теперь учти произведение 3x и 4.',
    24: 'Обрати внимание на минус в первой скобке. Одинаковы ли знаки двух произведений?'
  },
  retry: 'Выпиши отдельно два числа со знаками перед x в произведениях 3x · 4 и (−4) · 3x. Теперь сложи их.'
});
