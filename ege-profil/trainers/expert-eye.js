(() => {
'use strict';
if (new URLSearchParams(location.search).get('mode') === 'reason' &&
    typeof profileReasonCore === 'function' && typeof profileReasonRu === 'function' &&
    typeof startProfileReason === 'function') {
  startProfileReason();
  return;
}
const $ = id => document.getElementById(id);
const circle = `<svg viewBox="0 0 242 164" role="img" aria-label="Левая полуокружность. Границы без подписей, верхняя левая точка подписана 3π/4, нижняя −3π/4">
  <g fill="none" stroke="#667c87" stroke-width="1.5">
    <path d="M16 82H226 M128 5V159"/>
    <circle cx="128" cy="82" r="60"/>
    <path d="M128 22 A60 60 0 0 0 128 142" stroke="#164c85" stroke-width="4"/>
  </g>
  <g fill="#164c85">
    <circle cx="128" cy="22" r="4"/><circle cx="128" cy="142" r="4"/>
    <circle cx="85.574" cy="39.574" r="4"/><circle cx="85.574" cy="124.426" r="4"/>
    <text x="78" y="35" text-anchor="end">3π/4</text>
    <text x="78" y="132" text-anchor="end">−3π/4</text>
  </g>
</svg>`;
const loan='Взяли 910 тыс. ₽ на три года. В начале каждого года долг увеличивается на 20%, в конце года вносят одинаковый платёж. За три года долг погашен. Найди общую сумму выплат.';
const start='x — ежегодный платёж, тыс. ₽. Через год осталось 910 · 1,2 − x.';
const second='Через два года осталось (910 · 1,2 − x) · 1,2 − x.';
const cases=[
  {
    task:'13', name:'Деление', heading:'Уравнение с общим множителем',
    question:'а) Реши уравнение 2 sin x cos x = √3 cos x. б) Отбери корни на отрезке [π, 5π/2].',
    lines:[
      '2 sin x cos x = √3 cos x.',
      'Делим на cos x и получаем sin x = √3/2.',
      'x = π/3 + 2πk или x = 2π/3 + 2πk, k ∈ ℤ.',
      'В отрезок попадает только 7π/3.'
    ],
    line:2, score:0,
    hint:'Подставь x = π/2 в исходное уравнение и в следующее. При каком переходе это решение исчезает?',
    reconsider:'Подставь 3π/2 в исходное уравнение. Найдётся ли это число среди корней пункта «а» и в списке пункта «б»?',
    why:'При делении потеряна целая серия корней. Ошибка меняет оба ответа.',
    fix:'Запиши cos x · (2 sin x − √3) = 0. К двум найденным сериям добавь x = π/2 + πn, n ∈ ℤ. На отрезке получатся 3π/2, 7π/3 и 5π/2.'
  },
  {
    task:'13b', name:'Отбор', heading:'Числа на окружности',
    question:'а) Реши уравнение cos x = −√2/2. б) Отбери корни на отрезке [−3π/2, −π/2].',
    lines:[
      'cos x = −√2/2.',
      'cos(3π/4) = −√2/2.',
      'а) x = ±3π/4 + 2πk, k ∈ ℤ.',
      'б) Корни отмечены на дуге.'+circle
    ],
    line:4, score:1,
    hint:'Проверь косинус углов из пункта «а». У каждой ли подписи на дуге тот же знак, что у концов отрезка?',
    reconsider:'Уравнение и отбор оцениваются отдельно. Можно ли забраковать общий вид корней из-за неверной подписи на дуге? Входит ли 3π/4 в указанный отрезок?',
    why:'В пункте «а» есть обе серии. В пункте «б» один корень подписан числом вне отрезка и пропущены подписи границ.',
    fix:'Подпиши концы дуги. Сверху стоит −3π/2, снизу −π/2. Для верхней левой точки вычти полный оборот из 3π/4. На дуге получаются −5π/4 и −3π/4.'
  },
  {
    task:'15', name:'Логарифмы', heading:'Область допустимых значений',
    question:'Реши неравенство log₂(x − 1) + log₂(x − 3) ≤ 3.',
    lines:[
      'ОДЗ исходного неравенства задаётся условием (x − 1)(x − 3) > 0.',
      'log₂((x − 1)(x − 3)) ≤ log₂ 8.',
      '0 < (x − 1)(x − 3) ≤ 8.',
      'Ответ [−1, 1) ∪ (3, 5].'
    ],
    line:1, score:0,
    hint:'Подставь x = 0. Положительно ли произведение? Вычисляется ли каждый исходный логарифм при таком x?',
    reconsider:'Проверь x = 0 в ответе и в условии. Расширение области допустимых значений произошло из-за вычислений или из-за неверного правила?',
    why:'Проверка произведения вместо отдельных аргументов добавила целый промежуток посторонних решений.',
    fix:'Нужны одновременно x − 1 > 0 и x − 3 > 0, то есть x > 3. При этом (x − 1)(x − 3) ≤ 8 равносильно (x + 1)(x − 5) ≤ 0. После пересечения остаётся (3, 5].'
  },
  {
    task:'16', name:'Кредит', heading:'Три платежа', question:loan,
    lines:[start, second, 'Через три года долг погашен. Получаем 910 · 1,728 − x(1,44 + 1,2) = 0.', 'Сумма выплат равна 3 · 910 · 1,728 / 2,64 тыс. ₽.'],
    line:3, score:0,
    hint:'Возьми остаток после второго года. Сначала начисли проценты, затем вычти очередной платёж. Сколько раз x вошёл в запись за три года?',
    reconsider:'Если выполнить деление без единой описки, учтёт ли полученное уравнение последний платёж?',
    why:'В уравнении нет третьего платежа. Неверно составлена сама модель.',
    fix:'В конце третьего года из долга с процентами надо вычесть ещё x. Получится 910 · 1,728 − x(1,44 + 1,2 + 1) = 0. Тогда x = 432, а 3x = 1296 тыс. ₽.'
  },
  {
    task:'16b', name:'Кредит', heading:'Три платежа', question:loan,
    lines:[start,second,'После третьего платежа долг равен нулю. Значит, 910 · 1,728 − x(1,44 + 1,2 + 1) = 0.', 'x = 910 · 1,728 / 3,64 = 423.', 'Общая сумма выплат 3 · 423 = 1269 тыс. ₽.'],
    line:4, score:1,
    hint:'Сравни 423 · 3,64 с 910 · 1,728. На какой строке впервые появляется расхождение?',
    reconsider:'Сколько платежей вошло в уравнение? Пройдись по трём годам и проверь, достаточно ли поправить одно деление, чтобы пересчитать ответ.',
    why:'Модель верна и обоснована. Единственная ошибка в делении повлияла на итоговую сумму.',
    fix:'Сначала раздели 910 на 3,64. Получится 250. Платёж равен 250 · 1,728 = 432, всего 1296 тыс. ₽. Остатки по годам составят 660, 360 и 0 тыс. ₽.'
  }
];
const key='ege_expert_eye_v1';
let saved={};
try {saved=JSON.parse(localStorage.getItem(key)) || {};} catch {}
const done=cases.map((c,i)=>saved.done?.[i]===true);
const param=new URLSearchParams(location.search).get('task');
let current=cases.findIndex(c=>c.task===param);
if(current<0) current=Number.isInteger(saved.current) && cases[saved.current] ? saved.current : 0;
let line, score;
function select(i,initial=false) {
  current=i;
  const url=new URL(location.href);
  url.searchParams.set('task',cases[i].task);
  try {history.replaceState(null,'',url);} catch {}
  render();
  if(!initial) $('heading').scrollIntoView({block:'nearest'});
}
function update() {
  let storage=true;
  try {localStorage.setItem(key,JSON.stringify({current,done}));} catch {storage=false;}
  $('progress').textContent='Проверено работ '+done.filter(Boolean).length+' из 5 с учётом двух вариантов кредита.'+
    (storage?'':' В браузере недоступно сохранение.');
  const mark=(complete)=>complete?' ✓':'';
  $('cases').innerHTML=cases.slice(0,4).map((c,i)=>
    '<button aria-pressed="'+(Math.min(current,3)===i)+'">№'+parseInt(c.task,10)+' · '+c.name+
    mark(i===3 ? done[3] && done[4] : done[i])+'</button>').join('');
  [...$('cases').children].forEach((button,i)=>button.onclick=()=>select(i));
  $('mode').innerHTML=current<3?'':['А','Б'].map((name,i)=>
    '<button aria-pressed="'+(current===i+3)+'">Работа '+name+mark(done[i+3])+'</button>').join('');
  [...$('mode').children].forEach((button,i)=>button.onclick=()=>select(i+3));
}
function choices(id,callback) {
  [...$(id).children].forEach((button,i)=>{
    button.setAttribute('aria-pressed','false');
    button.disabled=false;
    button.onclick=()=>{
      [...$(id).children].forEach(item=>item.setAttribute('aria-pressed',String(button===item)));
      $('hint').textContent='';
      callback(i);
    };
  });
}
function render() {
  const c=cases[current];
  const compare = $('reason-link');
  if (compare) compare.href = 'expert-eye.html?mode=reason&task=' + parseInt(c.task,10);
  update();
  line=score=undefined;
  $('heading').textContent='№'+parseInt(c.task,10)+' · '+c.heading;
  $('condition').textContent=c.question;
  $('draft').innerHTML=c.lines.map((s,i)=>'<button><b>'+(i+1)+'</b><span>'+s+'</span></button>').join('');
  choices('draft',i=>line=i+1);
  choices('score',i=>score=i);
  $('hint').textContent='';
  $('outcome').hidden=true;
  $('verdict').textContent='';
  $('repair').textContent='';
  $('check').hidden=false;
}
$('check').onclick=()=>{
  const c=cases[current];
  const hint=!line?'Выбери строку, где впервые нарушено рассуждение.':
    score===undefined?'Выбери оценку от 0 до 2.':
    line!==c.line?c.hint:score!==c.score?c.reconsider:'';
  if(hint) {
    $('hint').textContent=hint;
    $('hint').scrollIntoView({block:'nearest'});
    return;
  }
  done[current]=true;
  update();
  $('check').hidden=true;
  document.querySelectorAll('#score button,#draft button').forEach(b=>b.disabled=true);
  $('outcome').hidden=false;
  $('verdict').textContent='Верно! Строка '+line+', оценка '+score+' из 2. '+c.why;
  $('repair').textContent=c.fix;
  const offset=cases.findIndex((_,i)=>!done[(current+i+1)%cases.length]);
  const next=offset<0 ? (current+1)%cases.length : (current+offset+1)%cases.length;
  $('next').textContent=current===3 && next===4?'Сравнить с работой Б':offset<0?'Ещё раз · '+cases[next].name:'Следующая работа';
  $('next').onclick=()=>select(next);
  const num=parseInt(c.task,10);
  $('full').href='../'+(num===16?'start':'part-two')+'/index.html#fipi/2027/'+num;
  $('full').textContent='Полное задание №'+num+' →';
  $('outcome').focus();
};
$('screenCopy').innerHTML=$('content').innerHTML;
$('print').onclick=()=>window.print();
select(current,true);
})();
