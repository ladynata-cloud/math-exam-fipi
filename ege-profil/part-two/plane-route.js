/* Public №17 uses legacy course group 18. Written proofs are read by a person. */
(function(root){
'use strict';
const home='#fipi/2027/17', oral=(root.location.protocol==='file:'?'https://mathexam.space':'')+'/ege-profil/planimetry-oral/index.html#', exam='/ege-profil/part-two/plane-exam.html';
const key='MathExam.P17.bridge.v1';
const base=[
 ['Углы и подобие','В треугольнике ABC точка D внутри AB, точка E внутри AC, DE ∥ BC. Какой угол треугольника ABC равен ∠ADE при D?',['BAC','ABC','BCA'],1,'Встаньте в D и посмотрите вдоль DA и DE. Перенесите вершину в B. Направления BA и BC сохранятся.','Угол называют тремя буквами, вершина в середине. Из DE ∥ BC следует ∠ADE = ∠ABC. Вторая пара — общие углы при A. По двум углам получаем подобие.','Теперь назовите угол большого треугольника, соответствующий ∠AED.',['BCA','BAC','ABC'],0,'Вершина E соответствует C. Лучи EA и ED направлены как CA и CB.',14],
 ['Касательная и радиус','Из P провели касательную PT. Центр O. Где прямой угол?',['В O','В P','В T'],2,'Найдите единственную общую точку прямой и окружности.','Радиус, проведённый в точку касания T, перпендикулярен касательной. В треугольнике OTP гипотенуза OP лежит напротив T.','OP = 13, OT = 5. Чему равно PT?',['8','12','18'],1,'PT² = 13² − 5² = 144. Нужна положительная длина.',8],
 ['Вписанный четырёхугольник','В выпуклом ABCD угол A равен 72°. При каком угле C можно описать окружность?',['108°','72°','18°'],0,'Сравните противоположные углы, а не соседние.','У вписанного четырёхугольника противоположные углы опираются на две дуги, вместе образующие круг. Их сумма 180°. Верно и обратное утверждение для выпуклого четырёхугольника.','В выпуклом ABCD угол B равен 104°, D равен 76°. Можно ли описать окружность?',['Нет','Недостаточно данных','Да'],2,'104° + 76° = 180°. Выполнен обратный признак.',15],
 ['Отношения и биссектриса','AD делит угол A пополам, D на BC. Как относятся расстояния от D до прямых AB и AC?',['Первое больше','Одинаковы','Зависят от AB : AC'],1,'Расстояние от точки до прямой измеряют перпендикуляром. Проведите два таких отрезка.','Прямоугольные треугольники с гипотенузой AD и равными углами при A равны. Высоты из D равны, значит площади ABD и ACD относятся как AB и AC. По общей высоте из A это также BD : DC.','AB : AC = 2 : 3, BC = 15. Найдите BD.',['9','10','6'],2,'В BC пять частей, в BD две. Одна часть равна 3.',5],
 ['Площади и чевианы','Точка D на BC, BD = 3, DC = 5. Чему равно S(ABD) / S(ABC)?',['3/5','3/8','9/64'],1,'Из A к прямой BC опускается одна высота. Уточните основание в знаменателе.','Чевиана соединяет вершину с точкой противоположной стороны. Здесь AD — чевиана. Сократите h/2 в (3h/2)/(8h/2). У этих треугольников общая высота. Подобие не дано.','Площадь ABC равна 48. Сколько остаётся на ACD?',['30','18','25'],0,'Доля ACD равна 5/8. Проверка по сумме даёт 18 + 30 = 48.',6],
 ['Высота и проекция','В прямоугольном ABC угол A прямой. AH ⟂ BC, H на BC. Куда проецируется катет AB на BC?',['На весь BC','На HC','На BH'],2,'Опустите перпендикуляры к BC из обоих концов катета.','Точка B уже на прямой BC, точка A переходит в H. Треугольники ABH и CBA подобны по углам при B и прямым углам. Тогда BH/AB = AB/BC.','BH = 4, HC = 5. Найдите AB.',['6','√20','9'],0,'BC = 9, AB² = 4 · 9. Произведение 4 · 5 относится к квадрату высоты.',1]
];
const order=[0,5,1,2,3,4];
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function read(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
function save(i,v){
 try{localStorage.setItem(key,JSON.stringify({...read(),[i]:v}));return true}catch{return false}
}
function fresh(r){return !(r.completed||r.helped||r.attemptCount||r.drafts.proof.trim()||[...r.drafts.final,...r.drafts.steps].some(v=>v.trim()))}
function style(){
 if(document.getElementById('p17-style'))return;
 const s=document.createElement('style');s.id='p17-style';
 s.textContent=`
 .path17{overflow-wrap:anywhere;min-width:0}
 .path17 h2,.path17 h3{line-height:1.28;margin:.25rem 0 .6rem}
 .path17 .p17top{border-left:5px solid #08786d}
 .path17 summary{cursor:pointer;font-weight:700;line-height:1.5;padding:.45em 0}
 .path17 button,.path17 .button{white-space:normal;max-width:100%;height:auto;min-height:44px}
 .path17 .p17row{padding:1em 0;border-top:1px solid #b8d2cd;display:flex;flex-flow:row wrap;align-items:center;justify-content:space-between;gap:.45em}
 .path17 .p17row>div{flex:1 1 270px;min-width:0}
 .path17 .p17row h3{font-size:1.07rem}
 .path17 .p17row p{margin:0 0 .4em}
 .path17 .p17q{margin:.8em auto 0;padding:1em;background:#eef7f6;color:#153a48;border-radius:14px}
 .path17 .p17q:focus{outline:2px solid #187567}
 .path17 .p17q>p{margin-top:.5em}
 .path17 .p17q .actions{margin:.4em 0}
 .path17 .p17grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:1.2em}
 .path17 .p17grid>div{min-width:0}
 .path17 .p17row .actions{margin:0}
 .path17 .caption{line-height:1.55}
 .path17 a:not(.button){text-decoration:underline;text-underline-offset:3px}
 .path17 .p17sub{margin-top:1em}
 `;
 document.head.append(s);
}
function bridge(host,i,lesson,refresh=()=>{}){
 const d=base[i];let stage=0,miss=0,explained=false;
 function show(focus=false){
  host.innerHTML=`<h3>${d[0]} · ${stage+1} из 2</h3><p>${d[stage?6:1]}</p>
   <div class="actions">${d[stage?7:2].map((v,n)=>`<button class="quiet" type="button" data-choice="${n}">${v}</button>`).join('')}</div>
   <p role="status"></p><button class="quiet" type="button" data-teach>Объяснить с начала</button>`;
  if(focus)host.focus();
 }
 host.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-next')){stage=1;miss=0;show(true);return}
  if(b.hasAttribute('data-again')){stage=miss=0;explained=false;show(true);return}
  const out=host.querySelector('[role=status]'),correct=+b.dataset.choice===d[stage?8:3];
  if(!correct){
   explained=true;miss++;
   out.textContent=(b.hasAttribute('data-teach')||miss>1)?d[stage?9:5]:stage?'Вернитесь к свойству из первого шага. '+d[4]:d[4];
   if(!b.hasAttribute('data-teach'))b.setAttribute('aria-invalid','true');
   return;
  }
  const ok=!stage||save(i,explained?1:2);
  host.innerHTML=`<h3>Верно. ${d[0]}</h3><p>${d[stage?9:5]}</p>${stage?
  `<p>${explained?'С опорой. Повторите рассуждение своими словами.':'Оба ответа верны без подсказки.'} ${ok?'':'Сохранение на устройстве недоступно.'}</p><div class="actions"><a class="button" href="#task/${lesson.tasks[0].id}/guided">Собрать доказательство</a><button type="button" class="quiet" data-again>Повторить основы</button></div>`:
  '<button type="button" data-next>Применить свойство →</button>'}`;
  if(stage)refresh(i);
  host.focus();
 };
 show();
}
function comparison(){
 return `<section class="panel"><h2>Когда можно решить короче</h2>
 <details><summary>Две хорды. Нужно ли свойство окружности?</summary>
 <p>Хорды AB и CD пересекаются в E. AE = 6, EB = 8, CE : ED = 1 : 3. Найдите S(AEC) / S(BED). Какое отношение нужно получить в первую очередь?</p>
 <details><summary>Сравнить два решения</summary><p><b>Через площади.</b> Вставим треугольник BEC. С общей высотой из C первая дробь S(AEC)/S(BEC) равна 6/8. С общей высотой из B вторая дробь S(BEC)/S(BED) равна 1/3. Произведение равно 1/4. Это верно для любых двух отрезков, пересекающихся внутри каждого.</p>
 <p><b>Через синус.</b> Углы AEC и BED вертикальны. В формулах площадей сокращаются половины и одинаковые синусы. Остаётся (AE · CE)/(BE · DE) = 1/4. Произведение частей хорды понадобилось бы, например, чтобы узнать длину CE.</p><p><a href="/ege-profil/visual-steps/method.html#17/1/0">Разобрать на чертеже</a> · <a href="/exam-lab/profile17.html">Практика с хордами</a></p></details></details>
 <details><summary>Биссектриса. Получить длину без готовой формулы</summary>
 <p>В ABC биссектриса AD делит BC в точке D. Сначала докажите BD/DC = AB/AC через площади. Что даёт продолжение AD до второго пересечения E с описанной окружностью?</p>
 <details><summary>Сопоставить два пути</summary><p><b>Через окружность.</b> ∠BAD = ∠EAC по биссектрисе, ∠ABD = ∠AEC по одной дуге AC. Из подобия ABD и AEC следует AB · AC = AD · AE. Хорды дают AD · DE = BD · DC. Поскольку AE = AD + DE, после вычитания получаем AD² = AB · AC − BD · DC.</p>
 <p><b>Через теорему Стюарта.</b> AC² · BD + AB² · DC = BC · (AD² + BD · DC). Замените AC · BD на AB · DC в первом слагаемом и AB · DC на AC · BD во втором. Слева останется AB · AC · BC. Делим на BC и приходим к тому же результату.</p>
 <p>Если в условии требуется конкретный способ для пункта а), выполните это требование. Для пункта б) выберите путь, который сможете полностью обосновать.</p>
 <a href="${oral}G-5">Применить построение в другой задаче</a></details></details></section>`;
}
const firstKey=id=>'MathExam.P17.first.v1.'+id;
function firstRead(id){
 try{const a=JSON.parse(localStorage.getItem(firstKey(id)));
  if(a&&typeof a.text==='string')return a;
 }catch{}
 return {text:'',fixed:false};
}
function firstMove(el,t,r,store){
 const card=document.createElement('section');card.className='panel';
 card.innerHTML='<h2>Первый довод</h2><label class="field"><span>Что вы заметили и почему это верно?</span><textarea rows="2" maxlength="850" id="p17-idea"></textarea></label><div class="actions"><button type="button" class="quiet" id="p17-keep">Сохранить первый ход</button></div><p role="status" class="caption"></p>';
 el.before(card);
 const input=card.querySelector('textarea'),keep=card.querySelector('button'),msg=card.querySelector('[role=status]');
 let v=firstRead(t.id);
 const describe=()=>{
  input.value=v.text;input.readOnly=!!v.fixed;keep.hidden=!!v.fixed;
  msg.textContent=v.fixed?(v.when+' Полное решение ниже можно редактировать.'):
    'До подсказки или проверки числа черновик можно менять. Затем он сохранится отдельно.';
 };
 describe();
 function write(fixed,reason){
  if(v.fixed)return;
  const prev=firstRead(t.id);
  if(prev.fixed||prev.text!==v.text){
   msg.textContent='Запись изменилась в другой вкладке. Ваш текст остался на экране. Скопируйте его перед обновлением.';
   return;
  }
  const now=store.read(t.id);
  const a={text:input.value,fixed,when:!fixed?'':r.helped||now.helped?'Запись после опоры.':r.completed||now.completed?'Запись после решения.':reason};
  try{localStorage.setItem(firstKey(t.id),JSON.stringify(a));v=a;if(fixed)describe()}
  catch{msg.textContent='Запись доступна только на экране. Скопируйте её перед переходом.'}
 }
 input.oninput=()=>write(false,'');
 keep.onclick=()=>{if(input.value.trim())write(true,'Первый ход сохранён.');else{msg.textContent='Назовите хотя бы один факт и укажите причину.';input.focus()}};
 const main=el.closest('main')||el.closest('.task-layout').parentElement;
 function lock(reason){
  if(!input.value.trim()&&!v.fixed){
   if(reason==='До проверки ответа.')return;
   write(true,'До подсказки ход не записан.');return;
  }
  write(true,reason);
 }
 for(const x of main.querySelectorAll('#request-help,#show-solution,.modes a:not([aria-current]),.proof-criteria summary,.prerequisites summary,.task-theory summary')){
  x.addEventListener('click',()=>lock('Запись до открытия опоры.'),true);
 }
 main.querySelector('#final-form').addEventListener('submit',()=>lock('До проверки ответа.'),true);
}
function report(group,store){
 const lines=['MathExam · №17 · основная карта','Снимок на устройстве · '+new Date().toLocaleString('ru-RU'),'Автоматически проверены только короткие ответы. Проверка доказательства за учителем.'];
 for(const l of group)for(const t of l.tasks){
  const r=store.read(t.id),idea=firstRead(t.id);if(fresh(r)&&!idea.text)continue;
  const a=r.attempts.filter(x=>x.kind==='final');
  let guided;
  try{guided=JSON.parse(localStorage.getItem('mathExam.planeProof17.v1.'+t.id))}catch{}
  lines.push('',l.title+' · '+t.id,t.prompt.replace(/<[^>]+>/g,' '),
   'Числа — '+(r.independent?'приняты самостоятельно':r.completed?'приняты в тренировке':'не завершены')+'. Опора открывалась — '+(r.helped?'да':'нет')+'.',
   'Попыток всего — '+r.attemptCount+'. Итоги в сохранённой истории — '+(a.map(x=>x.answers.join(', ')+' ('+(x.correct?'верно':'ошибка')+')').join(' → ')||'нет'),
   ...(guided?['Тренировка пункта а) · пройдено шагов '+guided.n+', открыто ответов '+(guided.read?.length||0)+', обращение к помощи или сверке — '+(guided.used?'да':'нет'),guided.typed||'Письменной записи в тренировке нет.']:[]),
   'Первый довод. '+(idea.when||''),idea.text||'Отдельной записи нет.',
   'Итоговое обоснование ученика',r.drafts.proof.trim()||'Не записано.');
 }
 const a=document.createElement('a');a.download='MathExam-17.txt';a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function map(main,group,store){
 const grid=main.querySelector('.grid');if(!grid||group.length!==6)return;
 style();
 const rootBox=document.createElement('div');rootBox.className='path17';
 const pool=group.flatMap(l=>l.tasks.slice(3)),unused=pool.filter(t=>fresh(store.read(t.id))&&!firstRead(t.id).text);
 const mix=unused.length?unused:pool;
 const pick=mix[Math.floor(Math.random()*mix.length)];
 const records=group.map(l=>l.tasks.map(t=>store.read(t.id)));
 const target=order.find(i=>!records[i].some(r=>r.independent&&r.drafts.proof.trim()));
 const written=records.flat().filter(r=>r.drafts.proof.trim()).length;
 rootBox.innerHTML=`
 <section class="panel p17top"><p class="eyebrow">С чего начать</p>
 ${root.location.protocol==='file:'?'<p class="caption">Основы и 36 задач работают без сети. Ссылки на отдельные практикумы откроются на сайте.</p>':''}
 <h2 id="p17-next">Восстановите первое свойство</h2>
 <p id="p17-plan"></p>
 <div class="actions"><button type="button" id="p17-first">Начать с нуля</button>
 <a class="button quiet" id="p17-mix" href="#task/${pick.id}/independent">${unused.length?'Задача без названия метода':'Повтор без названия метода'}</a>
 <a class="button quiet" href="${exam}">Экзаменационная практика</a></div>
 <p class="caption">В запасе ${unused.length} из 18 условий без попыток и помощи. Обоснований записано — ${written}. Верное число не подтверждает доказательство.</p>
 <div class="p17q" id="p17-ready" hidden tabindex="-1" aria-live="polite"></div></section>
 <section class="panel"><h2>1. От свойства к доказательству</h2>
 <p>Пройдите две короткие пробы по теме. В первой задаче соберите пункт а) и решите б). Ещё две задачи помогут закрепить ход. Затем откройте одно из трёх самостоятельных условий.</p>
 ${order.map((i,n)=>{
  const l=group[i],rr=records[i],count=rr.filter(r=>r.independent).length;
  return `<div class="p17row"><div><h3>${n+1}. ${escape(l.title)}</h3>
   <p class="caption"><span data-state="${i}"></span> · числа самостоятельно ${count}/3 · записей ${rr.filter(r=>r.drafts.proof.trim()).length}/6</p></div>
   <div class="actions"><button type="button" class="quiet" data-probe="${i}">Основы</button><a class="button" href="#lesson/${l.id}">К задачам</a></div></div>`;
 }).join('')}
 <details class="p17sub"><summary>Почему у площади появляется квадрат?</summary>
 <p>У подобных треугольников все длины меняются в k раз. Высота тоже длина. В S = ah/2 подставьте ka и kh. Получится k² · ah/2. Например, если оба размера стали вдвое меньше, от 24 останется 6. При общей неизменной высоте уменьшилось бы только основание и осталось бы 12.</p></details>
 <p><a href="${oral}facts">33 вопроса по теории</a> · <a href="/ege-profil/start/#calm/1">Школьная геометрия</a> · <a href="${oral}bridge">От школьной теоремы к задаче</a> · <a href="/ege-profil/trainers/planimetry-t17.html">Шесть разборов с подсветкой</a></p></section>
 ${comparison()}
 <section class="panel"><h2>2. Выбор метода и перенос</h2>
 <div class="p17grid"><div><h3>Как увидеть первый ход</h3>
 <p>Сформулируйте первый довод до подсказки. Если не получается, откройте соответствующий разбор и объясните его вслух.</p>
 <p><a href="${oral}blind">Восемь проб</a> · <a href="${oral}gordin">15 разборов</a> · <a href="${oral}arguments">Доводы по шагам</a></p></div>
 <div><h3>Задача изменилась</h3><p>Запишите решение до сверки. Если пришлось читать подсказку, вернитесь к свойству и возьмите другой сюжет.</p>
 <p><a class="button" href="${oral}mixed">Случайная задача на перенос</a></p>
 <a href="${oral}transfer">Все 15 задач</a> · <a href="${oral}review">Повторение по сроку</a></div></div></section>
 <section class="panel"><h2>3. Полное решение на проверку</h2>
 <p>Выполните оба пункта без опоры. Обоснуйте каждое применение теоремы. Если в б) используете а), укажите, где именно. Сверьте ответ и передайте запись учителю.</p>
 <div class="actions"><a class="button" href="${exam}">12 задач · шесть пар</a><a class="button quiet" href="${oral}exam">Шесть письменных зачётов</a></div>
 <p><a href="/ege-profil/trainers/expert.html">Проверить чужую работу</a> · <a href="/ege-profil/exam/full-exam.html?edition=2027">Пробник 2027</a></p>
 <details class="p17sub"><summary>Выгрузить работу из основной карты</summary><p>В файл войдут тренировочные и итоговые записи, история ответов и отметка об опоре для 36 условий на этом устройстве. Проверьте текст перед отправкой. Другие практикумы хранят свои результаты отдельно.</p>
 <button type="button" class="quiet" id="p17-report">Скачать для учителя · TXT</button></details></section>`;
 grid.nextElementSibling.remove();grid.replaceWith(rootBox);
 const q=s=>rootBox.querySelector(s),host=q('#p17-ready');
 const state=read();
 function update(){
  rootBox.querySelectorAll('[data-state]').forEach(x=>{x.textContent=['Основы не пройдены','Основы с опорой','Основы без подсказки'][state[x.dataset.state]]||'Основы не пройдены'});
  const i=target??0;
  const exhausted=target!=null&&records[i].slice(3).every(r=>r.completed||r.helped)&&!records[i].some(r=>r.independent);
  q('#p17-next').textContent=target==null?'Переходите к новому сюжету':base[i][0];
  q('#p17-plan').textContent=target==null?'В каждой теме есть самостоятельный числовой ответ и запись. Проверьте полноту доводов с учителем.':state[i]?'Пройдите задачу с доводами, затем запишите оба пункта в новом условии без подсказки.':'Начните с двух коротких вопросов. Если уже знаете теорию, можно сразу проверить себя на смешанной задаче.';
  q('#p17-first').textContent=target==null?'Задача на перенос':state[i]?'Продолжить тему':'Начать с основ';
  q('#p17-first').onclick=()=>{if(target==null)location.href=oral+'mixed';else if(state[i])location.hash='lesson/'+group[i].id;else start(i)};
  if(exhausted){
   q('#p17-plan').textContent='К этой теме вы уже открывали помощь или завершили все условия. Возьмите задачу на перенос, чтобы проверить себя на новом сюжете.';
   q('#p17-first').textContent='К задачам на перенос';
   q('#p17-first').onclick=()=>{location.href=oral+'mixed'};
  }
 }
 function start(i){
  host.hidden=false;bridge(host,i,group[i],j=>{state[j]=read()[j]||1;update()});
  host.focus();host.scrollIntoView({block:'center'});
 }
 rootBox.querySelectorAll('[data-probe]').forEach(x=>x.onclick=()=>start(+x.dataset.probe));
 q('#p17-report').onclick=()=>report(group,store);
 update();
}
function lesson(main,l){
 style();const i=baseIndex(l.tasks[0]);
 if(i<0)return;
 const box=document.createElement('div');box.className='path17';
 box.innerHTML=`<section class="panel p17top"><div class="actions"><button class="quiet" type="button">Повторить основы · 2 пробы</button><a href="#task/${l.tasks[0].id}/guided">Первое доказательство</a><a href="${oral}G-${base[i][10]}">Другая конфигурация</a></div>
 <div class="p17q" hidden tabindex="-1" aria-live="polite"></div></section>`;
 main.querySelector('h1').after(box);
 box.querySelector('button').onclick=()=>{const h=box.querySelector('.p17q');h.hidden=false;bridge(h,i,l);h.focus()};
}
const kinds=['similarity','tangents','cyclic','bisector','cevians','altitude'];
const baseIndex=t=>kinds.indexOf(t.meta.kind);
function feedback(t,kind,i,value,rec){
 const x=root.ProfileCheck.number(value),m=t.meta;
 const many=rec.attempts.filter(a=>a.kind===kind&&!a.correct&&a.answers[i]===value).length>1;
 const eq=v=>Number.isFinite(x)&&Math.abs(v-x)<1e-7;
 const j=kind==='final'?3+i:+kind.slice(5);
 const {a,b,c,h,r,d,p,q}=m,k=m.m/(m.m+m.n),area=(m.m+m.n)*h/2;
 const steps=[
  ['Весь AB состоит из AD и DB.','Делите сторону малого треугольника на соответствующую сторону большого.','В формуле площади нужны оба катета и деление на два.',
   eq(h)?'BC принадлежит большому треугольнику. DE короче.':eq(h*k*k)?'DE — длина. Для неё хватает одного множителя k.':'Сопоставьте DE с BC.',
   eq(area*k)?'Вы уменьшили только один размер. Уменьшились и основание, и высота.':eq(area)?'Это площадь всего ABC. Нужна только часть до параллельной прямой.':eq(h*k)?'Получилась длина DE. Площадь измеряют в квадратных единицах.':'Площадь изменяется в k² раз.'],
  ['OT идёт к точке касания T.','OP — гипотенуза. Вычтите квадрат радиуса из квадрата OP.','Запишите площадь OTP двумя способами.',
   eq(d*d-r*r)?'Вы нашли квадрат PT. Нужна положительная длина.':'Катет PT короче OP.',
   eq(r*Math.sqrt(d*d-r*r)/d)?'Получилась половина хорды TH. Точка H — середина TU.':'Найдите расстояние от T до OP и восстановите всю хорду.'],
  ['Разность оснований складывается из двух равных отрезков.','AD — гипотенуза, AH — катет.','К AH прибавьте длину меньшего основания.',
   eq((a+b)/2)?'Это проекция диагонали. Учтите ещё высоту.':eq(((a+b)/2)**2+h*h)?'Вы нашли квадрат диагонали. Извлеките корень.':'AC — гипотенуза треугольника с катетами (AB + CD)/2 и DH.'],
  ['В числителе нужна сторона, прилежащая к вершине B.','Разделите BC в отношении AB к AC.','Из AB · AC вычтите BD · DC.',
   eq(a*b/(b+c))?'Это DC. Требуется часть, лежащая возле B.':'Доля BD в BC равна AB/(AB + AC).',
   eq(b*c*(1-a*a/((b+c)**2)))?'Получился квадрат биссектрисы. Нужен положительный корень.':'Проверьте произведение BD · DC и знак минус перед ним.'],
  ['Высота из A одна. Сравните BD со всей BC.','Высота из G общая, основания BD и BC.','Разложите ABC на ABG, BGD и CBG. Две крайние площади равны.',
   eq(k)?'Вы обратили дробь. AG длиннее GD.':'Используйте общую высоту из B к прямой AD.',
   eq(m.b*h/4)?'Площади ABG и CBG равны, но остаётся ещё BGD.':'Если площадь ABG равна x, то площадь BGD равна x · BD/BC.'],
  ['Сложите обе проекции.','Произведение проекций даёт квадрат высоты.','Нужна проекция BH, прилежащая к B.',
   eq(p*(p+q))?'Найден квадрат катета. Извлеките положительный корень.':eq(Math.sqrt(q*(p+q)))?'Вы нашли AC. Для AB нужна проекция BH.':'Умножьте BH на всю гипотенузу и извлеките корень.',
   eq((p+q)*Math.sqrt(p*q))?'Это удвоенная площадь.':'К основанию BC проведена высота AH.']
 ];
 if(many){
  const alt=[
   ['Начните от A. Пройдите AD, затем DB. Где вы окажетесь?','Напишите ADE над ABC. Возьмите первые две буквы из каждой строки.','Достройте два одинаковых треугольника до прямоугольника. Какая доля приходится на один?', 'Составьте пропорцию DE/AD = BC/AB.','Решите без коэффициента. Возьмите AD за основание, а DE за высоту. Перемножьте длины и поделите на два.'],
   ['Угол между перпендикулярами составляет четверть оборота.','Из OP² = OT² + PT² уберите с обеих сторон OT².','Приравняйте удвоенные площади OT · PT и OP · TH.','Проверьте кандидата по условию OT² + PT² = OP².','Вместо высоты запишите сразу OP · TU = 2 · OT · PT.'],
   ['Запишите AB = AH + CD + AH и выразите AH.','Постройте треугольник ADH и решите уравнение DH² + AH² = AD².','Остаток проекции до B равен AH. Вычтите его из AB.','Найдите AC² как сумму квадратов высоты и полусуммы оснований. Затем извлеките корень.'],
   ['У треугольников ABD и ACD высоты из D равны. Разделите первую площадь на вторую.','Пусть BD = AB · x, DC = AC · x. Выразите x из суммы частей.','Замените BD и DC их выражениями через стороны. Проверьте размерность каждого произведения.','Из BC вычтите уже найденный DC.','Проверьте, получается ли AB · AC, если к квадрату вашего ответа прибавить BD · DC.'],
   ['Положите BD = m, DC = n и выразите BC. Сократите общую высоту в дроби площадей.','Возьмите основание BD для меньшего треугольника и BC для большего. Что сократится?','Если доля ABG равна x, то доля BGD равна x · BD/BC. Сумма всех трёх долей равна 1.','Решите пропорцию AG/GD = BC/BD.','Подставьте ваш ответ вместо x. Должно получиться 2x + x · BD/BC = S(ABC).'],
   ['От B до H и от H до C — это две части одной стороны.','Решите пропорцию BH/AH = AH/HC. Длина положительна.','Возьмите за основу подобие ABH и CBA. Составьте BH/AB = AB/BC.','Проверьте катет иначе. В треугольнике ABH он является гипотенузой.','Сложите площади ABH и AHC. У обоих треугольников высота AH.']
  ];
  return 'Разберём иначе. '+alt[baseIndex(t)][j];
 }
 return steps[baseIndex(t)]?.[j]||'';
}
function task(main,item,mode,r,store){
 const t=item.task,help=()=>store.patch(t.id,s=>{s.helped=true});
 if(mode==='guided'&&root.PlaneProof17){
  const host=document.createElement('div');main.querySelector('.work').prepend(host);
  root.PlaneProof17.mount(host,t,{onHelp:help});
 }
 if(mode==='independent'){
  const written=main.querySelector('[aria-labelledby="proof-heading"]');
  if(written){
   main.querySelector('.work').prepend(written);firstMove(written,t,r,store);
   if(r.completed&&!r.helped&&item.index>=3)main.querySelector('.modes').insertAdjacentHTML('afterend','<p class="hint">Повтор знакомого условия. Первый результат сохранён.</p>');
  }
  main.querySelectorAll('details.proof-criteria,details.task-theory,details.prerequisites').forEach(el=>{
   const label=el.querySelector('summary');
   if(!r.completed){
    if(label)label.textContent+=' · с подсказкой';
    el.addEventListener('toggle',()=>{if(el.open)help()});
   }
  });
 }
 const done=main.querySelector('#completion');
 if(done)done.insertAdjacentHTML('beforeend',`<p>Проверьте пункт а) отдельно. ${r.drafts.proof.trim()?'Текст сохранён для проверки учителем.':'Запишите объяснение, прежде чем переходить дальше.'}</p><div class="actions"><a href="${home}">К маршруту № 17</a><a href="${oral}mixed">Сменить сюжет</a><a href="${exam}">Решить оба пункта</a></div>`);
}
root.PlaneRoute17={map,lesson,feedback,task};
})(window);
