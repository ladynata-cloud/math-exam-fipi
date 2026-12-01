'use strict';

const tasks = {
 '94-1.6': {grade:7, title:'Коэффициент и показатель', make(v) {
  const b=v+3, n=v+2;
  return [`Упрости произведение (−2a³) · (${b}a^${n}).`,[
   ['Запиши коэффициент произведения.',-2*b,'Перемножь числовые множители с учётом знаков.'],
   ['Какой показатель получился у a?',3+n,'При умножении степеней с одинаковым основанием сложи показатели.']
  ]];
 }},
 '74-1.4': {grade:8, title:'Делитель тоже накладывает ограничение', make(v) {
  const a=2+v,b=5+v;
  return [`Даны дроби A = (x − ${a})/(x − ${b}) и B = (x − ${a})/2. Раздели A на B.`,[
   ['Какое x обращает знаменатель A в нуль?',b,'Приравняй x − '+b+' к нулю.'],
   ['Какое ещё x запрещено, так как делитель B равен нулю?',a,'Деление на нулевую дробь невозможно.'],
   [`После сокращения вычисли A : B при x = ${b+4}.`,0.5,'Умножь A на дробь, обратную B. После сокращения останется 2/(x − '+b+').']
  ]];
 }},
 '54-2.7': {grade:9,title:'Две граничные точки неравенства', make(v) {
  const a=2+v,b=a+3;
  return [`Рассмотри неравенство (x − ${a})/(x − ${b}) ≤ 0.`,[
   ['Какая точка даёт нулевое значение дроби?',a,'Нуль числителя допустим, если знаменатель отличен от нуля.'],
   ['Какую точку нужно выколоть?',b,'Нуль знаменателя запрещён при любом знаке неравенства.'],
   ['Сколько целых x удовлетворяют неравенству?',b-a,'Между точками числитель и знаменатель имеют разные знаки. Включи левый конец и исключи правый.']
  ]];
 }},
 '29-11': {grade:10,title:'Отрицательное делимое', make(v) {
  const d=5+v,a=-(3*d+2);
  return [`Запиши ${a} = ${d}q + r, где 0 ≤ r < ${d}.`,[
   ['Каково целое частное q?',-4,'Найди наибольшее кратное делителю, не превосходящее делимого.'],
   ['Найди остаток r.',d-2,'Вычти произведение делителя на частное из делимого. Проверь границы остатка.']
  ]];
 }},
 '29-12': {grade:10,title:'Остаток произведения', make(v) {
  const n=7+v,x=n+2,y=2*n+5;
  return [`Найди остаток произведения ${x} · ${y} при делении на ${n}.`,[
   ['Чему равен остаток первого множителя?',2,'Вычти делитель один раз.'],
   ['Чему равен остаток второго множителя?',5,'Выбери остаток между нулём и делителем.'],
   ['Найди остаток произведения.',10%n,'Перемножь остатки. Если результат не меньше делителя, возьми остаток ещё раз.']
  ]];
 }},
 '29-19': {grade:10,title:'Остаток без деления столбиком', make(v) {
  const a=v+2;
  return [`Многочлен P(x) = x³ − 2x + 5 делят на x − ${a}.`,[
   ['Какое x обращает делитель в нуль?',a,'Приравняй линейный делитель к нулю.'],
   ['Чему равен остаток?',a**3-2*a+5,'В равенстве P(x) = (x − '+a+')Q(x) + r подставь найденное число. Первое слагаемое обнулится.']
  ]];
 }},
 '5-1.4': {grade:11,title:'От корня к рациональной степени', make(v) {
  const a=v+2;
  return [`Вычисли ${a**3} в степени 2/3.`,[
   ['Чему равен кубический корень из основания?',a,'Знаменатель показателя определяет степень корня.'],
   ['Чему равно значение всей степени?',a**2,'Числитель показателя равен двум. Возведи найденный корень в квадрат.']
  ]];
 }}
};

const get = id => document.getElementById(id);
const form = get('exercise');
let current, rows, position, variant;

function showStep() {
 const [prompt,,hint] = rows[position];
 get('step-count').textContent = 'Шаг ' + (position+1) + ' из ' + rows.length;
 get('prompt').textContent = prompt;
 get('answer').value = '';
 get('hint').textContent = hint;
 get('help').open = false;
 get('feedback').textContent = '';
}
function start() {
 const [condition,steps] = current.make(variant);
 rows = steps; position = 0;
 get('condition').textContent = condition; get('result').textContent = '';
 form.hidden = false; get('again').hidden = true; showStep();
}
function route() {
 const key = location.hash.slice(1);
 current = Object.hasOwn(tasks,key) ? tasks[key] : null;
 get('menu').hidden = !!current; get('lesson').hidden = !current;
 get('back').href = '../index.html#' + (current ? 'book/source-'+key.split('-')[0] : 'books');
 if (!current) return;
 get('heading').textContent = current.title;
 get('edition').textContent = current.grade + ' класс · Рубин и Чулков · п. ' + key.split('-')[1];
 variant = 0; start();
}
for (const [key,task] of Object.entries(tasks)) {
 const item = document.createElement('li'), link = document.createElement('a');
 link.href = '#' + key; link.textContent = task.grade + ' класс · ' + task.title;
 item.append(link); get('choices').append(item);
}
form.addEventListener('submit', event => {
 event.preventDefault();
 const field = get('answer'), expected = WorkshopMath.parse(String(rows[position][1]));
 const actual = WorkshopMath.parse(field.value);
 if (!actual || actual.n !== expected.n || actual.d !== expected.d) {
  get('feedback').textContent = rows[position][2]; field.focus(); return;
 }
 position++;
 if (position < rows.length) {
  showStep(); get('feedback').textContent = 'Верно, переходи к следующему шагу.'; field.focus();
 } else {
  form.hidden = true; get('result').textContent = 'Все шаги верны.';
  get('again').hidden = false; get('again').focus();
 }
});
get('again').addEventListener('click', () => { variant=(variant+1)%6; start(); get('answer').focus(); });
window.addEventListener('hashchange', route); route();
