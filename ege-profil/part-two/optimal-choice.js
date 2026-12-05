/* MathExam: авторская школа оптимального выбора, №16. Не меняет существующие задачи или ключи прогресса. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ProfileOptimalChoice=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const route='#topic/optimal-choice', key='mathexam:profile-optimal-choice:v1';
 const ext='/ege-profil/start/#lesson/';
 const fields=(...entries)=>entries.map(([label,answer,repair])=>({label,answer,repair}));
 const base=(a,b)=>'На двух предприятиях выпуск x и y единиц продукции требует соответственно x² и y² рабочих часов. Час труда стоит '+a+' и '+b+' денежных единиц. ';
 const fixed=(a,b,k,cap=null)=>{
  const S=(a+b)*k,x0=b*k,x=cap===null?x0:Math.min(x0,cap),y=S-x,C=a*x*x+b*y*y;
  return {kind:'fixed',params:{a,b,S,cap},prompt:base(a,b)+'Заказ — ровно '+S+' единиц продукции. '+(cap===null?'':'Первое предприятие может выпустить не более '+cap+' единиц. ')+'Найдите распределение и минимальные затраты. Выпуск допускает дробные значения.',
   fields:fields(['Выпуск первого предприятия',x,'fixed'],['Выпуск второго предприятия',y,'model'],['Минимальные затраты',C,cap===null?'fixed':'boundary']),
   hint:'Пусть y = '+S+' − x. Найдите минимум C(x) = '+a+'x² + '+b+'('+S+' − x)² на допустимом промежутке.',
   proof:'При x + y = '+S+' затраты C(x) = '+(a+b)+'(x − '+x0+')² + '+(a*b*(a+b)*k*k)+'. '+(cap!==null&&cap<x0?'Вершина вне допустимого промежутка [0; '+cap+']; квадрат минимален при x = '+cap+'.':'Вершина x = '+x0+' допустима.')+' При x = '+x+', y = '+y+' затраты равны '+C+'. Это достижимый минимум.'};
 };
 const budget=(a,b,k)=>{
  const x=b*k,y=a*k,S=x+y,B=a*x*x+b*y*y;
  return {kind:'budget',params:{a,b,B},prompt:base(a,b)+'Общий бюджет оплаты труда не более '+B+' денежных единиц. Какой наибольший суммарный выпуск возможен? Выпуск допускает дробные значения.',
   fields:fields(['Выпуск первого предприятия',x,'fixed'],['Выпуск второго предприятия',y,'model'],['Наибольший общий выпуск',S,'budget']),
   hint:'Обозначьте общий выпуск S = x + y. Найдите наименьшие затраты при фиксированном S; сравните их с бюджетом.',
   proof:'При S = x + y имеем C = ('+a+' + '+b+')(x − '+b+'S/'+(a+b)+')² + '+(a*b)+'S²/'+(a+b)+'. Поэтому '+(a*b)+'S²/'+(a+b)+' ≤ '+B+', откуда S ≤ '+S+'. При x = '+x+', y = '+y+' бюджет равен '+B+' и выпуск равен '+S+'. Верхняя оценка достижима.'};
 };
 const integer=(a,b,S)=>{
  const costs=Array.from({length:S+1},(_,x)=>a*x*x+b*(S-x)**2),C=Math.min(...costs),best=costs.map((v,i)=>v===C?i:-1).filter(i=>i>=0);
  if(best.length!==1)throw Error('Задача должна иметь единственный целый оптимум');
  const x=best[0],y=S-x,v=b*S/(a+b),lo=Math.floor(v),hi=Math.ceil(v);
  return {kind:'integer',params:{a,b,S},prompt:base(a,b)+'Заказ — ровно '+S+' неделимых изделий. Как распределить выпуск между предприятиями, чтобы суммарные затраты были минимальны?',
   fields:fields(['Целое количество на первом',x,'integer'],['Целое количество на втором',y,'model'],['Минимальные затраты',C,'integer']),
   hint:'Сначала найдите вершину непрерывной параболы. Сравните допустимые целые по обе стороны вершины.',
   proof:'C(x) = '+a+'x² + '+b+'('+S+' − x)², 0 ≤ x ≤ '+S+', x целое. Вершина x = '+(b*S)+'/'+(a+b)+'. Функция убывает до вершины и возрастает после неё. Сравним C('+lo+') = '+costs[lo]+' и C('+hi+') = '+costs[hi]+'. Минимум '+C+' достигается при x = '+x+', y = '+y+'.'};
 };
 const payoff=(a,b,c,k,n)=>{
  const I=n*(a*k*k-c),p=b+2*a*k;
  return {kind:'payoff',params:{a,b,c,k,n,I},prompt:'Строительство мастерской стоит '+I+' млн рублей. При выпуске x тыс. изделий за год расходы составляют '+a+'x² + '+b+'x + '+c+' млн рублей. Цена p тыс. рублей за изделие. Каждый год выбирается неотрицательный объём выпуска, максимизирующий прибыль. Найдите наименьшую цену для окупаемости за '+n+' лет и соответствующий выпуск. В модели цены и выпуск непрерывны, ежегодная прибыль одинакова.',
   fields:fields(['Минимальная цена, тыс. руб.',p,'payoff'],['Выпуск, тыс. изделий',k,'fixed'],['Годовая прибыль, млн руб.',I/n,'payoff']),
   hint:'Годовая прибыль P(x) = −'+a+'x² + (p − '+b+')x − '+c+'. Сначала найдите её максимум при фиксированной цене, затем потребуйте прибыль не менее '+I+'/'+n+'.',
   proof:'Нужно Pmax ≥ '+I/n+'. При p ≤ '+b+' максимум на x = 0 равен −'+c+', этого недостаточно. При p > '+b+' максимум равен (p − '+b+')²/'+(4*a)+' − '+c+'. Условие окупаемости равносильно p ≥ '+p+'. При p = '+p+' максимум достигается при x = '+k+' и равен '+I/n+'; за '+n+' лет получим '+I+'.'};
 };
 const timing=(q,T)=>{
  const values=Array.from({length:T},(_,i)=>(i+1)**2*q**(T-i-1)),best=values.indexOf(Math.max(...values))+1;
  const pct=Math.round((q-1)*100);
  if(best<=1||best>=T||Math.abs(values[best-1]-values[best-2])<1e-6||Math.abs(values[best-1]-values[best])<1e-6)throw Error('Нужен строгий внутренний максимум');
  return {kind:'timing',params:{q,T},prompt:'В конце года t (1 ≤ t ≤ '+T+', t целое) стоимость пакета активов равна t² тыс. рублей. Владелец может продать пакет в конце любого из этих лет и разместить выручку на счёте под '+pct+'% годовых. Проценты начисляются в конце каждого следующего года. В конце какого года нужно продать пакет, чтобы к концу '+T+'-го года получить наибольшую сумму?',
   fields:fields(['Год продажи',best,'timing'],['Количество начислений процентов',T-best,'model']),
   hint:'Сравнивайте соседние значения F(t+1)/F(t) = ((t+1)/t)² / '+q+'. Это отношение строго убывает с ростом t.',
   proof:'F(t) = t²·'+q+'^('+T+'−t). Отношение F(t+1)/F(t) = (1+1/t)²/'+q+' строго убывает. При t = '+(best-1)+' отношение больше 1; при t = '+best+' меньше 1. Значит, ряд сначала растёт, затем убывает, единственный максимум при продаже в конце '+best+'-го года. Начислений '+(T-best)+'.'};
 };
 const model=(a,b,x,y,B)=>({kind:'model',params:{a,b,x,y,B},prompt:base(a,b)+'На первом предприятии планируют выпустить '+x+' изделий, на втором '+y+'. Бюджет '+B+' денежных единиц. Запишите в черновике модель затрат и ограничение бюджета. Вычислите затраты и общий выпуск. В поле допустимости введите 1, если бюджет соблюдён, и 0, если превышен.',
 fields:fields(['Суммарные затраты',a*x*x+b*y*y,'model'],['Общий выпуск',x+y,'model'],['Допустимость (1 или 0)',+(a*x*x+b*y*y<=B),'model']),
 hint:'Рабочие часы — квадраты выпуска, а не сам выпуск. Сложите стоимость труда на обоих предприятиях.',
 proof:'C = '+a+'·'+x+'² + '+b+'·'+y+'² = '+(a*x*x+b*y*y)+'. Общий выпуск '+(x+y)+'. Проверка ограничения C ≤ '+B+': '+(a*x*x+b*y*y<=B?'выполнено':'не выполнено')+'.'});

 // Linear resource choice and budget with a binding capacity: contrasting models,
 // not just rescaled quadratics. All fields have a unique, attainable answer.
 const linear=(a,b,cap,d)=>{
  const B=a*cap+b*d,S=cap+d;
  if(!(a>0&&b>a&&cap>0&&d>0))throw Error('linear parameters');
  return {kind:'linear',params:{a,b,cap,B},prompt:'На первом предприятии изготовление единицы продукции стоит '+a+' денежных единиц, на втором — '+b+'. Первое может изготовить не более '+cap+' единиц, второе не ограничено. Бюджет равен '+B+'. Найдите наибольший общий выпуск и распределение. Выпуск допускает дробные значения.',
   fields:fields(['Выпуск первого предприятия',cap,'boundary'],['Выпуск второго предприятия',d,'model'],['Максимальный выпуск',S,'budget']),
   hint:'Здесь затраты линейны. При S = x + y запишите C = '+b+'S − '+(b-a)+'x и используйте ограничение x ≤ '+cap+'.',
   proof:'C = '+a+'x + '+b+'y = '+b+'S − '+(b-a)+'x ≥ '+b+'S − '+(b-a)*cap+'. Из C ≤ '+B+' следует S ≤ '+S+'. При x = '+cap+', y = '+d+' имеем C = '+B+'. Оценка достигается.'};
 };
 const capBudget=(a,b,cap,d)=>{
  const B=a*cap*cap+b*d*d,S=cap+d;
  if(!(a*cap<b*d))throw Error('capacity must bind');
  return {kind:'capBudget',params:{a,b,cap,B},prompt:base(a,b)+'Бюджет не более '+B+' денежных единиц, первое предприятие выпускает не более '+cap+' единиц продукции. Найдите максимально возможный суммарный выпуск и распределение. Выпуск непрерывен.',
   fields:fields(['Выпуск первого предприятия',cap,'boundary'],['Выпуск второго предприятия',d,'model'],['Наибольший общий выпуск',S,'budget']),
   hint:'Обозначьте S = x + y. При фиксированном S найдите вершину параболы затрат по x. Сравните её с ограничением x ≤ '+cap+'. Когда минимум затрат достигается на границе мощности? Сопоставьте полученную оценку с бюджетом.',
   proof:'При S ≥ '+S+' вершина C(x) = '+a+'x² + '+b+'(S−x)² находится правее '+cap+', поскольку '+b+'·'+S+'/'+(a+b)+' > '+cap+'. До границы затраты убывают. Поэтому C ≥ '+a+'·'+cap+'² + '+b+'(S−'+cap+')². Из бюджета получаем (S−'+cap+')² ≤ '+d*d+', а значит S ≤ '+S+'. Если S < '+S+', выпуск уже меньше. Распределение x = '+cap+', y = '+d+' допустимо и расходует ровно '+B+'.'};
 };
 const integerBudget=(a,b,B)=>{
  const bound=Math.floor(Math.sqrt(B*(a+b)/(a*b))+1e-10), options=[];
  for(let S=bound;S>=0;S--){
   let vals=Array.from({length:S+1},(_,x)=>a*x*x+b*(S-x)**2),C=Math.min(...vals);
   if(C>B)continue;
   if(vals.filter(v=>v===C).length!==1)throw Error('integer budget tie');
   let x=vals.indexOf(C),y=S-x;
   options.push(S,x,y,C);
   break;
  }
  const [S,x,y,C]=options;
  const near=Math.floor(b*S/(a+b)),next=Math.ceil(b*S/(a+b));
  const cost=v=>a*v*v+b*(S-v)**2;
  if(S!==bound)throw Error('chosen budget must attain integer bound');
  return {kind:'integerBudget',params:{a,b,B},prompt:base(a,b)+'Бюджет '+B+' денежных единиц, изделия неделимы. Найдите наибольшее суммарное число изделий. Среди распределений с максимальным выпуском найдите то, у которого затраты минимальны.',
   fields:fields(['Максимальное целое число изделий',S,'integer'],['Выпуск первого предприятия',x,'fixed'],['Выпуск второго предприятия',y,'model'],['Минимальные затраты для этого выпуска',C,'integer']),
   hint:'Сначала получите непрерывную верхнюю оценку для S = x + y: C ≥ '+a*b+'S²/'+(a+b)+'. Затем проверьте достижимость целого S и сравните соседние целые x около вершины.',
   proof:'Пусть S = x + y. Выделим квадрат: C = '+(a+b)+'(x − '+b+'S/'+(a+b)+')² + '+a*b+'S²/'+(a+b)+'. Тогда '+a*b+'S²/'+(a+b)+' ≤ '+B+', откуда целое S ≤ '+bound+'. При x = '+x+', y = '+y+' имеем S = '+S+' и C = '+C+' ≤ '+B+'. Для этого выпуска квадрат минимален у ближайшего целого к вершине '+b*S+'/'+(a+b)+'. '+(near===next?'Сама вершина целая: x = '+near+'.':'Слева C('+near+') = '+cost(near)+', справа C('+next+') = '+cost(next)+'.')+' Поэтому единственное распределение с минимальными затратами: x = '+x+', y = '+y+'.'};
 };
 const stations=[
  {id:'model',title:'1. Построить модель',short:'Перевести условие в формулы и ограничения.',prereq:[],links:[['Текстовые задачи','/ege-profil/start/#fipi/2027/10'],['Цена и прибыль','#lesson/model-revenue']],tasks:[model(2,3,6,4,120),model(3,5,4,3,90),model(4,7,5,2,128),model(2,5,7,3,140),model(3,4,5,5,174),model(1,6,8,2,88)]},
  {id:'fixed',title:'2. Минимум затрат при заказе',short:'Исключить переменную, исследовать параболу.',prereq:['model'],links:[['Парабола',ext+'fn-parabola'],['Экстремумы',ext+'calc-extreme'],['Модель площади','#lesson/model-fence']],tasks:[fixed(2,3,4),fixed(3,5,3),fixed(4,1,6),fixed(2,5,3),fixed(5,7,2),fixed(3,2,8)]},
  {id:'budget',title:'3. Максимум выпуска при бюджете',short:'Получить верхнюю оценку и доказать достижимость.',prereq:['fixed'],links:[['Экстремумы',ext+'calc-extreme'],['Неравенства','#fipi/2027/15']],tasks:[budget(2,3,4),budget(3,4,3),budget(5,2,4),budget(1,4,5),budget(3,7,2),linear(2,5,9,6)]},
  {id:'boundary',title:'4. Ограничение мощности',short:'Проверить границы, даже если вершина найдена.',prereq:['fixed'],links:[['Граница меняет оптимум','#lesson/model-boundary']],tasks:[fixed(2,3,4,8),fixed(3,5,3,11),fixed(4,1,7,10),capBudget(2,3,5,7),capBudget(3,5,8,6),linear(3,7,12,5)]},
  {id:'integer',title:'5. Целочисленный выбор',short:'Не округлять наугад: сравнить допустимые варианты.',prereq:['fixed','boundary'],links:[['Целочисленная оптимизация','#lesson/model-discrete'],['Числа и их свойства','#fipi/2027/19']],tasks:[integer(2,3,11),integer(3,4,12),integer(4,1,13),integer(2,5,19),integerBudget(2,3,500),integerBudget(3,4,750)]},
  {id:'payoff',title:'6. Окупаемость и минимальная цена',short:'Сначала максимизировать прибыль, затем решить обратную задачу.',prereq:['fixed','budget'],links:[['Прибыль','#lesson/model-revenue'],['Проценты и платежи','/ege-profil/start/#fipi/2027/16']],tasks:[payoff(1,2,5,6,4),payoff(2,3,6,5,3),payoff(1,4,7,8,5),payoff(3,5,10,4,6),payoff(2,7,8,7,3),payoff(4,3,12,5,4)]},
  {id:'timing',title:'7. Оптимальный момент продажи',short:'Сравнить соседние годы, учесть сложные проценты.',prereq:['model','integer'],links:[['Финансовые модели','/ege-profil/start/#fipi/2027/16'],['Целочисленный выбор','#lesson/model-discrete']],tasks:[timing(1.5,12),timing(1.25,20),timing(1.1,25),timing(1.2,18),timing(1.4,15),timing(1.6,12)]},
  {id:'mixed',title:'8. Самостоятельная работа №16',short:'Распознать метод без подсказки в названии. Написать обоснование.',prereq:['budget','boundary','integer','payoff','timing'],links:[['Все письменные задачи №16','#fipi/2027/16']],tasks:[budget(4,3,5),payoff(2,5,9,6,4),timing(1.3,20),capBudget(4,5,6,7),integerBudget(4,3,900),linear(4,9,7,8)]}
 ];

 const firstMove={
  model:['Что нужно записать прежде всего?','Выразить затраты каждого предприятия через выпуск и сложить их.','Сразу дифференцировать сумму x+y.','Сложить количества изделий вместо затрат.'],
  fixed:['Как сократить число неизвестных?','Из x+y=S выразить y=S−x и подставить в затраты.','Положить x=y без проверки коэффициентов.','Минимизировать только затраты первого предприятия.'],
  budget:['Как получить верхнюю границу общего выпуска?','Обозначить S=x+y и оценить снизу затраты при фиксированном S.','Поделить весь бюджет пополам.','Максимизировать x и y независимо.'],
  capBudget:['Что сделать с ограничением мощности?','Сначала найти вершину параболы затрат при фиксированном общем выпуске, затем проверить допустимость.','Вычислить вершину и всегда принять её.','Отбросить ограничение мощности.'],
  linear:['Какую модель следует выбрать?','Записать линейные затраты и использовать предел выпуска более дешёвого предприятия.','Возвести объёмы производства в квадрат.','Разделить выпуск поровну.'],
  integer:['Как перейти от вещественного решения к целому?','Найти вершину, проверить два ближайших допустимых целых значения.','Всегда округлить вершину вверх.','Выбрать любое целое значение, удовлетворяющее условию.'],
  integerBudget:['Как доказать максимум целого выпуска?','Получить непрерывную верхнюю оценку, затем проверить достижимость целого результата.','Сразу округлить найденные объёмы обоих предприятий.','Проверить один допустимый вариант и объявить его лучшим.'],
  payoff:['С чего начать задачу об окупаемости?','Записать прибыль как выручку минус расходы и найти её максимум.','Приравнять годовую выручку к стоимости строительства.','Минимизировать цену, не учитывая расходы.'],
  timing:['Как определить лучший год без полного перебора?','Сравнить соседние значения итоговой суммы с учётом процентов.','Сравнить только цены пакета в разные годы.','Выбрать последний год автоматически.']
 };
 function mountDiscretePractice(main) {
  const cases = [{"b":7,"lo":0,"hi":6,"value":112,"why":"Ветви направлены вниз. Вершина при n = 7/2. Проверяем ближайшие допустимые целые числа. P(3) = 112; P(4) = 112.","answers":[3,4]},{"b":9,"lo":0,"hi":2,"value":114,"why":"Ветви направлены вниз. Вершина при n = 9/2. Она правее 2, поэтому максимум на правой границе. P(2) = 114.","answers":[2]},{"b":8,"lo":1,"hi":7,"value":116,"why":"Ветви направлены вниз. Вершина при n = 8/2. Проверяем ближайшие допустимые целые числа. P(4) = 116.","answers":[4]},{"b":3,"lo":3,"hi":7,"value":100,"why":"Ветви направлены вниз. Вершина при n = 3/2. Она левее 3, поэтому максимум на левой границе. P(3) = 100.","answers":[3]},{"b":11,"lo":2,"hi":8,"value":130,"why":"Ветви направлены вниз. Вершина при n = 11/2. Проверяем ближайшие допустимые целые числа. P(5) = 130; P(6) = 130.","answers":[5,6]},{"b":6,"lo":0,"hi":3,"value":109,"why":"Ветви направлены вниз. Вершина при n = 6/2. Проверяем ближайшие допустимые целые числа. P(3) = 109.","answers":[3]}];
  const box = document.createElement('details');
  box.className = 'panel';
  box.innerHTML = '<summary>Практикум: найдите все оптимальные целые значения</summary><form><p><label>Пример <select></select></label></p><p data-condition></p><label>Все значения n через точку с запятой <input required autocomplete="off"></label> <button type="submit">Проверить</button> <button type="button">Подсказка</button><p role="status"></p></form>';
  const form = box.querySelector('form');
  const select = form.querySelector('select');
  const answer = form.querySelector('input');
  const feedback = form.querySelector('[role=status]');
  cases.forEach((item, i) => select.add(new Option(String(i + 1), String(i))));
  const current = () => cases[select.selectedIndex];
  function show() {
   const {b, lo, hi} = current();
   form.querySelector('[data-condition]').textContent = 'При каких целых n от '+lo+' до '+hi+' включительно величина P(n) = 100 + '+b+'n − n² максимальна?';
   answer.value = '';
   feedback.textContent = '';
  }
  select.onchange = show;
  form.querySelector('[type=button]').onclick = () => {
   feedback.textContent = 'Найдите вершину параболы. Если она внутри отрезка, сравните ближайшие целые числа. Если снаружи, проверьте ближайшую границу.';
  };
  form.onsubmit = event => {
   event.preventDefault();
   const terms = answer.value.split(';').map(s => s.trim());
   if (!terms.every(s => /^[+-]?\d+$/.test(s))) {
    feedback.textContent = 'Введите целые числа через точку с запятой.';
    return;
   }
   const guesses = [...new Set(terms.map(Number))];
   const item = current();
   const correct = guesses.every(n => item.answers.includes(n));
   if (correct && guesses.length === item.answers.length) feedback.textContent = 'Верно. Максимум равен '+item.value+'. '+item.why;
   else if (correct) feedback.textContent = 'Это оптимальный вариант. Проверьте, есть ли соседнее целое с тем же результатом.';
   else feedback.textContent = 'Сверьте границы отрезка и сравните значения функции у ближайших к вершине допустимых целых.';
  };
  show();
  main.querySelector('.panel').after(box);
 }
 function evidenceFor(task){
  const p=task.params;
  const priced=p.a+'x² + '+p.b+'y²';
  const cost=p.a+'x + '+p.b+'y';
  switch(task.kind){
   case 'model':
    return {facts:[['Выпуск','x = '+p.x+', y = '+p.y],['Затраты',priced],['Бюджет','C ≤ '+p.B]],question:'Как проверить допустимость именно этого плана?',valid:'Подставить оба выпуска, сложить затраты и сравнить сумму с бюджетом.',trap:'Проверить, что каждое предприятие по отдельности укладывается в бюджет.',why:'У предприятий общий бюджет. Для ответа о допустимости достаточно проверить сумму затрат на данном плане.'};
   case 'fixed':
   case 'integer':{
    const bounds=p.cap==null?'0 ≤ x ≤ '+p.S:'0 ≤ x ≤ '+Math.min(p.S,p.cap);
    const discrete=task.kind==='integer';
    return {facts:[['Заказ','x + y = '+p.S],['Допустимый x',bounds+(discrete?', x целое':'')],['Минимизируем',priced]],question:'Как обосновать минимум затрат?',valid:discrete?'Показать, как меняется функция по обе стороны вершины, и сравнить ближайшие допустимые целые.':'Исследовать затраты на всём допустимом промежутке и указать распределение, на котором минимум достигается.',trap:'Подобрать распределение с малыми затратами и проверить сумму выпуска.',why:discrete?'Сравнить два числа достаточно после обоснования, почему остальные целые хуже.':'Вершина может оказаться за границей допустимого промежутка. Проверьте границу и достижимость минимума.'};
   }
   case 'budget':
   case 'capBudget':
   case 'linear':
   case 'integerBudget':{
    const amounts=task.kind==='integerBudget'?'x, y — целые, x ≥ 0, y ≥ 0':p.cap==null?'x ≥ 0, y ≥ 0':'0 ≤ x ≤ '+p.cap+', y ≥ 0';
    return {facts:[['Ограничения',amounts],['Общий бюджет',(task.kind==='linear'?cost:priced)+' ≤ '+p.B],['Максимизируем','S = x + y']],question:'Нашли допустимый выпуск S*. Что нужно ещё для доказательства максимума?',valid:'Доказать S ≤ S* для любого допустимого плана и предъявить план, дающий S*.',trap:'Потратить весь бюджет на один выбранный план.',why:'Полное расходование бюджета само по себе допускает невыгодное распределение. Для максимума нужны верхняя оценка и пример равенства.'+(task.kind==='integerBudget'?' Для достигнутого целого выпуска отдельно найдите наименьшие затраты.':'')};
   }
   case 'payoff':
    return {facts:[['Сначала фиксируем','Цена p'],['Выбираем выпуск','x ≥ 0, прибыль = выручка − расходы'],['Проверяем срок',p.n+' × годовая прибыль ≥ '+p.I+' млн руб.']],question:'Как подтвердить, что найденная цена действительно наименьшая?',valid:'При меньших ценах даже наибольшей годовой прибыли недостаточно. При найденной цене показать допустимый выпуск.',trap:'Предъявить один выпуск, при котором мастерская окупается при найденной цене.',why:'Один пример доказывает окупаемость. Чтобы исключить меньшие цены, сначала оцените сверху прибыль при каждой из них.'};
   case 'timing':
    return {facts:[['Продажа в конце года','1 ≤ t ≤ '+p.T+', t целое'],['Первое начисление','В конце следующего года'],['Всего начислений',p.T+' − t']],question:'Как исключить все остальные годы продажи?',valid:'Показать, что отношение соседних сумм убывает, и определить, где оно переходит через 1.',trap:'Найти один год с большим итогом, чем год непосредственно перед ним.',why:'Одно сравнение исключает только один год. Монотонность отношения объясняет рост до максимума и убывание после него.'};
  }
 }
 function hasSquareStep(task){return task.kind==='budget'||task.kind==='integerBudget';}
 function squarePanel(task,i){
  if(!hasSquareStep(task))return '';
  const {a,b}=task.params;
  const coefficients=i%2 ? [-2*b,-b] : [-b,-2*b];
  const reasons=[['square','Квадрат неотрицателен. Для равенства нужно x = '+b+'S/'+(a+b)+'.'],['spent','Для равенства достаточно полностью израсходовать бюджет.']];
  if(i%2===0)reasons.reverse();
  return '<section id="oc-square" aria-labelledby="oc-square-title"><h4 id="oc-square-title">Откуда берётся нижняя оценка затрат?</h4><p>Положите S = x + y. После подстановки затраты равны '+a+'x² + '+b+'(S − x)². Каков коэффициент при Sx после раскрытия скобок?</p>'+
   '<div class="actions">'+coefficients.map(value=>'<button type="button" class="button quiet" data-oc-coefficient="'+value+'">'+String(value).replace('-','−')+'</button>').join('')+'</div><p id="oc-expansion-note" role="status"></p>'+
   '<div id="oc-square-bound" hidden><p>Выделим полный квадрат. Получаем C = '+(a+b)+'(x − '+b+'S/'+(a+b)+')² + '+(a*b)+'S²/'+(a+b)+'. Почему второе слагаемое даёт нижнюю оценку и когда она точна?</p><div class="actions">'+
   reasons.map(([value,label])=>'<button type="button" class="button quiet" data-oc-square-reason="'+value+'">'+label+'</button>').join('')+'</div><p id="oc-bound-note" role="status"></p></div></section>';
 }
 function bindSquarePanel(parent,task,coefficients,reasons,onPick){
  const panel=parent.querySelector('#oc-square');
  if(!panel)return;
  const {a,b}=task.params;
  const coefficientButtons=[...panel.querySelectorAll('[data-oc-coefficient]')];
  const reasonButtons=[...panel.querySelectorAll('[data-oc-square-reason]')];
  function renderSquare(){
   const expanded=coefficients.includes(-2*b),proved=reasons.includes('square');
   coefficientButtons.forEach(btn=>{const value=Number(btn.dataset.ocCoefficient);btn.disabled=expanded||coefficients.includes(value);btn.setAttribute('aria-pressed',String(coefficients.at(-1)===value));});
   panel.querySelector('#oc-square-bound').hidden=!expanded;
   panel.querySelector('#oc-expansion-note').textContent=expanded?'Верно. C = '+(a+b)+'x² − '+2*b+'Sx + '+b+'S².':coefficients.length?'В (S − x)² средний член равен −2Sx. Умножьте его на '+b+'.':'';
   reasonButtons.forEach(btn=>{const value=btn.dataset.ocSquareReason;btn.disabled=proved||reasons.includes(value);btn.setAttribute('aria-pressed',String(reasons.at(-1)===value));});
   panel.querySelector('#oc-bound-note').textContent=proved?'Верно. При фиксированном S квадрат обращается в ноль в указанной вершине. '+(task.kind==='integerBudget'?'Если вершина нецелая, сравните ближайшие допустимые целые x.':'Затем проверьте, достижима ли граница выпуска при данном бюджете.'):reasons.length?'При C = B деньги израсходованы полностью. Для равенства в оценке затрат найдите, когда квадрат равен нулю.':'';
  }
  panel.addEventListener('click',event=>{
   const button=event.target.closest('button');
   if(!button||button.disabled||panel.closest('#oc-evidence').hidden)return;
   if(button.hasAttribute('data-oc-coefficient')){
    const value=Number(button.dataset.ocCoefficient);coefficients.push(value);renderSquare();onPick('coefficients',value);
   }else if(button.hasAttribute('data-oc-square-reason')&&coefficients.includes(-2*b)){
    const value=button.dataset.ocSquareReason;reasons.push(value);renderSquare();onPick('reasons',value);
   }else return;
  });
  renderSquare();
 }
 function firstMovePanel(t,i,e){
  const a=firstMove[t.kind];
  if(!a||!e)return '';
  const choices=Array.from({length:3},(_,j)=>1+(j+i+1)%3);
  const proofChoices=i%2?[true,false]:[false,true];
  return '<details id="oc-firstmove"><summary>Не знаю, как начать</summary><div class="panel"><p>'+esc(a[0])+'</p><div class="actions">'+choices.map(k=>'<button class="button quiet" type="button" data-oc-move="'+k+'">'+esc(a[k])+'</button>').join('')+'</div><p id="oc-move-note" role="status"></p><section id="oc-evidence" hidden><h3>Свяжите условия модели</h3><dl style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(9rem,100%),1fr));gap:.5rem">'+e.facts.map(([label,value])=>'<div style="border-inline-start:3px solid var(--accent);padding:.4rem .6rem"><dt><strong>'+esc(label)+'</strong></dt><dd style="margin:0">'+esc(value)+'</dd></div>').join('')+'</dl><div id="oc-proof-choice"><p>'+esc(e.question)+'</p><div class="actions">'+proofChoices.map(valid=>'<button class="button quiet" type="button" data-oc-evidence="'+(valid?'valid':'trap')+'">'+esc(valid?e.valid:e.trap)+'</button>').join('')+'</div><p id="oc-evidence-note" role="status"></p></div>'+squarePanel(t,i)+'</section></div></details>';
 }
 const hasModel=t=>['fixed','budget','capBudget','linear','integer','integerBudget'].includes(t.kind);
 function labPanel(t){
  if(!hasModel(t))return '';
  const controls=t.params.S==null
   ? '<p>Предположите, какой общий выпуск удастся оплатить. Распределите его между предприятиями и сравните затраты с бюджетом. Затем проверьте больший выпуск.</p><label for="oc-total">Пробный общий выпуск S</label><input type="number" id="oc-total" min="0" step="'+(t.kind==='integerBudget'?'1':'0.1')+'" value="1">'
   : '<p>Заказ равен '+t.params.S+'. Меняйте распределение и сравнивайте затраты.</p>';
  return '<details id="oc-lab" class="part2-lab"><summary>Исследовать модель на ползунке</summary><div class="panel">'+controls+'<label for="oc-x">Первое предприятие: x</label><input type="range" id="oc-x" min="0" step="'+(['integer','integerBudget'].includes(t.kind)?10:1)+'" value="0"><div id="oc-bars" aria-hidden="true" style="display:flex;height:1.6rem;border-radius:6px;overflow:hidden"><div style="background:#347dca;width:0%"></div><div style="background:#e9a44a;width:100%"></div></div><p id="oc-lab-out" role="status"></p><p class="caption">Одно допустимое распределение даёт пример. Чтобы доказать оптимальность, нужно исключить все лучшие результаты.</p></div></details>';
 }
 const index=new Map(stations.map(s=>[s.id,s]));
 const roomId=(station,index)=>'oc-'+station+'-'+(index+1);
 const href=(id,i)=>route+(id?'/'+id+(i===undefined?'':'/'+(i+1)):'');
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const link=(url,title,cls='button quiet')=>'<a class="'+cls+'" href="'+esc(url)+'">'+esc(title)+'</a>';
 function taskBody(t,i,r,room,evidence){
  return '<div class="task-layout"><section class="panel condition"><h2>Условие</h2><p>'+esc(t.prompt)+'</p>'+firstMovePanel(t,i,evidence)+labPanel(t)+'</section><section class="panel work"><h2>Ваше решение</h2><label for="oc-proof">Письменное обоснование</label><textarea id="oc-proof" '+(room?'maxlength="3200" ':'')+'rows="6" placeholder="Переменные, ограничения, функция, доказательство оптимальности, достижимость">'+esc(r.proof||'')+'</textarea><p class="caption">'+(room?'Письменное решение общее для участников комнаты. Его проверяет преподаватель.':'Обоснование сохраняется локально, но автоматически не оценивается.')+'</p><form id="oc-form">'+t.fields.map((f,j)=>'<p class="field"><label for="oc-'+j+'">'+esc(f.label)+'</label><input type="text" id="oc-'+j+'" data-oc-field="'+j+'" inputmode="decimal" '+(room?'maxlength="100" ':'')+'autocomplete="off" value="'+esc(r.inputs?.[j]||'')+'"></p>').join('')+'<div class="actions"><button class="button" type="submit">Проверить числа</button><button class="button quiet" type="button" id="oc-hint">Нужна подсказка</button><button class="button quiet" type="button" id="oc-example">Показать образец</button></div></form><div id="oc-help" role="status"></div><div id="oc-feedback" role="status">'+(r.correct?'Числовой ответ ранее принят. Обоснование — преподавателю.':'')+'</div></section></div>';
 }

 function bindModel(lab,t,onChange,restore){
  if(!lab)return;
  const range=lab.querySelector('#oc-x'),out=lab.querySelector('#oc-lab-out'),bars=lab.querySelector('#oc-bars').children;
  const total=lab.querySelector('#oc-total'),p=t.params;
   function display(){
    const S=total ? total.valueAsNumber : p.S;
    const valid=Number.isFinite(S)&&S>=0&&(!total||total.validity.valid)&&S<=Number.MAX_SAFE_INTEGER/10;
    range.disabled=!valid;
    if(!valid){
     if(restore)range.value='0';
     out.textContent=t.kind==='integerBudget'?'Введите целое неотрицательное число изделий.':'Введите неотрицательный выпуск с точностью до десятых.';
     bars[0].style.width=bars[1].style.width='0%';
     return;
    }
    range.max=String(Math.round(10*Math.min(p.cap??S,S)));
    const x=Number(range.value)/10,y=S-x;
    const C=t.kind==='linear'?p.a*x+p.b*y:p.a*x*x+p.b*y*y;
    const n=v=>Number(v.toFixed(2)).toLocaleString('ru-RU');
    bars[0].style.width=(S?100*x/S:0)+'%';
    bars[1].style.width=(S?100*y/S:0)+'%';
    out.textContent='x = '+n(x)+'; y = '+n(y)+'; затраты = '+n(C)+(p.B!=null?' при бюджете '+n(p.B)+(C<=p.B+1e-8?' · в пределах бюджета':' · бюджет превышен'):'');
   }

  const changed=()=>{display();onChange();};
  if(total)total.addEventListener('input',()=>{
   if(restore && total.value.length>40)total.value='';
   changed();
  });
  range.addEventListener('input',changed);
  lab.addEventListener('toggle',()=>{display();onChange();});
  if(restore && total)total.value=restore.total;
  display();
  if(restore){
   range.value=String(restore.ticks);
   lab.open=restore.labOpen;
   display();
  }
 }
 function numericErrors(task,raw){
  const values=raw.map(v=>v.trim().replace(',','.'));
  if(values.some(v=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)||!Number.isFinite(Number(v))))return null;
  return task.fields.filter((f,j)=>Math.abs(Number(values[j])-f.answer)>1e-8);
 }
 function bindFirstMove(panel,t,model,moves,reasoning,onPick){
  if(!panel)return;
  const evidence=panel.querySelector('#oc-evidence'),moveNote=panel.querySelector('#oc-move-note'),lastNote=panel.querySelector('#oc-evidence-note');
  const choices=[...panel.querySelectorAll('[data-oc-move]')],checks=[...evidence.querySelectorAll('[data-oc-evidence]')];
  function reflect(){
   const solved=moves.includes(1);
   choices.forEach(btn=>{
    const id=Number(btn.dataset.ocMove);
    btn.disabled=solved||moves.includes(id);
    btn.setAttribute('aria-pressed',String(moves.at(-1)===id));
   });
   evidence.hidden=moves.length===0;
   evidence.querySelector('#oc-proof-choice').hidden=!solved&&moves.length<2;
   if(moves.length)moveNote.textContent=solved?'Верно. Попыток: '+moves.length+'. '+t.hint:moves.length===1?'Прочитайте схему ниже: что дано, что выбираем и какую величину сравниваем? Попробуйте другой ход.':'Посмотрите на схему ниже, затем вернитесь к выбору первого хода.';
   checks.forEach(btn=>{
    btn.disabled=reasoning.includes('valid')||reasoning.includes(btn.dataset.ocEvidence);
    btn.setAttribute('aria-pressed',String(reasoning.at(-1)===btn.dataset.ocEvidence));
   });
   if(reasoning.length)lastNote.textContent=reasoning.includes('valid')?'Верно. '+model.why:'Пока обоснована только часть вывода. '+model.why;
  }
  choices.forEach(btn=>btn.onclick=()=>{
   const choice=Number(btn.dataset.ocMove);
   if(moves.includes(1)||moves.includes(choice))return;
   moves.push(choice);reflect();onPick('moves',choice);
  });
  checks.forEach(btn=>btn.onclick=()=>{
   const claim=btn.dataset.ocEvidence;
   if(evidence.querySelector('#oc-proof-choice').hidden||reasoning.includes('valid')||reasoning.includes(claim))return;
   reasoning.push(claim);reflect();onPick('claims',claim);
  });
  reflect();
 }
 function hasWork(r){
  return !!r && !!(r.viewed || r.correct || r.first || r.attempts || r.help || (typeof r.proof==='string' && r.proof.trim()) || (Array.isArray(r.inputs) && r.inputs.some(Boolean)));
 }
 function wasSeen(station, index){
  try{return hasWork(JSON.parse(localStorage.getItem(key)||'{}')?.[station+'-'+(index+1)]);}catch(_){return false;}
 }
 const reviewPrefix='mathexam:profile-optimal-choice:review:v1:';
 const day=24*60*60*1000;
 function reviewSkill(task){
  return task.kind==='fixed' && task.params.cap!==null?'fixed-with-capacity':task.kind;
 }
 function reviewAfterThreeDays(main,data){
  const now=Date.now(),groups=new Map();
  // A timestamp is written only by a successful personal submission. Opening the
  // map, drafts, wrong answers and classroom work cannot start or reset the timer.
  try{
   for(const station of stations)station.tasks.forEach((task,index)=>{
    const recordId=station.id+'-'+(index+1);
    const at=Number(localStorage.getItem(reviewPrefix+recordId));
    const valid=Number.isSafeInteger(at)&&at>0&&at<=now;
    const item={station,index,at:valid?at:0,seen:valid||hasWork(data[recordId])};
    const skill=reviewSkill(task);
    if(!groups.has(skill))groups.set(skill,[]);
    groups.get(skill).push(item);
   });
  }catch(_){return '';}
  const labels=main.ownerDocument?.defaultView?.ProfilePracticeConnectionData?.families || [];
  const due=[];
  for(const [skill,items] of groups){
   const source=items.reduce((last,item)=>!last||item.at>last.at?item:last,null);
   if(!source.at||now-source.at<3*day)continue;
   const eligible=items.filter(item=>item.station.id==='mixed'||item.index>0);
   const sameStation=eligible.filter(item=>item.station===source.station);
   const fresh=sameStation.find(item=>!item.seen)||eligible.find(item=>!item.seen);
   const again=sameStation.find(item=>item!==source)||eligible.find(item=>item!==source)||eligible[0];
   const target=fresh||again;
   if(!target)continue;
   const label=skill==='fixed-with-capacity'?'Минимум затрат при ограничении мощности':
    labels.find(row=>row.family==='oc/'+skill)?.skill || source.station.title;
   due.push({skill,label,target,at:source.at,repeat:!fresh});
  }
  if(!due.length)return '';
  due.sort((a,b)=>a.at-b.at);
  const rows=due.map(({skill,label,target,at,repeat})=>{
   const title=target.station.title+' · условие '+(target.index+1);
   const mode=repeat?'Повтор знакомого условия':'Другое условие без сохранённой работы';
   return '<li><strong>'+esc(label)+'</strong> · '+Math.floor((now-at)/day)+' дн. после принятого ответа. '+
    '<a data-oc-review="'+esc(skill)+'" href="'+esc(href(target.station.id,target.index))+'">'+mode+' · '+esc(title)+'</a></li>';
  });
  return '<section class="panel" aria-labelledby="oc-review-title"><h2 id="oc-review-title">Проверить через несколько дней</h2>'+
   '<p>Решите без подсказки и запишите обоснование. После принятого числового ответа следующая проверка этого навыка появится через три дня.</p><ul>'+rows.join('')+'</ul></section>';
 }
 function mount(main,parts,relatedPractice){
  let data={},storageOK=true;
  try{const raw=JSON.parse(localStorage.getItem(key)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))data=raw;}catch(e){storageOK=false;}
  function record(s,i){const id=s.id+'-'+(i+1);if(!data[id]||typeof data[id]!=='object')data[id]={attempts:0,help:false,first:false,correct:false,inputs:[],proof:''};return data[id];}
  const independently=s=>s.tasks.reduce((n,t,i)=>n+Number((s.id==='mixed'||i>0)&&record(s,i).first===true),0);
  const target=s=>s.id==='mixed'?3:2;
  const mastered=s=>independently(s)>=target(s);
  const completed=s=>s.tasks.reduce((n,t,i)=>n+Number((s.id==='mixed'||i>0)&&record(s,i).correct===true),0);
  const finished=s=>completed(s)>=target(s);
  const status=s=>mastered(s)?'Числовые ответы получены самостоятельно; проверьте обоснование':finished(s)?'Числовая часть пройдена; требуется повтор без помощи':independently(s)?'Есть самостоятельный ответ':'Ещё не пройдено';
  const eligible=(s,i)=>s.id==='mixed'||i>0;
  const fresh=s=>s.tasks.findIndex((t,i)=>eligible(s,i)&&!hasWork(record(s,i)));
  const next=stations.find(s=>!mastered(s)&&fresh(s)>=0)||stations.find(s=>!finished(s))||stations[stations.length-1];
  const node=id=>{const st=index.get(id);return '<a class="task-link" href="'+href(id)+'"><strong>'+esc(st.title)+'</strong><small>'+esc(status(st))+'</small></a>';};
  const map='<nav aria-label="Карта маршрутов оптимального выбора" class="oc-map"><div class="task-grid" style="width:100%">'+node('model')+node('fixed')+'</div><p class="caption">↓ Из минимума затрат — три направления</p><div class="task-grid" style="width:100%">'+node('budget')+node('boundary')+node('payoff')+'</div><p class="caption">↓ От ограничения мощности — целочисленные решения; от них — сравнение соседних годов</p><div class="task-grid" style="width:100%">'+node('integer')+node('timing')+'</div><p class="caption">↓ Объедините методы</p><div style="width:100%">'+node('mixed')+'</div></nav>';
  const warning='<p data-oc-storage class="warning" role="status"'+(storageOK?' hidden':'')+'>Браузер не сохраняет прогресс. Не закрывайте страницу до окончания работы.</p>';
  const s=index.get(parts[0]);
  if(!s){
   main.innerHTML='<a class="back" href="#fipi/2027/16">← Экономическая задача №16</a><p class="eyebrow">ЕГЭ профиль · №16 · авторская подготовка</p><h1>Школа оптимального выбора</h1><p class="lead">Выбрать лучшую модель, найти оптимум и доказать, что он достижим.</p>'+warning+'<section class="panel"><h2>Ваш маршрут</h2><p>'+stations.filter(finished).length+' из '+stations.length+' станций с завершённой числовой частью; '+stations.filter(mastered).length+' с самостоятельными числовыми ответами с первой попытки. Письменное решение проверяет преподаватель.</p><div class="actions">'+link(href(next.id,fresh(next)>=0?fresh(next):undefined),'Рекомендуемый следующий шаг','button')+link(href('model',1),'Входная проверка без подсказки')+link(href('mixed'),'Проверить себя без указания метода')+'</div>'+map+'<p>Можно войти в любую станцию. Если ошибка — выберите адресный тренажёр и решите новое условие.</p></section>'+reviewAfterThreeDays(main,data)+'<div class="grid">'+stations.map(st=>'<section class="card"><p class="eyebrow">'+esc(status(st))+'</p><h2>'+esc(st.title)+'</h2><p>'+esc(st.short)+'</p><p class="caption">'+independently(st)+' самостоятельных ответов; цель — '+target(st)+' без помощи</p>'+(st.prereq.length?'<p class="caption">Опора: '+st.prereq.map(id=>'<a href="'+href(id)+'">'+esc(index.get(id).title)+'</a>').join(' · ')+'</p>':'<p class="caption">Вход в маршрут</p>')+link(href(st.id),'Открыть станцию','button')+'</section>').join('')+'</div><section class="panel"><h2>Связанные тренажёры MathExam</h2><div class="actions">'+link(ext+'fn-parabola','График параболы')+link(ext+'calc-extreme','Производная и экстремумы')+link('#topic/optimization','36 задач общей оптимизации')+link('#fipi/2027/16','Письменная экономика')+'</div></section>';
   return;
  }
  const i=Number(parts[1])-1,t=s.tasks[i];
  if(!Number.isInteger(i)||!t){
   main.innerHTML='<a class="back" href="'+route+'">← Карта школы</a><h1>'+esc(s.title)+'</h1><p class="lead">'+esc(s.short)+'</p>'+warning+'<section class="panel"><h2>Выполните условия</h2><p>'+(s.id==='mixed'?'Шесть задач без указания метода. Цель — три новые задачи с первой попытки.':'Первое — с опорой, ещё пять — самостоятельно. Цель — два новых ответа с первой попытки.')+'</p><div class="actions">'+s.tasks.map((task,j)=>{const r=record(s,j);return link(href(s.id,j),(s.id!=='mixed'&&j===0?'Разобрать пример':'Условие '+(j+1))+(r.first?' · самостоятельно':r.correct?' · числовой ответ верен':hasWork(r)?' · открывалось':' · открыть'),'button');}).join('')+'</div></section><section class="panel"><h2>Если трудно</h2><div class="actions">'+s.prereq.map(id=>link(href(id),index.get(id).title)).join('')+s.links.map(([title,url])=>link(url,title)).join('')+'</div><p class="caption">После повторения вернитесь кнопкой браузера — черновик сохранится.</p></section><p>'+link(route,'Вернуться к карте')+'</p>';
   if (s.id === 'integer') mountDiscretePractice(main);
   // Links in station metadata use [label, href].
   return;
  }
  const guided=s.id!=='mixed'&&i===0,r=record(s,i),evidence=evidenceFor(t);
  const recordId=s.id+'-'+(i+1);
  let observed=JSON.parse(JSON.stringify(r));
  function persist(){
   try{
    const stored=JSON.parse(localStorage.getItem(key)||'{}');
    const records=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
    const saved=records[recordId];
    const prior=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{},next={...prior};
    // Only change fields edited here. Another tab may be writing the proof,
    // a different input, or a completely different task in the same school.
    for(const [field,value] of Object.entries(r)){
     if(['inputs','attempts','correct','first','help'].includes(field))continue;
     if(!(field in prior)||JSON.stringify(observed[field])!==JSON.stringify(value))next[field]=value;
    }
    if(Array.isArray(r.inputs)){
     next.inputs=Array.isArray(prior.inputs)?prior.inputs.slice():r.inputs.slice();
     r.inputs.forEach((value,index)=>{
      if(value!==(observed.inputs?.[index]??''))next.inputs[index]=value;
     });
    }
    const previousCount=Math.max(Number(prior.attempts)||0,Number(observed.attempts)||0);
    const added=Math.max(0,(Number(r.attempts)||0)-(Number(observed.attempts)||0));
    const earned=r.first===true && (observed.first===true||(!prior.help&&previousCount===0&&added===1));
    r.attempts=previousCount+added;
    r.help=!!(r.help||prior.help);r.correct=r.correct===true||prior.correct===true;r.first=prior.first===true||earned;
    Object.assign(next,{attempts:r.attempts,help:r.help,first:r.first,correct:r.correct});
    records[recordId]=next;
    localStorage.setItem(key,JSON.stringify(records));
    observed=JSON.parse(JSON.stringify(r));
   }catch(_){storageOK=false;const note=main.querySelector('[data-oc-storage]');if(note)note.hidden=false;}
  }
  if(!r.viewed){r.viewed=true;persist();}
  function connections(){
   if((!r.correct&&!r.attempts)||!relatedPractice)return '';
   const primary=fresh(s);
   const ids=[primary,i+1].filter(j=>j>=0&&j<s.tasks.length).map(j=>'optimal-choice/'+s.id+'/'+(j+1));
   return relatedPractice('optimal-choice/'+s.id+'/'+(i+1),ids);
  }
  main.innerHTML='<a class="back" href="'+href(s.id)+'">← '+esc(s.title)+'</a><p class="eyebrow">'+(guided?'Учебный пример':'Самостоятельное условие')+' · '+(i+1)+' из '+s.tasks.length+'</p><h1>'+(s.id==='mixed'?'Задача №16':esc(s.title))+'</h1>'+warning+(!guided&&r.help?'<p class="hint">Это знакомое условие: помощь уже открывалась. Ответ не будет новой самостоятельной попыткой.</p>':!guided&&r.attempts&&!r.first?'<p class="caption">Это повтор после первой попытки; числовой ответ будет отмечен отдельно.</p>':'')+taskBody(t,i,r,false,evidence)+'<section class="panel"><h2>Куда дальше</h2><div class="actions">'+(i+1<s.tasks.length?'<a data-oc-next class="button quiet" href="'+href(s.id,i+1)+'">Следующее условие</a>':'')+link(href(s.id),'Все условия станции')+link(route,'Карта школы')+'</div><div id="oc-connections">'+connections()+'</div></section>';
  function removeRepeatedNext(){
   const next=main.querySelector('[data-oc-next]'), related=main.querySelector('[data-practice-link="near"]');
   if(next && related && next.getAttribute('href')===related.getAttribute('href'))next.hidden=true;
  }
  removeRepeatedNext();
  const form=main.querySelector('#oc-form'),inputs=[...form.querySelectorAll('[data-oc-field]')],feedback=main.querySelector('#oc-feedback'),help=main.querySelector('#oc-help'),proof=main.querySelector('#oc-proof');
  const host=main.ownerDocument.defaultView;
  if(host.self===host.top && !host.MathExamTrainerOffline){
   const roomLink=main.ownerDocument.createElement('a');
   const trainer='/trainers/ege-part-two-workshop.html#task/'+roomId(s.id,i);
   roomLink.href='/trainers/trainer-board.html?'+new URLSearchParams({trainer});
   roomLink.textContent='Разобрать это условие на совместной доске';
   main.querySelector('.condition').append(roomLink);
  }
  function saveDraft(){r.inputs=inputs.map(el=>el.value);r.proof=proof.value;persist();}
  inputs.forEach(el=>el.addEventListener('input',saveDraft));proof.addEventListener('input',saveDraft);
  function showHelp(text){r.help=true;saveDraft();help.innerHTML='<p class="hint">'+esc(text)+'</p><p class="caption">Это условие с опорой; для самостоятельной отметки возьмите другое.</p>';}
  main.querySelector('#oc-hint').onclick=()=>showHelp(t.hint);
  main.querySelector('#oc-example').onclick=()=>showHelp(t.proof);

  const firstPanel=main.querySelector('#oc-firstmove');
  if(firstPanel){
   const moves=Array.isArray(r.moveChoices)?r.moveChoices:[];
   const reasoning=Array.isArray(r.proofChoices)?r.proofChoices:[];
   firstPanel.addEventListener('toggle',()=>{if(firstPanel.open){r.help=true;saveDraft();}});
   const coefficients=Array.isArray(r.squareCoefficients)?r.squareCoefficients:[];
   const reasons=Array.isArray(r.squareReasons)?r.squareReasons:[];
   bindSquarePanel(firstPanel,t,coefficients,reasons,()=>{
    r.squareCoefficients=coefficients;r.squareReasons=reasons;r.help=true;saveDraft();
   });
   bindFirstMove(firstPanel,t,evidence,moves,reasoning,()=>{
    r.moveChoices=moves;r.proofChoices=reasoning;r.help=true;saveDraft();
   });
  }
  const lab=main.querySelector('#oc-lab');
  bindModel(lab,t,()=>{if(lab.open){r.help=true;saveDraft();}});
  if(guided)showHelp(t.hint);
  form.onsubmit=e=>{
   e.preventDefault();saveDraft();
   const wrong=numericErrors(t,inputs.map(el=>el.value));
   if(wrong===null){feedback.textContent='Заполните все поля числами. Это не математическая попытка.';return;}
   r.attempts=(Number(r.attempts)||0)+1;
   if(!wrong.length){
    r.correct=true;if(!guided&&!r.help&&r.attempts===1)r.first=true;
    persist();
    try{localStorage.setItem(reviewPrefix+recordId,String(Date.now()));}
    catch(_){const note=main.querySelector('[data-oc-storage]');if(note)note.hidden=false;}
    const outcome=r.first?(r.attempts===1&&!r.help?'Первая самостоятельная попытка.':'Это повтор. Прежний самостоятельный результат сохранён.'):'Условие решено с опорой или после исправления.';
    feedback.innerHTML='<p class="complete">Числовые ответы верны. '+outcome+'</p><p>Сверьте обоснование: модель, допустимость, доказательство глобального оптимума, достижимость и ответ. Оно не проверяется автоматически.</p>'+(fresh(s)>=0?link(href(s.id,fresh(s)),'Другое условие без подсказки','button'):link(route,'Вернуться к маршруту','button'));}
   else{persist();const ids=[...new Set(wrong.map(f=>f.repair))];feedback.innerHTML='<p>Проверьте поля: '+wrong.map(f=>esc(f.label)).join('; ')+'.</p><p>Отработайте нужный навык, затем вернитесь к условию:</p><div class="actions">'+ids.map(id=>{const repair=index.get(id);return link(href(id,0),'Разобрать пример: '+repair.title)+repair.links.slice(0,1).map(([title,url])=>link(url,'Вспомнить: '+title)).join('');}).join('')+'</div>';}
   main.querySelector('#oc-connections').innerHTML=connections();removeRepeatedNext();
  };
 }
 // The classroom projection uses only one current task. No participant's
 // personal attempts, marks, storage keys or drafts are read by this entry point.
 function emptyRoom(t,guided){
  return {inputs:t.fields.map(()=>''),proof:'',help:guided?'hint':'',firstOpen:false,moves:[],claims:[],
   labOpen:false,total:hasModel(t)&&t.params.S==null?'1':'',ticks:0,checked:false};
 }
 function validRoomModel(t,v){
  if(!hasModel(t))return !v.labOpen && v.total==='' && v.ticks===0;
  const fixed=t.params.S;
  if(fixed!=null && v.total!=='')return false;
  // The browser emits its normalized number control, including an empty
  // value or a finite trial outside the allowed range and input step.
  if(v.total!=='' && (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.total) || !Number.isFinite(Number(v.total))))return false;
  const S=fixed??(v.total===''?NaN:Number(v.total));
  const integer=t.kind==='integer' || t.kind==='integerBudget';
  const stepUnits=integer?S:S*10;
  if(!Number.isFinite(S) || S<0 || S>Number.MAX_SAFE_INTEGER/10 ||
    Math.abs(stepUnits-Math.round(stepUnits))>1e-7)return v.ticks===0;
  return v.ticks<=Math.round(10*Math.min(t.params.cap??S,S)) && (!integer || v.ticks%10===0);
 }
 const authors={teacher:'Учитель',student:'Ученик',local:'Участник',previous:'Прежний выбор'};
 function restoreRoom(v){
  if(!v || !Object.hasOwn(v,'move') || Object.hasOwn(v,'moves') || Object.hasOwn(v,'claims') ||
    !Number.isInteger(v.move) || v.move<0 || v.move>3)return v;
  const {move,...rest}=v;
  return {...rest,moves:move?[{value:move,by:'previous'}]:[],claims:[]};
 }
 function validPicks(picks,allowed,correct){
  if(!Array.isArray(picks)||picks.length>allowed.length)return false;
  const seen=new Set();
  return picks.every((pick,i)=>{
   if(!pick || Object.keys(pick).length!==2 || !Object.hasOwn(pick,'value') || !Object.hasOwn(pick,'by') ||
     !allowed.includes(pick.value) || typeof pick.by!=='string' || !Object.hasOwn(authors,pick.by) || seen.has(pick.value) ||
     (pick.value===correct && i+1!==picks.length))return false;
   seen.add(pick.value);return true;
  });
 }
 function validSquareWork(t,v){
  if(!Object.hasOwn(v,'squareWork'))return true;
  const work=v.squareWork;
  return hasSquareStep(t)&&v.moves.length>0&&!!work&&typeof work==='object'&&
   Object.keys(work).length===2&&Object.hasOwn(work,'coefficients')&&Object.hasOwn(work,'reasons')&&
   validPicks(work.coefficients,[-t.params.b,-2*t.params.b],-2*t.params.b)&&work.coefficients.length>0&&
   validPicks(work.reasons,['spent','square'],'square')&&(!work.reasons.length||work.coefficients.some(p=>p.value===-2*t.params.b));
 }
 function validRoom(t,v){
  const base=emptyRoom(t,false);
  return !!v && typeof v==='object' && !Array.isArray(v) &&
   Object.keys(v).length===Object.keys(base).length+Number(Object.hasOwn(v,'squareWork')) && Object.keys(base).every(k=>Object.hasOwn(v,k)) &&
   Array.isArray(v.inputs) && v.inputs.length===t.fields.length && v.inputs.every(x=>typeof x==='string' && x.length<=100) &&
   typeof v.proof==='string' && v.proof.length<=3200 && ['','hint','example'].includes(v.help) &&
   typeof v.firstOpen==='boolean' && validPicks(v.moves,[1,2,3],1) && validPicks(v.claims,['trap','valid'],'valid') &&
   (!v.claims.length || v.moves.length>=2 || v.moves.some(p=>p.value===1)) && validSquareWork(t,v) &&
   typeof v.labOpen==='boolean' && typeof v.total==='string' && v.total.length<=40 &&
   Number.isSafeInteger(v.ticks) && v.ticks>=0 && validRoomModel(t,v) && typeof v.checked==='boolean';
 }
 function mountRoom(main,t,i,v,onChange,actor){
  const model=evidenceFor(t);
  main.innerHTML=taskBody(t,i,v,true,model);
  const find=q=>main.querySelector(q), form=find('#oc-form'), inputs=[...form.querySelectorAll('[data-oc-field]')];
  const first=find('#oc-firstmove'),lab=find('#oc-lab'),total=find('#oc-total'),range=find('#oc-x');
  const proof=find('#oc-proof'),help=find('#oc-help'),feedback=find('#oc-feedback');
  const moves=v.moves.slice(),claims=v.claims.slice();
  const coefficients=v.squareWork?.coefficients.slice()||[],reasons=v.squareWork?.reasons.slice()||[];
  let helpKind=v.help,checked=v.checked;
  function snapshot(){
   if(!main.contains(form))return;
   onChange({inputs:inputs.map(el=>el.value),proof:proof.value,help:helpKind,
    firstOpen:!!first?.open,moves:moves.slice(),claims:claims.slice(),labOpen:!!lab?.open,total:total?total.value:v.total,
    ticks:range?Number(range.value):0,checked,...(coefficients.length?{squareWork:{coefficients:coefficients.slice(),reasons:reasons.slice()}}:{})});
  }
  function showHelp(){help.textContent=helpKind==='hint'?t.hint:helpKind==='example'?t.proof:'';}
  function showCheck(){
   if(!checked){feedback.textContent='';return;}
   const wrong=numericErrors(t,inputs.map(el=>el.value));
   feedback.textContent=wrong===null?'Заполните все поля числами.':wrong.length?
    'Проверьте поля: '+wrong.map(f=>f.label).join('; '):
    'Числовые ответы верны. Обсудите ограничения и доказательство оптимальности.';
  }
  find('#oc-hint').onclick=()=>{helpKind='hint';showHelp();snapshot();};
  find('#oc-example').onclick=()=>{helpKind='example';showHelp();snapshot();};
  inputs.forEach(el=>el.addEventListener('input',()=>{checked=false;showCheck();snapshot();}));
  proof.oninput=snapshot;
  form.onsubmit=event=>{event.preventDefault();checked=true;showCheck();snapshot();};
  if(first){
   const history=main.ownerDocument.createElement('p');history.id='oc-room-picks';first.append(history);
   function showPicks(){
    const trace=(list,label)=>list.length?label+': '+list.map(p=>authors[p.by]+' — '+(label==='Ход'?firstMove[t.kind][p.value]:p.value==='valid'?model.valid:model.trap)).join(' → '):'';
    const expansion=coefficients.map(p=>authors[p.by]+' — '+p.value).join(' → ');
    const equality=reasons.map(p=>authors[p.by]+' — '+(p.value==='square'?'нулевой квадрат':'полный бюджет')).join(' → ');
    history.textContent=[trace(moves,'Ход'),trace(claims,'Обоснование'),expansion&&'Коэффициент: '+expansion,equality&&'Равенство: '+equality].filter(Boolean).join('. ');
   }
   first.open=v.firstOpen;
   first.addEventListener('toggle',snapshot);
   bindSquarePanel(first,t,coefficients.map(p=>p.value),reasons.map(p=>p.value),(kind,value)=>{
    (kind==='coefficients'?coefficients:reasons).push({value,by:actor?.()||'local'});showPicks();snapshot();
   });
   bindFirstMove(first,t,model,moves.map(p=>p.value),claims.map(p=>p.value),(kind,value)=>{
    (kind==='moves'?moves:claims).push({value,by:actor?.()||'local'});showPicks();snapshot();
   });
   showPicks();
  }
  bindModel(lab,t,snapshot,v);showHelp();showCheck();
 }
 return {route,href,stations,mount,wasSeen,roomId,emptyRoom,restoreRoom,validRoom,mountRoom};

});
