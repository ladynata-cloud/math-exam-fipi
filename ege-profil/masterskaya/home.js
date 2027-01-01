import {shelf} from './experiments.js';
import {icon} from './icons.js';
import {mountCover,miniature} from './cover.js';
export const topics={
 14:{name:'Стереометрия',title:'Угол с плоскостью',note:'Как увидеть проекцию диагонали?',lab:'Поверни параллелепипед'},
 17:{name:'Планиметрия',title:'Площади в трапеции',note:'Что сохранится, если сдвинуть основание?',lab:'Сдвинь основание трапеции'},
 18:{name:'Параметры',title:'Число корней',note:'В какой момент исчезает второй корень?',lab:'Перемести границу'},
 19:{name:'Числа и их свойства',title:'Наибольший набор',note:'Как доказать, что больше взять нельзя?',lab:'Собери свой набор'}
};
export const nums=[14,17,18,19];
export const site='https://mathexam.space';
export const portrait=`<span class="brand"><span aria-hidden="true">∑</span>MathExam</span>`;
export function home(main) {
 main.innerHTML=`<div class="wrap">
   <section class="cover">
     <div class="copy">
       <div class="eyebrow"><span class="num">№ 14</span> Стереометрия</div>
       <h1>Одна диагональ.<br><em>Три разных угла?</em></h1>
       <p>С какой из трёх выделенных граней прямоугольного параллелепипеда диагональ <b class="math">AC₁</b> образует наибольший угол?</p>
       <div class="actions"><a class="primary" href="#lesson/14/try">Начать занятие ${icon('arrow')}</a>
         <button class="text-link" id="wonder">Проверить догадку</button></div>
     </div>
     <div class="cover-model"></div>
   </section>
   <section id="answer" class="reveal" hidden>
     <div><h2 tabindex="-1">Как сравнить углы?</h2><p>Дан прямоугольный параллелепипед. AB = 6, BC = 4, CC₁ = 5. На рисунке углы искажены. Выбери грань, с которой угол наибольший.</p></div>
     <div><div class="choices row" role="group" aria-label="Грань с наибольшим углом">
     ${['ABCD','ABB₁A₁','ADD₁A₁'].map(face=>`<button aria-pressed="false">${face}</button>`).join('')}</div>
     <p role="status"></p><a class="text-link" href="#lab/14">Другой пример в лаборатории ${icon('arrow')}</a></div>
   </section>
   <section id="lessons" aria-labelledby="here">
     <div class="between"><h2 id="here" tabindex="-1">Выбери занятие</h2><span class="meta">Профильный ЕГЭ · 10–11 классы</span></div>
     <div class="grid lessons">${nums.map((n,i)=>`<a class="lesson t${n}" href="#lesson/${n}/try">
       <div class="between"><span class="tag">№ ${n}</span>${icon('go')}</div>${miniature(i)}
       <h3>${topics[n].title}</h3><p>${topics[n].note}</p>
     </a>`).join('')}</div>
   </section>
   <section><h2>Опыты по заданиям №13–19</h2>${shelf()}</section>
   <section class="more" aria-label="Другие способы работы">
     <a class="more-link" href="#lab">${icon('angle',32)}<div><h3>Лаборатория</h3><p>Меняй условие и сравнивай результаты опытов.</p></div>${icon('arrow')}</a>
     <a class="more-link" href="#review">${icon('pencil',30)}<div><h3>Чужое решение</h3><p>Можно ли согласиться с каждой строчкой?</p></div>${icon('arrow')}</a>
     <a class="more-link" href="#repeat">${icon('calendar',30)}<div><h3>Через три дня</h3><p>Попробуй решить новую задачу без образца.</p></div>${icon('arrow')}</a>
   </section>
   <section class="handouts" aria-labelledby="paper-title">
     <h2 id="paper-title">Если удобнее на бумаге</h2>
     <p>Выбери лист и распечатай. Оставь на нём первую догадку, даже если потом решишь иначе.</p>
     <ul>
       <li><a href="${site}/downloads/profile-studio/MathExam-Beyond.pdf" download>Без ползунка · 4 задачи</a> <span>PDF · 4 с.</span></li>
       <li><a href="${site}/downloads/profile-studio/MathExam-12-Reasoning.pdf" download>Чужое решение · 12 записей</a> <span>PDF · 6 с.</span></li>
       <li><a href="${site}/downloads/profile-studio/MathExam-8-Cards.pdf" download>Самостоятельная работа · 8 карточек</a> <span>PDF · 8 с.</span></li>
       <li><a href="${site}/downloads/profile-pairs/worksheets.pdf" download>Практикум · варианты А и Б</a> <span>PDF · 8 с.</span></li>
     </ul>
     <p class="meta">Для скачивания нужен интернет. <a href="${site}/downloads/profile-studio/MathExam.html" download>Скачать мастерскую для работы без сети</a> (HTML, около 1 МБ). В файле нет твоих записей.</p>
   </section>
 </div>`;
 mountCover(main.querySelector('.cover-model'));
 const reveal=main.querySelector('#answer'), op=main.querySelector('#wonder');
 op.setAttribute('aria-expanded','false');op.setAttribute('aria-controls','answer');
 op.onclick=()=>{
   reveal.hidden=!reveal.hidden;
   op.setAttribute('aria-expanded',!reveal.hidden);
   if(!reveal.hidden) {
     reveal.querySelector('h2').focus({preventScroll:true});
     reveal.scrollIntoView({block:'nearest'});
   }
 };
 const bs=[...reveal.querySelectorAll('button')];
 bs.forEach((b,i)=>b.onclick=()=>{
   bs.forEach(el=>el.setAttribute('aria-pressed',el===b));
   const status=reveal.querySelector('[role=status]');
   status.textContent=[
    'Для основания противолежащий катет CC₁ равен 5. Сравни его с отрезком от C₁ до грани ADD₁A₁. Какая длина больше?',
    'Для этой грани расстояние B₁C₁ равно 4. Сравни его с CC₁. Гипотенуза AC₁ у обоих треугольников общая.',
    'Верно! Длины перпендикуляров от C₁ к граням равны 5, 4 и 6. Гипотенуза AC₁ общая. Угол с гранью ADD₁A₁ самый большой, потому что у него наибольший синус. Все три угла острые.'
   ][i];
   status.className=i===2?'success':'';
 });
}
