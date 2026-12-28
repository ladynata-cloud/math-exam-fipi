/* Geometry and proof reading are independent of short-answer scores. */
(function(root){
'use strict';
const tangent=3*Math.SQRT2;
const nice=n=>Math.abs(n)<1e-8?'0':n.toFixed(2).replace(/\.?0+$/,'').replace('.',',').replace('-','−');
function model(a){
 const d=18-a*a, ts=[];
 if(d>=-1e-9){
  const z=Math.sqrt(Math.max(0,d));
  for(const t of [(-a-z)/2,(-a+z)/2]){
   if(t>=-1e-9 && !ts.some(v=>Math.abs(t-v)<1e-7))ts.push(Math.max(0,t));
  }
 }
 const points=ts.flatMap(t=>t<1e-9?[[0,a]]:[[-t,t+a],[t,t+a]]);
 return {ts,points};
}
function figure(a,show){
 const points=show?model(a).points:[];
 const outline=points.map(([x,y])=>`<circle cx="${x*36}" cy="${-y*36}" r="6.4" fill="#ffb452" stroke="#43270b" stroke-width="2.3"/>`).join('');
 return `<svg class="plot" viewBox="0 0 360 360" role="img" aria-label="Окружность радиуса 3 и график y равного модулю x плюс a${show?'. Общих точек '+points.length:''}">
 <rect width="360" height="360" rx="14" fill="#f3f8f6"/>
 <g transform="translate(180,180)">
 <path d="${Array.from({length:9},(_,i)=>(i-4)*36).map(v=>'M-180 '+v+'H180 M'+v+' -180V180').join(' ')}" stroke="#d7e6df"/>
 <path d="M-180 0H178l-7 -4m7 4l-7 4 M0 180V-178l-4 7m4 -7l4 7" fill="none" stroke="#63737d" stroke-width="1.5"/>
 <g font-size="15" fill="#223f4c"><text x="158" y="18">x</text><text x="9" y="-159">y</text><text x="103" y="19">3</text><text x="-129" y="19">−3</text><text x="9" y="-104">3</text><text x="9" y="112">−3</text><text x="7" y="17">0</text></g>
 <circle r="108" fill="none" stroke="#087467" stroke-width="3"/>
 <path d="M-180 ${-180-36*a} L0 ${-36*a} L180 ${-180-36*a}" stroke="#5449aa" stroke-width="3" fill="none"/>${outline}
 </g></svg>`;
}
function system(main){
 main.innerHTML=`<section><p class="tag">Опыт с графиком · урок 12</p><h1>Сколько общих точек?</h1>
 <p>Окружность x² + y² = 9 остаётся на месте. Ломаная y = |x| + a движется вверх и вниз. Предскажи число решений, затем проверь его.</p>
 <div class="split"><div><div id="picture"></div><label for="slider" id="level"></label><input id="slider" type="range" min="-5" max="4" value="-3" step="0.05">
 <div class="row">${['−5','−3√2','−4','−3','0','3','4'].map((s,i)=>`<button data-stop="${i}">${s}</button>`).join('')}</div></div>
 <div><h2>Сколько пар (x, y)?</h2><p>Каждую точку считай один раз, даже в вершине ломаной.</p>
 <div class="row">${[0,1,2,3,4].map(n=>`<button data-guess="${n}">${n}</button>`).join('')}</div>
 <div id="explain" aria-live="polite"></div></div></div></section>
 <section><h2>Как доказать максимум?</h2>
 <details><summary>1. Почему больше четырёх быть не может?</summary>
 <p>Положим t = |x| ≥ 0. Тогда y = t + a, поэтому t² + (t + a)² = 9. У уравнения 2t² + 2at + a² − 9 = 0 не больше двух корней. Из каждого положительного t получим x = ±t и единственный y. Из t = 0 получим одну пару.</p></details>
 <details><summary>2. Как найти подходящее a без угадывания?</summary>
 <p>Нужны два различных положительных t. Для двух корней требуется D = 4(18 − a²) > 0. По теореме Виета они одного знака при (a² − 9)/2 > 0, а положительны при этом условии и сумме −a > 0.</p>
 <p>Пересекаем |a| &lt; 3√2, |a| > 3 и a &lt; 0. Получаем −3√2 &lt; a &lt; −3. Внутри лежит −4. Тогда 2t² − 8t + 7 = 0, откуда t = 2 ± √2/2. Оба корня положительны. Все четыре точки существуют.</p></details>
 <details><summary>3. Когда точек ровно три?</summary>
 <p>Все точки с x ≠ 0 идут симметричными парами. Нужна точка с x = 0, то есть a = ±3. При a = 3 уравнение t(t + 3) = 0 даёт только t = 0 на нужном луче. При a = −3 получаем t = 0 или 3 и ровно три точки (0, −3), (−3, 0), (3, 0).</p></details>
 <hr><div class="row"><a class="button main" href="#try/12">Другая окружность</a><a href="#learn/12">Пройти по шагам</a></div></section>`;
 const $=id=>main.querySelector('#'+id);
 let a=-3;
 function update(guess){
  const reveal=guess!==undefined, {ts,points}=model(a);
  $('level').textContent='a = '+(a===-tangent?'−3√2 (точное касание)':nice(a));
  $('slider').setAttribute('aria-valuetext',$('level').textContent);
  $('picture').innerHTML=figure(a,reveal);
  const info=a===-tangent?'Двойной корень t = 3√2/2 даёт две симметричные точки.':
   !ts.length?(a<0?'Уравнение для t имеет отрицательный дискриминант.':'При a > 3 вся ломаная выше окружности.'):
   'Допустимые |x| с округлением до сотых — '+ts.map(nice).join(' и ')+'. Каждый положительный модуль даёт два x, нулевой даёт один.';
  $('explain').innerHTML=reveal?`<p class="${guess===points.length?'ok':'warn'}">${guess===points.length?'Верно.':'Сосчитай выделенные точки.'} Число пар — ${points.length}.</p><p>${info}</p>`:'<p class="note">Сравни положения при a = −3√2, −4 и −3. Что меняется?</p>';
 }
 $('slider').oninput=e=>{a=Number(e.target.value);update()};
 main.querySelectorAll('[data-stop]').forEach(el=>el.onclick=()=>{
  a=[-5,-tangent,-4,-3,0,3,4][el.dataset.stop];$('slider').value=a;update();
 });
 main.querySelectorAll('[data-guess]').forEach(el=>el.onclick=()=>update(Number(el.dataset.guess)));
 update();
}
const works=[
 ['При a = 49 имеем корни 7 и −7. Это значение подходит. Другие значения я не проверял.',1,'Есть верный частный пример. Проверь a = 0 и докажи полноту по знаку a.'],
 ['При a < 0 имеем только 7. При a > 0 получаем 7 и ±√a. Чтобы осталось два корня, нужно √a = 7. Ответ 49.',2,'Два открытых промежутка разобраны, но упущено a = 0. Тогда x² = 0 даёт ещё один корень x = 0. Ответ неполный.'],
 ['При a < 0 корень один. При a = 0 корни 0 и 7. При a > 0 корни 7 и ±√a, ровно два при совпадении √a = 7. Возводя в квадрат, получаю a = 48. Ответ 0 и 48.',3,'Все случаи есть. Вычислительная ошибка в последней строке. Проверь 7² и подставь результат.'],
 ['При a < 0 есть лишь x = 7. При a = 0 есть ещё x = 0. При a > 0 добавляются два разных корня ±√a. Отрицательный с 7 не совпадает. Положительный совпадает с 7 тогда и только тогда, когда a = 49. При остальных положительных a корней три. Ответ 0 и 49.',4,'Указаны оба значения, проверена достаточность и исключены остальные случаи.']
];
function proof(main,marks,save){
 main.innerHTML=`<section><p class="tag">Мастерская доказательств</p><h1>Что пропущено в решении?</h1><p class="problem">При каких a уравнение (x − 7)(x² − a) = 0 имеет ровно два различных корня?</p>
 <p>Прочти каждую работу и выбери уровень по нашей учебной шкале. Критерии на экзамене зависят от конкретного условия. Баллы ЕГЭ здесь не выставляются.</p>
 <ol><li>Проверен отдельный пример.</li><li>Есть разбор, пропущен целый случай.</li><li>Метод полный, есть вычислительная ошибка.</li><li>Доказаны необходимость и достаточность, вычисления верны.</li></ol></section>
 ${[2,0,3,1].map((id,i)=>`<section><h2>Работа ${i+1}</h2><blockquote>${works[id][0]}</blockquote><div class="row" data-work="${id}">${[1,2,3,4].map(n=>`<button data-mark="${n}" ${marks[id]?'disabled':''}>Уровень ${n}</button>`).join('')}</div><div aria-live="polite">${marks[id]?'<p class="ok">'+works[id][2]+'</p>':''}</div></section>`).join('')}
 <section><h2>Теперь напиши своё решение</h2><a class="button main" href="#try/10">Проверить другое условие</a> <a href="workshop.html#solo/length">Работы 58–60</a></section>`;
 main.querySelectorAll('[data-mark]').forEach(el=>el.onclick=()=>{
  const group=el.parentElement,id=Number(group.dataset.work), w=works[id],right=Number(el.dataset.mark)===w[1];
  if(right){marks[id]=true;save();group.querySelectorAll('button').forEach(b=>b.disabled=true)}
  group.nextElementSibling.innerHTML=right?'<p class="ok">Верно. '+w[2]+'</p>':'<p class="warn">Перечитай работу. Есть ли разбор отрицательных, нуля и положительных? Проверь вычисления, затем выбери уровень ещё раз.</p>';
 });
}
root.School18Labs={model,system,proof};
})(globalThis);
