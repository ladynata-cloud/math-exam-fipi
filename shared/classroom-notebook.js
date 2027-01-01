// The local bank uses its own seeded generator. The URL carries only a number,
// never HTML, answers or anything copied from a pupil's practice state.
import '../trainers/oge-basics/learning-bank.js';

function division(task) {
  if (task.mode === 'quotientDigit') {
    const q = Number(task.expected);
    return {
      prompt:'Найдите цифру неполного частного при делении '+task.original+'.',
      question:'Какое наибольшее кратное делителя не превосходит делимое?',
      answer:q+' · '+task.d+' ≤ '+task.partial+' < '+(q+1)+' · '+task.d+'. Цифра частного — '+q+'.'
    };
  }
  const [a,b] = task.original.split(' : ');
  return {
    prompt:'Выполните деление в столбик. '+task.original,
    question:task.mode === 'decimalDivisor' ? 'Как сделать делитель целым, сохранив частное?' :
      task.mode === 'zero' ? 'Что запишем, если промежуточное делимое меньше делителя?' :
        'В какой момент в частном появится запятая?',
    answer:task.original+' = '+task.expected+'. Проверка умножением. '+task.expected+' × '+b+' = '+a+'.'
  };
}

function question(id, skill) {
  if (id.endsWith('/proportion') || skill === 'prop') return 'Какие величины соответствуют друг другу в двух отношениях?';
  if (id.endsWith('/division-with-remainder')) return 'Может ли остаток быть равен делителю?';
  if (id.endsWith('/tabular-division')) return 'Какое произведение поможет проверить деление?';
  if (id.endsWith('/multiplication-pythagoras-table')) return 'На пересечении какой строки и какого столбца ищем число?';
  if (id.includes('column-multiplication')) return 'С какого разряда начнём умножение? Когда понадобится перенос?';
  if (id === 'units-length-time') return 'Какую единицу нужно получить? Она крупнее исходной или мельче?';
  if (id === 'units-area') return 'Сколько квадратов со стороной один сантиметр помещается в квадратном метре?';
  if (id.startsWith('percentages/')) return 'Какая величина здесь принята за 100%?';
  // Other topics already have a first-step question in the shared toolbar.
}

export function render(sheet, path, supplied) {
  const seed = supplied === null ? crypto.getRandomValues(new Uint32Array(1))[0] || 1 : Number(supplied);
  if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295) throw new Error('seed');
  const id = path.slice('/trainers/oge-basics/'.length,-5);
  const {task,title,family} = window.MathExamRemediationBank[id](seed);
  const card = family === 'division' ? division(task) : task;
  const problem = document.createElement('div');
  problem.className = 'mx-problem';
  // Markup here is authored in learning-bank.js, including the multiplication table.
  problem.innerHTML = card.prompt;
  sheet.innerHTML = '<p>Решите в тетради. Запишите первый шаг и объясните его.</p>';
  sheet.append(problem);
  if (card.options?.length) {
    const options = document.createElement('ol');
    for (const item of card.options) {
      const option = document.createElement('li');
      option.innerHTML = item.html || item;
      options.append(option);
    }
    problem.append(options);
  }
  const solution = document.createElement('template');
  solution.innerHTML = card.solution || '';
  return {
    title, question:card.question || question(id,task.skill),
    answer:family === 'division' ? card.answer : solution.content.textContent,
    url:path+'?view=notebook&seed='+seed
  };
}
