/* Same expression, different quantifier, domain, or target.
   Each comparison is unlocked by solving both sides. */
(function(root){
'use strict';
const pairs=[
 {title:'Меняется область поиска',tasks:[
  ['При каких a уравнение x² − 6x + a = 0 не имеет действительных корней?',
   'Сравню минимум параболы с нулём.','Проверю только значения при x = 0 и x = 2.',
   'На всей прямой есть ещё вершина. Сравни высоту в ней с высотой в концах отрезка.',
   '(9;+∞)','Представь выражение как (x − 3)² + a − 9. При равенстве минимума нулю есть корень.',
   'Минимум a − 9 достигается при x = 3. Чтобы корней не было, требуется a > 9. При a ≤ 9 уравнение (x − 3)² = 9 − a имеет решение.'],
  ['При каких a уравнение x² − 6x + a = 0 имеет ровно один корень на [0; 2]?',
   'Сравню значения в концах и докажу монотонность на отрезке.','Потребую нулевой дискриминант.',
   'При нулевом дискриминанте корень x = 3 лежит за пределами отрезка. Из двух корней один может попасть на отрезок.',
   '[0;8]','Проверь, как меняется (x − 3)² на отрезке. Подойдут ли концы?',
   'На [0; 2] квадрат (x − 3)² строго убывает. Исходная функция непрерывна и убывает от a до a − 8. Ровно один нуль будет при a ≥ 0 и a − 8 ≤ 0. Оба конца допустимы.']
 ],why:'На всей прямой решает высота вершины. На отрезке вершина недоступна, проверяем границы и строгую монотонность.'},
 {title:'Меняется допустимость корня',tasks:[
  ['При каких a уравнение (x − 2)(x − a) = 0 имеет ровно один различный корень?',
   'Проверю совпадение корней.','Разделю равенство на x − 2 без условий.',
   'При x = 2 равенство верно при любом a. Деление уберёт этот корень.',
   '2','При a = 0 выпиши оба x. При каком a они станут одним числом?',
   'Множители дают x = 2 и x = a. Множество состоит из одного числа тогда и только тогда, когда a = 2.'],
  ['При каких a уравнение (x − 2)(x − a)/(x − 2) = 0 имеет ровно один различный корень?',
   'Сначала исключу нуль знаменателя.','Как и в произведении, потребую совпадения корней числителя.',
   'Общий нуль числителя и знаменателя не считается решением дробного уравнения.',
   '(-∞;2) ∪ (2;+∞)','После сокращения остаётся x = a. Когда он запрещён?',
   'При x ≠ 2 исходная дробь равна x − a. Единственный кандидат x = a допустим для всех a, кроме 2. При a = 2 решений нет.']
 ],why:'В первой задаче решает совпадение. Во второй та же точка исключается из-за знаменателя.'},
 {title:'Меняется требование к параболе',tasks:[
  ['При каких a уравнение x² − 2ax + a + 2 = 0 имеет два различных положительных корня?',
   'Проверю дискриминант, сумму и произведение.','Достаточно положительного дискриминанта.',
   'При a = −3 дискриминант положителен, но произведение корней отрицательно.',
   '(2;+∞)','Для двух положительных корней сумма обязана быть положительна. Пересеки это условие с D > 0 и положительным произведением.',
   'D/4 = (a − 2)(a + 1) > 0 при a < −1 или a > 2. По теореме Виета нужны ещё 2a > 0 и a + 2 > 0. Их пересечение даёт a > 2. Все три условия вместе достаточны.'],
  ['При каких a неравенство x² − 2ax + a + 2 ≥ 0 верно при каждом действительном x?',
   'Проверю знак минимума по x.','Проверю знак выражения только при x = 0.',
   'При a = 3 в нуле выражение положительно, а при x = 3 оно отрицательно.',
   '[-1;2]','Выдели (x − a)². Какое x обнуляет этот квадрат?',
   'Минимум равен −a² + a + 2 и достигается при x = a. Требуется (a − 2)(a + 1) ≤ 0. Получаем −1 ≤ a ≤ 2. Нулевой минимум разрешён.']
 ],why:'Для двух различных корней требуется D > 0. Для неотрицательности при всех x у этой параболы требуется D ≤ 0. Касание подходит лишь во втором случае.'}
];
function render(main,marks,save){
 main.innerHTML='<section><p class="tag">Сравнение · три пары</p><h1>Похожая запись, другой ход</h1><p>Сравни формулировки в каждой паре. Для каждой задачи выбери обоснованный первый ход и введи полный ответ. После двух верных ответов откроется сравнение.</p><p class="small">Можно вводить промежутки, объединения, числа и неравенства с a. Для бесконечности подходит inf.</p></section>';
 pairs.forEach((p,k)=>{
  const panel=document.createElement('section');
  panel.innerHTML='<h2>Пара '+(k+1)+'</h2><div class="grid"></div>';
  main.append(panel);
  const summary=document.createElement('div');panel.append(summary);
  const finish=()=>{
   if([0,1].every(j=>marks['pair'+(2*k+j)]))summary.innerHTML='<p class="ok"><b>'+p.title+'.</b> '+p.why+'</p>';
  };
  p.tasks.forEach(([q,yes,no,counter,key,hint,why],j)=>{
   const n=2*k+j,id='pair'+n;
   const box=document.createElement('article');
   box.id=id;panel.querySelector('.grid').append(box);
   const problem='<p class="problem">'+q+'</p>';
   const solved=()=>{
    box.innerHTML=problem+'<p class="ok">'+yes+'</p><p>'+why+'</p><p><b>Ответ — '+key+'</b></p>';
    finish();
   };
   if(marks[id])return solved();
   box.innerHTML=problem+'<div class="select"></div><p aria-live="polite"></p>';
   const reply=box.lastChild;
   const options=[yes,no];if(Math.random()<0.5)options.reverse();
   for(const s of options){
    const button=document.createElement('button');button.className='pick';button.textContent=s;
    box.querySelector('.select').append(button);
    button.onclick=()=>{
     if(s!==yes){reply.className='warn';reply.textContent=counter;return}
     box.innerHTML=problem+'<p class="ok">'+s+'</p><form><label>Все значения a<input maxlength="240" autocomplete="off"></label><button class="main">Проверить ответ</button></form><p aria-live="polite"></p>';
     let attempt=0;
     const field=box.querySelector('input');field.focus();
     box.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const raw=field.value.trim(),msg=root.parameterFormatError(raw,key,'a');
      if(!msg&&root.sameAnswer(raw,key,'a')){marks[id]=true;save();solved();return}
      box.lastChild.className='warn';
      box.lastChild.textContent=msg||(++attempt===1?hint:root.formatFeedback(raw,key,'a')+' '+hint);
     };
    };
   }
  });
 });
 main.insertAdjacentHTML('beforeend','<section><h2>Теперь без указания метода</h2><a class="button main" href="#choice">Перейти к трём условиям</a> <a href="workshop.html#methods">Карта методов</a></section>');
}
root.School18Pairs={render,pairs};
})(globalThis);
