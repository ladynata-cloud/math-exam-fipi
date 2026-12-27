/* Personal practice on the existing course. Records stay in this browser.
   The room entry does not import this module. Dates use actual elapsed days. */
(function(root){
'use strict';
const base='/ege-profil/part-two/index.html#';
const lesson=k=>base+'task/p2-15-'+k+'-1/guided';
const stages=[
 ['Прямые и плоскости','Вспомни, как задать плоскость. На кубе найди три точки одной грани и проверь, где проходит четвёртая.',
 [['Пространственная азбука','/stereo-course/literacy/'],['Вспомнить планиметрию','/ege-profil/start/#calm/1']],
 ['Точки A, B и C различны. Когда через них проходит ровно одна плоскость?','Когда они не лежат на одной прямой','Когда они лежат на одной прямой','Когда AB = BC'],
 ['Три неколлинеарные точки однозначно задают плоскость.','Через прямую можно провести много плоскостей. Мысленно поверни лист вокруг ребра.','Середина отрезка AC равноудалена от его концов. Получится ли тогда единственная плоскость?']],
 ['Чертёж по условию','Выдели основание и вершину. Отметь, какие отрезки видны, и восстанови фигуру без подсказки.',
 [['Куб и две грани',base+'fipi/2027/14'],['Попробовать чертёж','#sketch']],
 ['SA ⟂ (ABC), K лежит на BC. Какой отрезок служит проекцией SK на основание?','AK','SA','BK'],
 ['S проектируется в A, а K лежит на плоскости и остаётся на месте.','Проекция самой высоты SA на основание — одна точка. Спроектируй оба конца SK.','B лежит на BC, но является ли B основанием высоты из S?']],
 ['Параллельность и перпендикулярность','Найди две пересекающиеся прямые в нужной плоскости. Проверь каждую отдельно.',
 [['Признак на кубе',base+'fipi/2027/14'],['Скалярное произведение','#v10']],
 ['Прямая l параллельна прямой m плоскости α. Какого условия достаточно, чтобы заключить l ∥ α?','l не лежит в α','m лежит в α','l не пересекает m'],
 ['Если бы l пересекла α, то через эту точку в α прошла бы единственная параллельная m прямая, и l лежала бы в α.','Это уже известно. Вспомни два противоположных ребра одной грани куба.','Противоположные стороны квадрата не пересекаются и обе лежат в его плоскости.']],
 ['Доказательство без пропусков','Сначала назови факт, затем обоснуй применение теоремы. Запиши вывод целиком.',
 [['Три ученические записи','/books/ege/second-try.html#p14'],['Доказать SK ⟂ BC',lesson('projection')]],
 ['SA ⟂ (ABC), K на BC, AK ⟂ BC. Чего достаточно для применения теоремы о трёх перпендикулярах к SK?','AK — проекция SK на (ABC), а BC лежит в (ABC)','SK длиннее AK','Треугольник SAK прямоугольный'],
 ['Прямая основания BC перпендикулярна проекции AK. Следовательно, она перпендикулярна наклонной SK.','Длины не определяют направление BC. Назови проекцию и укажи, где лежит BC.','Прямой угол при A известен. Пока не использована перпендикулярность AK и BC.']],
 ['Сечения','Проведи след плоскости на каждой грани и замкни многоугольник. Проверь, что не пропустил вершину.',
 [['Первые сечения по Атанасяну','/ege-profil/atanasyan-10-11/lesson.html?lesson=section-1'],['Середины рёбер куба','#m4']],
 ['Точки M и N делят SA и SB в отношении 2 к 3 от S. Что верно в треугольнике SAB?','MN ∥ AB и MN/AB = 2/5','MN — средняя линия','MN/AB = 2/3'],
 ['SM/SA = SN/SB = 2/5 и угол при S общий. Из подобия получаем отношение и равенство соответствующих углов.','Средняя линия соединяет середины. Равны ли здесь части каждого ребра?','Сравниваем с целым ребром. Сосчитай все доли.']],
 ['Углы и расстояния','Назови нужный угол и докажи выбор его лучей. Для расстояния найди перпендикуляр и проверь его концы.',
 [['Прямая и плоскость',lesson('line-plane')],['Двугранный угол',lesson('dihedral')],['Расстояние',lesson('distance')],['Скрещивающиеся прямые',lesson('coordinate-angle')]],
 ['Ребро двугранного угла — BC. Лучи BM и BP лежат в соответствующих гранях. Что нужно проверить, чтобы ∠MBP был линейным?','BM ⟂ BC и BP ⟂ BC','Только BM ⟂ BP','Только BP ⟂ BC'],
 ['Решает перпендикулярность обоих лучей ребру в одной точке.','Перпендикулярность лучей друг другу означала бы 90°. Нам нужны отношения каждого луча к ребру.','Проверь второй луч. Его можно поворачивать в грани, меняя угол.']],
 ['Площади и объёмы','Выбери основание и высоту. Отдели изменение площади от изменения объёма.',
 [['Параллельное сечение',lesson('section-volume')],['Эксперимент с пирамидой','#predict/b2601'],['Часть тетраэдра','#m5']],
 ['У двух пирамид общая вершина, а основания лежат в одной плоскости. Стороны подобных оснований относятся как 1 к 2. Чему равно отношение объёмов?','1 к 4','1 к 8','1 к 2'],
 ['Высота общая, площади относятся как квадрат коэффициента подобия.','Куб коэффициента нужен, если вдвое меняется и высота. Здесь высота общая.','У основания две линейные размерности. Возведи коэффициент подобия в квадрат.']],
 ['Координаты и векторы','Выбери начало и три взаимно перпендикулярные оси. Проверь уравнение плоскости по трём точкам.',
 [['Векторы','#vectors'],['Координаты','#coordinates'],['Другая грань','#c8/transfer']],
 ['Вектор прямой (3, 4, 12). Плоскость задана уравнением x = 5. Чему равен синус угла прямой с ней?','3/13','12/13','3/5'],
 ['Нормаль (1, 0, 0) даёт компоненту 3, а длина вектора равна 13.','Ты взял компоненту вдоль z. Какая координата постоянна в этой плоскости?','Число 5 задаёт положение плоскости. В знаменателе нужна длина вектора.']],
 ['Выбор метода','Реши одну задачу разными способами. Объясни, какие данные делают один способ короче.',
 [['Перпендикуляр','#m1'],['Смена основания','#m1/path1'],['Координаты','#m1/path2'],['Ещё шесть мастерских','#methods']],
 ['Нужно расстояние от A до (SBC). Уже известны объём V тетраэдра SABC и площадь F грани SBC. Что можно сразу вычислить?','3V/F','V/F','3V · F'],
 ['Если в основании SBC, то искомая высота проведена из A. Из V = Fh/3 получаем h = 3V/F.','Для тетраэдра вспомни коэффициент в формуле объёма пирамиды.','Объём имеет размерность длины в кубе. Какая операция с площадью оставит длину?']],
 ['Оба пункта целиком','Разбери пирамиду со стороной 6. Затем запиши оба пункта для варианта со стороной 8. Сверь доводы отдельно от числа.',
 [['Разобрать пирамиду','#b2601'],['Проверить себя','#exam/b2602']]],
 ['Новое условие','Возьми незнакомую задачу без названия метода и без модели. Сделай чертёж, запиши оба пункта и только затем открой разбор.',
 [['Тетраэдр','#exam/x01'],['Другие задачи','#practice']]],
 ['Отсроченный зачёт','Через три дня повтори полную работу в пустом бланке. Для переноса навыка возьми ещё одну незнакомую конфигурацию.',
 [['Задача с другими точками','#exam/x02'],['Мои работы','#progress']]]
];
// A second, constructed response changes the data or reverses the question.
const transfer=[
 ['Четыре точки не лежат в одной плоскости. Сколько разных плоскостей задают их тройки?',4,'Исключай по одной из четырёх точек. Могут ли две полученные плоскости совпасть?','Получается четыре тройки. Если любые две такие плоскости совпадут, в них окажутся все четыре точки.',{'1':'Это было бы возможно для четырёх точек одной плоскости.'}],
 ['SA ⟂ (ABC), K на BC. SA = 12, SK = 13. Найди длину проекции SK.',5,'В прямоугольном SAK вычти квадрат высоты из квадрата наклонной.','AK = √(13² − 12²) = 5.',{'25':'Получен квадрат проекции. Извлеки корень.','12':'Это высота, она проектируется в точку.'}],
 ['В кубе ABCDA₁B₁C₁D₁ сколько рёбер параллельны плоскости ABC, если рёбра в самой плоскости не считаются?',4,'Раздели рёбра на рёбра основания, верхней грани и боковые.','У четырёх рёбер верхней грани нет общих точек с плоскостью основания.',{'8':'Проверь, не включил ли ты четыре ребра в самом основании.'}],
 ['SA ⟂ (ABC), AK ⟂ BC, K на BC. Сколько градусов в угле SKC, если K отлична от C?',90,'Назови проекцию SK на (ABC). Какой угол она образует с KC?','Проекция SK — AK. Из AK ⟂ KC следует SK ⟂ KC по теореме о трёх перпендикулярах.',{'0':'Нулевой угол означал бы совпадение направлений. Посмотри на проекцию SK.'}],
 ['Теперь в треугольнике SAB прямая MN параллельна AB, M на SA, N на SB. MN = 6, AB = 15, SA = 20. Найди MA.',12,'Отношение MN к AB даст долю SM, а требуется другая часть ребра.','SM = 20 · 6/15 = 8. Значит MA = 20 − 8 = 12.',{'8':'Это SM. Найди оставшуюся часть ребра.'}],
 ['В сечении MBP угол при P прямой, MP = 6, BP = 8. Найди синус линейного угла MBP.','3/5','По теореме Пифагора найди BM. Выбери катет напротив B.','BM = 10. Искомый синус равен MP/BM = 6/10.',{'4/5':'BP прилежит к углу, такое отношение даёт косинус.','3/4':'Ты разделил два катета. Для синуса нужна гипотенуза.'}],
 ['Плоскость параллельна основанию пирамиды и делит высоту пополам. Объём всей пирамиды 80. Найди объём оставшейся усечённой части.',70,'Верхняя пирамида подобна всей. Теперь уменьшилась и высота.','Малая пирамида имеет объём 80 · (1/2)³ = 10. Остаётся 70.',{'10':'Это верхушка. Вычти её объём из общего.','60':'Ты учёл изменение площади. Высота верхушки тоже уменьшилась.'}],
 ['Вектор направления (2, −3, 6). Найди синус угла с плоскостью y = 4.','3/7','Определи нормаль к y = 4 и длину вектора направления.','Длина вектора равна √49 = 7. Модуль компоненты вдоль нормали (0, 1, 0) равен 3.',{'-3/7':'Синус угла между прямой и плоскостью неотрицателен.','6/7':'Это компонента вдоль z. В уравнении плоскости постоянна другая координата.'}],
 ['У тетраэдра SABC площадь ABC равна 12, SA — высота длиной 5. Площадь SBC равна 15. Чему равно расстояние от A до (SBC)?',4,'Дважды запиши утроенный объём. Во втором случае основание — SBC.','12 · 5 = 15 · h, поэтому h = 4. При смене основания объём сохранился.',{'5':'Это высота к другому основанию.','4/3':'Коэффициент 1/3 присутствует в обеих формулах и сокращается.'}]
];
const interval=3*86400000;
function create({main,items,bank,extra,read,write,state,nav,esc,rich,render,marks,sceneFrame,diagnoseSolo,used}){
 const all=bank.concat(extra),paper=(x,repeat=false)=>read((repeat?'again.':'paper.')+x.id)||{};
 const entries=()=>all.flatMap(x=>[false,true].map(rep=>({x,rep,p:paper(x,rep)}))).filter(o=>o.p.started);
 const waiting=()=>all.filter(x=>paper(x).finished&&!paper(x,true).finished).sort((a,b)=>paper(a).finished-paper(b).finished);
 const pending=()=>waiting().filter(x=>Date.now()>=paper(x).finished+interval);
 const fmt=ts=>new Date(ts).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
 const key=x=>'exam/'+x.id;
 const $=s=>main.querySelector(s);
 const actions=links=>'<div class="actions">'+links.map(([name,href])=>`<a class="btn" href="${esc(href)}">${esc(name)}</a>`).join('')+'</div>';
 const start=()=>nav('route','← Мой маршрут','');
 const result=p=>p.finished?(p.help?'С опорой':p.wrong?'После исправления':p.repeat?'Повторено без подсказок':p.known?'Знакомое условие':'Без подсказок'):p.correct?'Сверь доводы':p.help?'С опорой':p.known?'Повторная работа':'Черновик';
 function report(){
  const checks=read('routeChecks')||{};
  const start=['','Входные вопросы и перенос'];
  for(const [i,v] of Object.entries(checks)){
   if(+i<9)start.push(stages[i][0]+' · '+(v.done?'проверено':'в работе')+' · ошибок при выборе '+(v.errors||0)+' · в расчёте '+(v.misses||0)+(v.help?' · подсказка':''),v.value||'');
  }
  return start.concat(entries().flatMap(({x,rep,p})=>['',x.title+' · '+(rep?'Отсроченная работа':'Полная работа'),x.problem,
   'а) '+(p.a||'—'),'б) '+(p.b||'—'),'Ответ ученика — '+(p.number||'—'),result(p)+' · ошибок в числе '+(p.wrong||0),
   'Открытые подсказки — '+(p.help||[]).join(', '),'Утверждения для самопроверки',...x.proof.map((v,i)=>(p.checks?.[i]?'✓ ':'□ ')+v),
   'Текст обеих частей требует проверки преподавателем.']));
 }
 function progress(){
  const rows=entries().sort((a,b)=>b.p.started-a.p.started);
  const recent=read('routeChecks')||{},started=Object.keys(recent);
  const routeLog=started.length?`<section class="r14-log"><h2>Первые девять этапов</h2>${started.map(i=>{
   const v=recent[i];return `<div>${nav('route/'+(+i+1),stages[i][0],'')}<span>${v.done?'Два ответа верны':'В работе'} · ошибок ${(v.errors||0)+(v.misses||0)}${v.help?' · подсказка':''}</span></div>`;
  }).join('')}<button data-act="export">Скачать записи и результаты</button></section>`:'';
  return routeLog+(rows.length?`<section class="r14-log"><h2>Письменные работы</h2>${rows.map(({x,p,rep})=>`<div>${nav((rep?'repeat/':'exam/')+x.id,x.title+(rep?' · повторение':''),'')}<span>${result(p)}</span>${p.finished&&!rep&&!paper(x,true).finished?`<small>${Date.now()>=p.finished+interval?nav('repeat/'+x.id,'Пора повторить →',''):'Повторить с '+fmt(p.finished+interval)}</small>`:''}</div>`).join('')}
  <button data-act="export">Скачать решения для учителя</button></section>`:'');
 }
 function flags(){
  const rows=entries(),v=read('routeChecks')||{};
  return stages.map((_,i)=>i<9?!!v[i]?.done:i===9?!!read('paper.b2602')?.finished:i===10?
   rows.some(({x,p,rep})=>!rep&&x.id!=='b2602'&&p.finished&&!p.known&&!p.help):rows.some(({p,rep})=>rep&&p.finished&&!p.help));
 }
 function banner(){
  const done=flags(),next=done.indexOf(false),last=read('pathLast'),x=items.get(last?.[0]);
  const resume=x&&read(x.id)?.paths?.[last[1]];
  return `<section class="r14-banner"><div><p class="kicker">С нуля до зачёта · ${done.filter(Boolean).length} из 12</p><h2>${next<0?'Продолжай практику':stages[next][0]}</h2>${resume&&!resume.done?nav(x.id+'/path'+last[1],'Продолжить · '+x.methods[last[1]].title,''):''}</div><div class="actions">${nav('route','Мой маршрут →','btn primary')}${nav('practice','Практикум')}</div></section>`;
 }
 const fresh=()=>[...extra,...bank].filter(x=>x.id!=='b2602'&&!used(x));
 const random=()=>{const a=fresh();if(a.length)location.hash=key(a[Math.floor(Math.random()*a.length)]);};
 function bankHead(){
  return `<div class="actions r14-strip">${nav('practice','Ещё '+extra.length+' авторских задач')}${nav('route','12 этапов')}${fresh().length?'<button type="button" class="primary" data-random14>Зачёт на новом условии</button>':''}</div>`;
 }
 main.addEventListener('click',e=>{if(e.target.closest('[data-random14]'))random();});
 function routePage(idx){
  const done=flags(),n=done.filter(Boolean).length,first=done.indexOf(false),current=/^(?:[1-9]|1[0-2])$/.test(idx)?Number(idx)-1:first<0?11:first;
  const [title,goal,links,q,fb]=stages[current],v=read('routeChecks')||{},row=v[current]||{},later=waiting()[0];
  const next=()=>nav('route/'+(current===11?1:current+2),current===11?'К началу':'Следующий этап →','btn primary');
  const letters=q?[1,2,3].sort((a,b)=>((a+current)%3)-((b+current)%3)):[];
  main.innerHTML=`<div class="crumb">${nav('home','← Школа стереометрии','')} · ${nav('progress','Мои работы','')}</div>
  <div class="r14-top"><h1>От куба до зачёта</h1><span>${n} из 12</span></div>
  <progress max="12" value="${n}" aria-label="Пройдено этапов"></progress>
  <div class="r14-grid"><aside aria-label="Этапы маршрута"><label>Этап <select id="r14-select">${stages.map(([t],i)=>`<option value="${i+1}" ${i===current?'selected':''}>${done[i]?'✓ ':''}${i+1}. ${t}</option>`).join('')}</select></label>
  ${stages.map(([t],i)=>`<a href="#route/${i+1}" ${current===i?'aria-current="step"':''}><span>${done[i]?'✓':String(i+1).padStart(2,'0')}</span>${t}</a>`).join('')}</aside>
  <section class="card"><p class="kicker">Этап ${current+1} · ${current<9?'Разобраться и проверить себя':'Полная работа'}</p><h2>${title}</h2><p>${goal}</p>
  ${actions(links)}
  ${q?`<div class="r14-check"><h3>${q[0]}</h3><div class="r14-picks">${letters.map(i=>`<button data-ans="${i}">${q[i]}</button>`).join('')}</div>
  <div role="status" id="r14-fb">${row.done?fb[0]:''}</div></div>`:
   `<div class="r14-check"><h3>Когда этап пройден</h3><p>${['Запиши оба пункта задачи со стороной 8, получи верное число и сверь все доводы.','Запиши и сверь оба пункта в новом условии без модели и подсказок. Исправление числа отмечается отдельно.','Выполни отложенную работу без подсказок спустя минимум 72 часа. Срок отсчитывается от самопроверки.'][current-9]}</p>
    ${current===10?(fresh().length?'<button type="button" class="primary" data-random14>Дать незнакомую задачу</button>':'<p>Все доступные задачи уже открывались. Для независимой пробы попроси учителя подобрать новое условие.</p>'):''}
    ${current===11?(later?nav('repeat/'+later.id,Date.now()>=paper(later).finished+interval?'Открыть отложенную работу':'Вернуться с '+fmt(paper(later).finished+interval)):nav('progress','Проверить расписание')):''}</div>`}
  <div class="actions r14-next">${done[current]?next():''}</div>
  <p class="mini">Этапы 1–9 отмечаются после выбора обоснования и решения задачи с вводом ответа. На этапах 10–12 нужна письменная работа. Самопроверка не заменяет оценку учителя.</p></section></div>`;
  $('#r14-select').onchange=e=>{location.hash='route/'+e.target.value;};
  if(!q)return;
  const [question,expected,hint,why,errors]=transfer[current];
  const keep=()=>write('routeChecks',{...(read('routeChecks')||{}),[current]:row});
  function second(){
   const out=$('#r14-fb');
   out.className='good';out.textContent=fb[0];
   for(const a of main.querySelectorAll('[data-ans]')){a.disabled=true;a.setAttribute('aria-pressed',String(+a.dataset.ans===1));}
   out.insertAdjacentHTML('afterend',`<form id="r14-second"><p class="kicker">Проверь на другом условии</p><label>${question}<input maxlength="90" autocomplete="off" value="${esc(row.value)}"></label><div class="actions"><button type="submit" class="primary">Проверить</button><button type="button" class="quiet">Подсказка</button></div><div role="status" id="r14-after"></div></form>`);
   const form=$('#r14-second'),field=form.querySelector('input'),note=$('#r14-after');
   const solved=()=>{
    note.className='good';note.textContent=why;field.readOnly=true;form.querySelector('.actions').remove();
   };
   if(row.done){solved();return;}
   field.oninput=()=>{
    if(note.className==='notice'){note.textContent='';note.className='';}
    row.value=field.value;keep();
   };
   form.querySelector('[type=button]').onclick=()=>{row.help=true;keep();note.className='soft';note.textContent=hint;};
   form.onsubmit=e=>{
    e.preventDefault();row.value=field.value;
    if(!Number.isFinite(MEMath.read(field.value))){
     note.className='notice';note.textContent='Введи число или дробь. Например, 1/2.';field.focus();return;
    }
    if(!MEMath.eq(field.value,expected)){
     row.misses=(row.misses||0)+1;keep();note.className='notice';
     const reason=Object.entries(errors).find(([v])=>MEMath.eq(v,field.value))?.[1];
     note.textContent=reason||hint;
     return;
    }
    row.done=Date.now();keep();solved();
    $('.r14-next').innerHTML=next();
    $('.r14-top span').textContent=(n+1)+' из 12';$('progress').value=n+1;
    $('aside a[aria-current] span').textContent='✓';$('#r14-select').selectedOptions[0].textContent='✓ '+$('#r14-select').selectedOptions[0].textContent;
    $('.r14-next a').focus();
   };
  }
  if(row.choice){second();return;}
  for(const button of main.querySelectorAll('[data-ans]'))button.onclick=()=>{
   const i=+button.dataset.ans;
   for(const a of main.querySelectorAll('[data-ans]'))a.setAttribute('aria-pressed',String(a===button));
   if(i===1){row.choice=true;keep();second();$('#r14-second input').focus();return;}
   const out=$('#r14-fb');out.className='notice';out.textContent=fb[i-1];
   row.errors=(row.errors||0)+1;keep();
  };
 }
 function practice(){
  main.innerHTML=`<div class="crumb">${start()} · ${nav('bank','Экзаменационный банк','')}</div><h1>Новые задачи с доказательством</h1>
   <p class="lead">Авторские задачи MathExam. В разборе можно повернуть модель. На зачёте сначала будут только условие и чистый лист.</p>
   <div class="actions">${fresh().length?'<button class="primary" data-random14>Зачёт на незнакомой задаче</button>':''}${nav('predict/b2601','Опыт с пирамидой')}</div>
   <div class="r14-cards">${extra.map((x,i)=>`<article class="card"><p class="kicker">${String(i+1).padStart(2,'0')} · ${esc(x.tags[0])}</p>
    <h2>${esc(x.title)}</h2><p>${rich(x.problem)}</p><div class="actions">${nav(key(x),paper(x).started?result(paper(x)):'Зачёт','btn primary')}${nav(x.id,'Разобрать')+nav(x.id+'/solo','Число')}</div></article>`).join('')}</div>`;
 }

 // A small optional drawing surface. Only normalised points are saved,
 // never HTML, executable commands or an image fetched from a network.
 function sketch(target,obj,save){
  target.innerHTML=`<div class="r14-plot"><canvas width="840" height="530" aria-label="Поле для чертежа. Можно описать построение текстом в полях решения."></canvas></div>
   <div class="actions"><button type="button" class="quiet" data-pencil aria-pressed="false">Карандаш</button>
    <button class="quiet" type="button" data-undo>Отменить линию</button><button type="button" class="quiet" data-redo>Вернуть</button></div>
    <p class="mini" data-sketch-help>Проведи отрезок от точки до точки. Для подписей включи карандаш. Чертёж хранится на этом устройстве.</p>`;
  const canvas=target.querySelector('canvas'),pen=canvas.getContext('2d'),undo=target.querySelector('[data-undo]'),redo=target.querySelector('[data-redo]'),pencil=target.querySelector('[data-pencil]');
  const segments=obj.lines||=[],back=[];let current=null,free=false;
  function paint(){
   pen.clearRect(0,0,840,530);
   pen.lineCap='round';pen.lineJoin='round';pen.strokeStyle='#143e50';pen.lineWidth=3.4;
   for(const line of current?[...segments,current]:segments){
    pen.beginPath();pen.moveTo(...line[0]);for(const p of line.slice(1))pen.lineTo(...p);pen.stroke();
   }
   undo.disabled=!segments.length;redo.disabled=!back.length;
  }
  const pos=e=>{const r=canvas.getBoundingClientRect();return [Math.round(840*(e.clientX-r.left)/r.width),Math.round(530*(e.clientY-r.top)/r.height)];};
  canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   if(segments.length>=200){target.querySelector('[data-sketch-help]').textContent='Лист заполнен. Отмени последнюю линию, чтобы освободить место.';return;}
   canvas.setPointerCapture(e.pointerId);current=[pos(e),pos(e)];paint();
  };
  canvas.onpointermove=e=>{if(!current||!e.isPrimary)return;if(free&&current.length<220)current.push(pos(e));else current[current.length-1]=pos(e);paint();};
  canvas.onpointerup=e=>{if(!current||!e.isPrimary)return;current[current.length-1]=pos(e);segments.push(current);back.length=0;current=null;paint();save();};
  canvas.onpointercancel=()=>{current=null;paint();};
  undo.onclick=()=>{if(segments.length)back.push(segments.pop());paint();save();};
  redo.onclick=()=>{if(back.length)segments.push(back.pop());paint();save();};
  pencil.onclick=()=>{free=!free;pencil.setAttribute('aria-pressed',String(free));};paint();
 }
 function exam(x,rep){
  const first=paper(x),p=paper(x,rep),due=first.finished+interval;
  if(rep&&(!first.finished||Date.now()<due)){
   main.innerHTML=`<p>${start()}</p><h1>Отсроченный зачёт</h1><section class="card"><h2>${esc(x.title)}</h2>
   <p>${first.finished?'Чистый бланк откроется '+fmt(due)+'. До этого можно потренироваться на другой задаче.':'Заверши первую письменную работу и сверь свои доводы. Через три дня появится чистый бланк.'}</p>
   <div class="actions">${nav(key(x),'Первая работа')}${nav('practice','Другие задачи')}</div></section>`;
   return;
  }
  const storage=(rep?'again.':'paper.')+x.id;
  if(!rep){
   const later=paper(x,true);
   if(later.started&&!later.finished)write('again.'+x.id,{...later,openHelp:true});
  }
  let stale=false;
  const save=()=>{
   const existing=read(storage);
   if(existing){
    const support=new Set([...(p.help||[]),...(existing.help||[])]);
    if(existing.openHelp){p.openHelp=true;support.add('разбор');}
    if(support.size)p.help=[...support];
    p.wrong=Math.max(existing.wrong||0,p.wrong||0);
    if((existing.revision||0)!==(p.revision||0)){
     // Do not overwrite another tab's text. Evidence of opened help is additive.
     if(!existing.finished&&support.size)write(storage,{...existing,help:[...support]});
     stale=true;
     const alert=$('#sync14');
     if(alert){
      alert.hidden=false;
      alert.textContent='Работа изменилась в другой вкладке. Здесь сохранение приостановлено. Скопируй нужный текст перед обновлением этой страницы.';
      alert.scrollIntoView({block:'center'});
     }
     return false;
    }
   }
   if(stale)return false;
   p.revision=(p.revision||0)+1;write(storage,p);
   return true;
  };
  if(!p.started){p.repeat=rep;p.known=rep||used(x);p.started=Date.now();save();}
  // Revisiting a guide in a separate tab must not turn a helped attempt into a fresh one.
  function support(){
   if(p.finished)return;
   if(read(storage)?.openHelp)p.openHelp=true;
   const record=read(x.id);
   if(record?.modes?.learn?.started||record?.modes?.solo?.solution||record?.modes?.solo?.help||Object.keys(record?.paths||{}).length)p.known=true;
   if(p.openHelp){p.help=[...new Set([...(p.help||[]),'разбор'])];}
  }
  support();
  const back=extra.includes(x)?nav('practice','Практикум',''):nav('bank','Банк','');
  main.innerHTML=`<div class="row crumb">${start()} · ${back} · ${nav('progress','Мои работы','')}</div>
  <div class="r14-top"><h1>${rep?'Отсроченный зачёт':'Задача без модели'}</h1><span id="attempt14">${result(p)}</span></div>
  <p class="notice" role="alert" hidden id="sync14"></p><div class="learn r14-work">
   <section class="card"><p class="kicker">№14 · ${extra.includes(x)?'Авторская задача':'Задача ЕГЭ'}</p><p class="statement">${rich(x.problem)}</p>
    <details ${p.lines?.length?'open':''}><summary>Мой чертёж</summary><div id="sketch14"></div></details>
    <div class="actions" id="support14">${p.correct?'':`<button type="button" class="quiet" data-aid="proof">Подсказка к а)</button><button type="button" class="quiet" data-aid="calculation">Подсказка к б)</button>`}
    <button type="button" class="quiet" data-aid="model">Показать модель</button></div><div role="status" id="clue14"></div>
    <div id="demo14"></div><p class="mini">${p.finished?'Работа сохранена.':'Черновик сохраняется в этом браузере. Открытая до проверки помощь будет отмечена в результате.'}</p>
   </section>
   <article class="card"><form id="full14">
   <label>а) Доказательство<textarea name="partA" maxlength="4200" rows="4" placeholder="Что следует из условия? Какой признак применим и почему?">${esc(p.a)}</textarea></label>
   <label>б) Построение и расчёт<textarea name="partB" maxlength="4200" rows="4" placeholder="Что именно нахожу? Обосную выбор и запишу вычисления…">${esc(p.b)}</textarea></label>
   <label>${rich(x.final.q)}<input name="number14" autocomplete="off" maxlength="130" value="${esc(p.number)}"></label>
   <div class="keypad">${['−','/','√','(',')','²','·','π'].map(k=>`<button type="button" data-symbol14>${k}</button>`).join('')}</div>
   <p class="mini">Принимаются дроби и корни. Например, 2/√7 и 2/sqrt(7) обозначают одно и то же.</p>
   <button class="primary" type="submit">Проверить число и сверить доводы</button>
   <p class="mini">Тренажёр проверяет число. Доказательство и обоснование пункта б) проверяет учитель.</p>
   </form><div id="print14" class="printtext" hidden></div><div role="status" id="verdict14"></div><div id="review14"></div></article></div>`;
  const form=$('#full14'),out=$('#verdict14'),review=$('#review14'),f=form.elements;
  function warn(message,el){out.className='notice';out.textContent=message;el.focus();}
  function forPrint(){
   $('#print14').textContent=['а) '+f.partA.value,'б) '+f.partB.value,'Ответ — '+f.number14.value,
    'Подсказки — '+(p.help?.join(', ')||'нет'),'Ошибок в числе — '+(p.wrong||0),'Полноту обоснования проверяет преподаватель.'].join('\n\n');
  }
  forPrint();
  function capture(){
   p.a=f.partA.value;p.b=f.partB.value;p.number=f.number14.value;forPrint();return save();
  }
  form.oninput=()=>{out.textContent='';out.className='';capture();};
  for(const b of main.querySelectorAll('[data-symbol14]'))b.onclick=()=>{
   const el=f.number14,i=el.selectionStart,j=el.selectionEnd,s=b.textContent;
   if(el.value.length>126)return;
   el.setRangeText(s==='√'?'√()':s,i,j,'end');el.focus();if(s==='√')el.setSelectionRange(i+2,i+2);
   el.dispatchEvent(new Event('input',{bubbles:true}));
  };
  sketch($('#sketch14'),p,save);
  const markHelp=v=>{
   if(!p.correct){p.help=[...new Set([...(p.help||[]),v])];save();$('#attempt14').textContent='С опорой';}
  };
  let plot=null;
  for(const b of main.querySelectorAll('[data-aid]'))b.onclick=()=>{
   const k=b.dataset.aid;
   if(k==='model'){
    if(plot){plot.destroy();plot=null;$('#demo14').replaceChildren();b.textContent='Показать модель';return;}
    markHelp('модель');$('#demo14').innerHTML=sceneFrame();
    plot=MEScene.mount($('#model'),x.scene,{});b.textContent='Скрыть модель';
    if(p.correct)plot.update({mark:marks(x,x.steps.length)});
    return;
   }
   markHelp(k==='proof'?'а)':'б)');
   const cue=x.soloHints[k];$('#clue14').className='soft';$('#clue14').innerHTML=rich(cue.text);
   plot?.update({focus:cue.focus});
  };
  function compare(){
   forPrint();
   for(const e of [f.partA,f.partB,f.number14])e.readOnly=true;
   form.querySelector('[type=submit]').remove();form.querySelector('.keypad').remove();
   main.querySelectorAll('[data-aid]:not([data-aid=model])').forEach(e=>e.remove());
   $('#clue14').replaceChildren();$('#clue14').className='';
   out.className='good';out.textContent='Число верно. Осталось проверить рассуждение в обоих пунктах.';
   plot?.update({mark:marks(x,x.steps.length),focus:[]});
   review.innerHTML=`<h2>Сверь обоснование</h2><p>Сравни с одним из решений. Если способ другой, проверь те же выводы своим методом. Отметь только то, что можешь объяснить.</p>
    ${x.methods.map((m,i)=>`<details ${!i&&!p.finished?'open':''}><summary>${esc(m.title)}</summary><p>${rich(m.text)}</p></details>`).join('')}
    ${x.proof.map((v,i)=>`<label class="checkrow"><input type="checkbox" data-criterion="${i}" ${p.checks?.[i]?'checked':''} ${p.finished?'disabled':''}><span>${rich(v)}</span></label>`).join('')}
    <div class="actions" id="compare14"><button class="primary" type="button" id="sign14">Завершить самопроверку</button>
    <button type="button" id="edit14">Исправить решение</button></div>
    <p id="missing14" role="status"></p><details><summary>Как оценивают оба пункта</summary><p>3 балла требуют верного доказательства а) и обоснованного ответа б). Если а) пропущено, самостоятельное верное решение б) даёт 2 балла. Если оно опирается на недоказанное а), возможен 1 балл. За одно верное доказательство а) тоже можно получить 1 балл.</p>
    <p>При арифметической ошибке в обоснованном б) получают 2 балла с верным а) и 1 без него. <a href="https://fipi.ru/ege/demoversii-specifikacii-kodifikatory">Материалы ФИПИ</a></p></details>`;
   const boxes=[...main.querySelectorAll('[data-criterion]')];
   for(const el of boxes)el.onchange=()=>{
    p.checks=boxes.map(b=>b.checked);
    if(p.checks.every(Boolean))$('#missing14').textContent='';
    save();
   };
   const end=()=>{
    forPrint();$('#attempt14').textContent=result(p);
    out.textContent='Число верно. Самопроверка завершена. Покажи запись обоих пунктов учителю.';
    boxes.forEach(el=>el.disabled=true);
    $('#compare14').innerHTML=`<p>${rep?'Отсроченная работа сохранена.':'Повтори без разбора с '+fmt(p.finished+interval)+'.'}</p>
    <button type="button" data-act="print">Печать работы с чертежом</button><button type="button" data-act="export">Все записи для учителя · TXT</button>${nav('route','Дальше по маршруту →','btn primary')}${nav('progress','Мои работы')}`;
    $('#missing14').textContent='';
   };
   $('#sign14').onclick=()=>{
    if(!boxes.every(b=>b.checked)){$('#missing14').textContent='Есть непроверенные доводы. Дополни запись, если нужно, и сверь каждый пункт.';return;}
    support();p.finished=Date.now();if(save())end();
   };
   $('#edit14').onclick=()=>{p.help=[...new Set([...(p.help||[]),'после разбора'])];p.correct=false;p.checks=[];if(save())render();};
   if(p.finished)end();else $('#attempt14').textContent=result(p);
  }
  form.onsubmit=e=>{
   e.preventDefault();if(p.correct||!capture())return;support();
   if(!/[а-яёa-z0-9]/i.test(p.a))return warn('Сначала запиши, почему верно утверждение а).',f.partA);
   if(!/[а-яёa-z0-9]/i.test(p.b))return warn('До ответа поясни построение и вычисление в б).',f.partB);
   if(!Number.isFinite(MEMath.read(p.number)))return warn('Проверь скобки и знак деления. Дробь можно записать через /.',f.number14);
   if(!MEMath.eq(p.number,x.final.a)){
    p.wrong=(p.wrong||0)+1;
    const same=MEMath.eq(p.miss,p.number);p.miss=p.number;
    if(same)markHelp('повторный разбор ошибки');
    save();warn(same?'Попробуй иначе. '+x.soloHints.calculation.text:diagnoseSolo(x,p.number),f.number14);
    return;
   }
   p.correct=true;if(!save())return;compare();out.scrollIntoView({block:'center'});
  };
  if(p.correct)compare();
  const prepare=()=>{forPrint();if(p.lines?.length)$('#sketch14').parentElement.open=true;};
  root.addEventListener('beforeprint',prepare);
  return {destroy:()=>{root.removeEventListener('beforeprint',prepare);plot?.destroy();},reset:()=>plot?.reset(),top:()=>plot?.top(),zoom:v=>plot?.zoom(v)};
 }
 function predict(x){
  write('seen14.'+x.id,Date.now());write('predict14.'+x.id,true);
  for(const name of ['paper.','again.']){
   const p=read(name+x.id);
   if(p?.started&&!p.finished)write(name+x.id,{...p,openHelp:true});
  }
  const a=x.id==='b2602'?8:6,h=x.scene.points.S[2],V=MEMath.read(x.final.a);
  main.innerHTML=`<p>${start()} · ${nav(x.id,'К исходной задаче','')}</p>
  <h1>Как изменится объём?</h1><div class="learn"><section class="card"><p>Основание — правильный шестиугольник со стороной ${a}. Точка M остаётся серединой SA.</p>${sceneFrame()}</section>
  <article class="card"><p class="kicker">Проверка прогноза</p><h2>Меняем только высоту SO</h2>
  <p>Сравни два положения вершины S. Во сколько раз изменится объём MABF, если изменить высоту большой пирамиды? Угол между плоскостями при этом тоже меняется.</p>
  <label>Новая высота SO <select id="scale14">${[2,0.5,1.5,3].map(r=>`<option value="${r}">${h*r} вместо ${h}</option>`).join('')}</select></label>
  <form id="prediction14"><label>Новый объём / исходный объём<input required maxlength="45" autocomplete="off"></label>
  <button class="primary">Проверить на модели</button></form>
  <div id="observe14" role="status"></div><div class="actions"><button id="before14">Исходная фигура</button>${nav(x.id==='b2601'?'predict/b2602':'predict/b2601','Другая пирамида')}</div></article></div>`;
  let plot;
  function draw(r){
   plot?.destroy();const sc=JSON.parse(JSON.stringify(x.scene));
   for(const pt of Object.values(sc.points))pt[2]*=r;
   plot=MEScene.mount($('#model'),sc,{});
   plot.update({mark:{segments:[['S','O'],['M','P'],['B','P'],['B','F'],['A','P']],shade:['A','B','F'],angles:[['S','O','A'],['M','P','B'],['A','P','F']]}});
  }
  const out=$('#observe14'),field=$('#prediction14 input');
  $('#before14').onclick=()=>{draw(1);out.className='soft';out.textContent='Исходное положение. SO = '+h+', MP = '+h/2+'.';};
  $('#scale14').onchange=()=>{field.value='';$('#before14').click();};
  field.oninput=()=>{if(out.className!=='soft'){out.textContent='';out.className='';}};
  $('#prediction14').onsubmit=e=>{
   e.preventDefault();const r=+$('#scale14').value;
   if(!Number.isFinite(MEMath.read(field.value))){out.className='notice';out.textContent='Введи число или дробь, например 1/2.';return;}
   draw(r);const yes=MEMath.eq(r,field.value);
   out.className=yes?'good':'notice';
   const format=v=>v.toLocaleString('ru-RU',{maximumFractionDigits:2});
   out.textContent=yes?`Верно. MP изменилась с ${h/2} до ${h*r/2}. Площадь ABF прежняя. V = S(ABF) · MP / 3, поэтому отношение объёмов равно ${format(r)}. Приближённые объёмы — ${format(V)} и ${format(V*r)}.`:
    (MEMath.eq(r**3,field.value)?'Ты изменил все три измерения. Здесь основание сохраняется. ':'Сравни высоты MP в двух положениях. ')+`Было ${h/2}, стало ${h*r/2}. В формуле объёма изменилась только высота.`;
  };
  draw(1);return {destroy:()=>plot?.destroy(),top:()=>plot.top(),reset:()=>plot.reset(),zoom:z=>plot.zoom(z)};
 }
 function handles(k,m){
  return ['route','practice','sketch'].includes(k)||k==='predict'&&['b2601','b2602'].includes(m)||['exam','repeat'].includes(k)&&!!items.get(m)?.final;
 }
 function show(k,m){
  if(k==='route')return routePage(m);
  if(k==='practice')return practice();
  if(k==='sketch'){
   const obj=read('sketch14')||{};
   main.innerHTML=`<p>${start()}</p><h1>Чертёж по условию</h1><div class="learn"><section class="card"><h2>Тетраэдр SABC</h2><p>SA перпендикулярна основанию ABC. Точка K — основание высоты из A к BC. Проведи SK и покажи проекцию SK на основание.</p>
   <details><summary>Проверить построение</summary><p>Наметь ABC, затем S над A. Отметь K на BC, проведи AK ⟂ BC и SK. Обозначь прямые углы при K и A маленькими квадратиками. Проекция SK — отрезок AK.</p>${actions([['Сверить с чертежом',lesson('projection')]])}</details></section><section class="card" id="sketch14"></section></div>`;
   sketch($('#sketch14'),obj,()=>write('sketch14',obj));return;
  }
  if(k==='predict')return predict(items.get(m));
  return exam(items.get(m),k==='repeat');
 }
 return {handles,show,progress,report,bankHead,banner,pending};
}
root.MEExam14={create};
})(globalThis);
